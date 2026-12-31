import type { Comment, Item, Section } from "@/lib/data";
import type { SiteSettings } from "@/lib/settings";
import type { MyTemplate } from "@/lib/cardTemplates";

/**
 * What the dashboard's live editor (components/admin/studio) holds and saves. One page edits a whole section: its header and settings, every card,
 * their order, and each card's full view, and one Save writes all of it (`saveStudio` in app/actions.ts).
 */
export type StudioSection = Pick<Section, "id" | "slug" | "code" | "nav_label" | "nav_emoji" | "eyebrow" | "eyebrow_emoji" | "title" | "subtitle" | "layout" | "emojis" | "categories" | "empty_text" | "row_speed" | "bar" | "visible" | "ribbon" | "style"> & { /** the owner's own card templates for this section (lib/cardTemplates.ts) */ templates: MyTemplate[] };

/** `items` are in the order visitors see. A card not saved yet has an id below zero. `deleted` are the cards in the bin. */
export type StudioDraft = {
  section: StudioSection;
  items: Item[];
  deleted: Item[];
  /** site-wide settings that show in this section: how thick the sliding belts are, and whether cards and full views move */
  ribbonSize: number;
  notefx: boolean;
  windowfx: boolean;
  tripfx: boolean;
  studyfx: boolean;
  comicfx: boolean;
  awardfx: boolean;
  scrapfx: boolean;
  fullfx: boolean;
  /** what the owner did to visitors' comments, reactions and votes since the last save: done by Save, in this order, like everything else */
  ops: TalkOp[];
};

/**
 * One waiting change to what visitors left (2026-12-05, the owner: nothing saves by itself): a comment replied to, pinned, hidden or deleted
 * (`id` is the comment), or a card's reactions or a poll's votes cleared (`id` is the card). `item` is always the card.
 */
export type TalkOp = { op: "reply" | "pin" | "hide" | "delete" | "reactions" | "votes"; id: number; item: number; reply?: string };

/** The editor shows what visitors did with the owner's waiting changes already made, so the preview is what Save will leave. */
export function withOps(live: StudioLive, ops: TalkOp[]): StudioLive {
  if (!ops.length) return live;
  const comments = { ...live.comments }, reactions = { ...live.reactions }, people = { ...live.people }, votes = { ...live.votes };
  for (const o of ops) {
    if (o.op === "reactions") { reactions[o.item] = {}; people[o.item] = []; continue; }
    if (o.op === "votes") { votes[o.item] = (votes[o.item] ?? []).map(() => 0); continue; }
    const list = comments[o.item] ?? [];
    if (o.op === "delete") comments[o.item] = list.filter((c) => c.id !== o.id);
    else if (o.op === "reply") comments[o.item] = list.map((c) => (c.id === o.id ? { ...c, reply: (o.reply ?? "").trim(), seen: true } : c));
    else if (o.op === "hide") comments[o.item] = list.map((c) => (c.id === o.id ? { ...c, hidden: !c.hidden, seen: true } : c));
    else { const was = list.find((c) => c.id === o.id)?.pinned; comments[o.item] = list.map((c) => (c.id === o.id ? { ...c, pinned: !was, seen: true } : { ...c, pinned: false })); }
  }
  return { reactions, people, comments, votes };
}

/** What visitors have done, which the editor shows. The owner's changes to it wait in the draft's `ops` until Save. */
export type StudioLive = {
  reactions: Record<number, Record<string, number>>;
  people: Record<number, { emoji: string; name: string; av: string; created_at: string }[]>;
  comments: Record<number, Comment[]>;
  votes: Record<number, number[]>;
};

export type StudioData = {
  draft: StudioDraft;
  live: StudioLive;
  settings: SiteSettings;
  /** every section, for moving a card to another one */
  sections: { id: number; code: string; title: string }[];
  /** this section's place on the homepage: every second one has the other background */
  index: number;
  /** an empty card, to start a new one from */
  blank: Item;
  useBlob: boolean;
  maxVideoMb: number;
};

/** What a Save sends: only what the editor can change. */
export type StudioSave = {
  sectionId: number;
  section: Omit<StudioSection, "id">;
  ribbonSize: number;
  notefx: boolean;
  windowfx: boolean;
  tripfx: boolean;
  studyfx: boolean;
  comicfx: boolean;
  awardfx: boolean;
  scrapfx: boolean;
  fullfx: boolean;
  items: Pick<Item, "id" | "section_id" | "category" | "type" | "title" | "subtitle" | "body" | "tags" | "links" | "date_label" | "status" | "mood" | "location" | "poll_options" | "pinned" | "visible" | "media" | "style" | "card" | "talk" | "fv" | "pass" | "study" | "comic" | "award" | "scrap" | "trash">[];
  deleted: number[];
  ops: TalkOp[];
};

export const toSave = (d: StudioDraft): StudioSave => {
  const { id, ...section } = d.section;
  return {
    sectionId: id, section, ribbonSize: d.ribbonSize, notefx: d.notefx, windowfx: d.windowfx, tripfx: d.tripfx, studyfx: d.studyfx, comicfx: d.comicfx, awardfx: d.awardfx, scrapfx: d.scrapfx, fullfx: d.fullfx,
    items: d.items.map((it) => ({
      id: it.id, section_id: it.section_id, category: it.category, type: it.type, title: it.title, subtitle: it.subtitle, body: it.body, tags: it.tags, links: it.links,
      date_label: it.date_label, status: it.status, mood: it.mood, location: it.location, poll_options: it.poll_options, pinned: it.pinned, visible: it.visible,
      media: it.media, style: it.style, card: it.card, talk: it.talk, fv: it.fv, pass: it.pass, study: it.study, comic: it.comic, award: it.award, scrap: it.scrap, trash: it.trash,
    })),
    deleted: d.deleted.map((it) => it.id).filter((n) => n > 0),
    ops: d.ops,
  };
};

/** Visitors see pinned cards first, so the editor keeps them first too. */
export const pinnedFirst = (items: Item[]) => [...items.filter((i) => i.pinned), ...items.filter((i) => !i.pinned)];
