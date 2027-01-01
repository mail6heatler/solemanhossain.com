import type { Item } from "./data";
import { AWARD_LOOKS, awardLookOf, type AwardLook } from "./awardItem";
import { cleanDress, type Dress } from "./cardDress";
import { drawnFields, isDrawnLook } from "./drawnCard";
import { NOTE_LOOKS, TRIP_LOOKS, WIN_LOOKS, noteLookOf, tripLookOf, winLookOf, type NoteLook, type TripLook, type WinLook } from "./cardLook";
import { COMIC_LOOKS, COMIC_POLL_LOOKS, comicLookOf, comicPollOf, type ComicAnyLook } from "./comicItem";
import { feedMotifOf } from "./feedMotif";
import { GROWTH_LOOKS } from "./growthCard";
import { growthMotifOf } from "./growthMotif";
import { ideaMotifOf } from "./ideaMotif";
import { madeMotifOf } from "./madeMotif";
import { meMotifOf } from "./meMotif";
import { SCRAP_LOOKS, scrapLookOf, scrapMotifOf, type ScrapLook } from "./scrapItem";
import { tripMotifOf } from "./tripMotif";
import { STUDY_LOOKS, studyLookOf, type StudyLook } from "./studyItem";
import { GROWTH_TEMPLATE_LOOKS, SHELVES, isTemplate, type MyTemplate } from "./cardTemplates";
import type { MoreKey, ProjectMore } from "./projectCard";

/**
 * Changing a card's design in the live editor (the shelf and the Looks like box): the title, photos, story and list stay, and what belongs to a design alone
 * (the words on the thing itself, the boxes moved or sized on it) is put away with it in `items.card.dress` and comes back when the card goes back to it.
 */

/** Boxes every drawn card of a section has, so their words stay on the card whatever it is: the pictures' own lines, and the word that turns it over. */
const SHARED: MoreKey[] = ["caps", "q2"];
const ownWords = (look: string): MoreKey[] => (isDrawnLook(look) ? drawnFields(look).map((f) => f.k).filter((k) => !SHARED.includes(k)) : []);
/** without what isn't set; nothing at all when nothing is */
export const tidyDress = (d: Dress | undefined) => (d && Object.values(d).some((v) => v !== undefined) ? (Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) as Dress) : undefined);

/** A design of a section with a shelf, and where that section keeps it: Life in `items.scrap`, Influences in `items.study`, Growth in `items.award`, Feed in `items.comic`, Me, Made and Adventures in `items.card` beside the rest. */
export type ShelfLook = ScrapLook | NoteLook | WinLook | TripLook | StudyLook | AwardLook | ComicAnyLook;
/** Feed's older panels are listed with what they show ("Poem: a night sky and a thought cloud"): this is only their name */
const COMIC_NAMES = [...COMIC_LOOKS, ...COMIC_POLL_LOOKS].map(([k, name]) => [k, name.split(":")[0]] as const);
/** a design's name, whichever section with a shelf it's in */
export const lookName = (look: string): string => [...SCRAP_LOOKS, ...NOTE_LOOKS, ...WIN_LOOKS, ...TRIP_LOOKS, ...STUDY_LOOKS, ...AWARD_LOOKS, ...GROWTH_LOOKS, ...GROWTH_TEMPLATE_LOOKS, ...COMIC_NAMES].find(([k]) => k === look)?.[1] ?? look;
const hasPic = (it: Item) => it.media.some((m) => m.type !== "audio");
const autoLook = (layout: string, it: Item): string => (layout === "scrapbook" ? scrapLookOf(it.category) : layout === "windows" ? winLookOf(it.category) : layout === "tickets" ? tripLookOf(it.category) : layout === "study" ? studyLookOf(it.category) : layout === "awards" ? awardLookOf(it.category, it.mood ?? "", it.date_label, { look: "", still: it.award.still, end: it.award.end })
  : layout === "comic" ? (it.type === "poll" ? comicPollOf(it.category, it.poll_options, "", hasPic(it)) : comicLookOf(it.category)) : noteLookOf(it.category));

/** The designs this card can change to: all of its section's, but in Feed a poll has its own (the ones its choices and its picture fit) and the others are for cards that aren't one. */
export function designsFor(layout: string, it: Item): string[] {
  const all = Object.keys(SHELVES[layout] ?? {});
  if (layout !== "comic") return all;
  return all.filter((k) => (it.type === "poll" ? comicPollOf(it.category, it.poll_options, k as ComicAnyLook, hasPic(it)) === k : COMIC_LOOKS.some(([x]) => x === k)));
}

/** `to` may be empty: the design its subsection picks. `mine` is one of the owner's own templates, which brings its colours and words along. */
export function switchDesign(layout: string, it: Item, from: string, to: ShelfLook | "", mine?: MyTemplate): Partial<Item> {
  const next = to || autoLook(layout, it), put = (scrap: Partial<Item["scrap"]>, card: Partial<Item["card"]>): Partial<Item> => {
    const rest = Object.keys(card).length ? { card: { ...it.card, ...card } } : {};
    return layout === "scrapbook" ? { scrap: { ...it.scrap, ...scrap, look: to as ScrapLook | "" }, ...rest }
      : layout === "study" ? { study: { ...it.study, look: to as StudyLook | "" }, ...rest }
      : layout === "awards" ? { award: { ...it.award, look: to as AwardLook | "" }, ...rest }
      : layout === "comic" ? { comic: { ...it.comic, look: to as ComicAnyLook | "" }, ...rest }
      : { card: { ...it.card, ...card, look: to as NoteLook | WinLook | TripLook | "" } };
  };
  if (next === from && !mine) return put({}, {});
  const more: ProjectMore = { ...it.card.more }, dress = { ...it.card.dress };
  if (next !== from) {
    const w: Record<string, string> = {};
    for (const k of ownWords(from)) if (more[k]) { w[k] = more[k]!; delete more[k]; }
    const kept = tidyDress({ ...dress[from], w: Object.keys(w).length ? w : undefined, p: it.card.parts && Object.keys(it.card.parts).length ? it.card.parts : undefined });
    if (kept) dress[from] = kept; else delete dress[from];
  }
  const was = dress[next];
  let parts = next === from ? it.card.parts : was?.p, motif = it.scrap.motif;
  if (next !== from) Object.assign(more, was?.w);
  if (mine) {
    for (const k of ownWords(next)) delete more[k];
    Object.assign(more, mine.more);
    parts = mine.parts;
    if (mine.motif) motif = mine.motif as typeof motif;
  }
  const now = mine ? tidyDress({ ...mine.dress }) : tidyDress({ ...was, w: undefined, p: undefined });
  if (now) dress[next] = now; else delete dress[next];
  return put({ motif }, { more: Object.keys(more).length ? more : undefined, parts, dress: Object.keys(dress).length ? dress : undefined });
}

/** This card's design as one of the owner's templates: how it's dressed, the words on the thing, its boxes and its decoration, never what the card says. */
export function mineFrom(it: Item, look: string, name: string): MyTemplate {
  const words = Object.fromEntries(ownWords(look).filter((k) => it.card.more?.[k]).map((k) => [k, it.card.more![k]])) as ProjectMore;
  const dress = cleanDress({ ...it.card.dress?.[look], w: undefined, p: undefined }), parts = it.card.parts;
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, look, ...(dress ? { dress } : {}), ...(Object.keys(words).length ? { more: words } : {}),
    ...(parts && Object.keys(parts).length ? { parts } : {}), ...(it.scrap.motif ? { motif: it.scrap.motif } : {}),
  };
}

/** A section's designs with the likeliest for this card first: what it's about, how many pictures it has, whether days are ticked. */
export function bestFirst(layout: string, it: Item): string[] {
  const shelf = SHELVES[layout] ?? {}, motif: string = layout === "notes" ? meMotifOf(it) : layout === "windows" ? madeMotifOf(it) : layout === "study" ? ideaMotifOf(it) : layout === "comic" ? feedMotifOf(it) : layout === "awards" ? growthMotifOf(it) : layout === "tickets" ? tripMotifOf(it) : scrapMotifOf(it, it.scrap.motif), n = it.media.filter((m) => m.type !== "audio").length;
  const said = !!(it.title.trim() || it.category || it.tags.length); // "compass" (Life), "star" (Me, Growth), "thing" (Made) and "any" (Influences, Feed, Adventures) are what a card about nothing in particular gets
  const score = (k: string) => { const s = shelf[k]; return (said && !["compass", "star", "thing", "any"].includes(motif) && s.about.includes(motif) ? 4 : 0) + (n >= s.pics[0] && n <= s.pics[1] ? 1 : 0) + (s.days && it.scrap.days.length ? 3 : 0) + (isTemplate(k) ? 0.5 : 0); };
  return Object.keys(shelf).map((k, i) => ({ k, i, s: score(k) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.k);
}
