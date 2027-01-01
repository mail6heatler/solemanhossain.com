"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Item } from "@/lib/data";
import { SHELVES, TEMPLATES, isTemplate, type MyTemplate } from "@/lib/cardTemplates";
import { bestFirst, designsFor, lookName, switchDesign, type ShelfLook } from "@/lib/cardSwitch";
import { isPollLook, pollExample } from "@/lib/comicItem";
import { cardLookOf } from "@/lib/cardLook";
import { cleanStyle } from "@/lib/contentStyle";
import { GROWTH_FIELDS, isGrowthLook } from "@/lib/growthCard";
import { IDEA_FIELDS, isIdeaLook } from "@/lib/ideaCard";
import { PROJECT_FIELDS, isProjectLook } from "@/lib/projectCard";
import { TRAVEL_FIELDS, isTravelLook } from "@/lib/travelCard";

/** What the designs from before the templates are called, in the dashboard only (the owner, 2026-12-31). */
export const Heritage = ({ word = true }: { word?: boolean }) => <em className="dre-crown" title="Heritage: one of your site's original designs"><i className="ti ti-crown" aria-hidden />{word && "Heritage"}</em>;

type Filter = "all" | "new" | "old" | "poll" | "mine";

/** the designs of Adventures that are a list with ticks (the pass's Tick lines), so their examples need one */
const DREAMS = ["bucket", "freefall", "clawgame", "jeepclimb"];

/**
 * The section's designs as live little cards: behind Add card (`item` is null) and Change design. A new card shows each design with examples and the section's
 * own photos (a Heritage design in use shows the very card that uses it); Change design shows this card in every one of them. Feed's polls have designs of
 * their own on it, tagged Poll; the other sections' polls don't take a design, so there a poll is a link beside the shelf.
 */
export default function Shelf({ kind, item, items, blank, cats, mine, draw, onPick, onPoll, onMine, onClose }: {
  kind: string; item: Item | null; items: Item[]; blank: Item; cats: string[]; mine: MyTemplate[]; /** a card as visitors get it, small */ draw: (it: Item) => React.ReactNode;
  onPick: (look: ShelfLook, cat: string, mine?: MyTemplate) => void; onPoll: (cat: string) => void; onMine: (list: MyTemplate[]) => void; onClose: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);
  const [cat, setCat] = useState(item?.category ?? cats[0] ?? "");
  const [filter, setFilter] = useState<Filter>("all");
  const [naming, setNaming] = useState<string | null>(null);
  const shelf = SHELVES[kind], now = item ? cardLookOf(kind, item) : "", comic = kind === "comic", votes = (look: string) => comic && isPollLook(look);
  const can = useMemo(() => new Set(item ? designsFor(kind, item) : Object.keys(SHELVES[kind])), [kind, item]);
  const order = useMemo(() => bestFirst(kind, item ?? { ...blank, category: cat }).filter((k) => can.has(k)), [kind, item, blank, cat, can]);
  const own = mine.filter((t) => can.has(t.look));
  const used = useMemo(() => { const m: Record<string, Item[]> = {}; for (const i of items) if (kind === "comic" || i.type !== "poll") (m[cardLookOf(kind, i)] ??= []).push(i); return m; }, [items, kind]);

  /** photos to show an empty design with: from the section's card that suits it best. Me's, Made's, Influences' and Feed's designs that are at home without one are drawn without, but for a few that show where one goes */
  const lend = (look: string) => { if (kind !== "scrapbook" && !shelf[look].pics[0] && !shelf[look].lend) return []; const about = shelf[look].about, with_ = items.filter((i) => i.media.some((m) => m.type === "image")); const best = with_.find((i) => about.includes(cardLookOf(kind, i))) ?? with_[Object.keys(shelf).indexOf(look) % Math.max(1, with_.length)]; return (best?.media ?? []).filter((m) => m.type === "image").slice(0, 3); };
  const bare = (it: Item): Item => ({ ...it, style: cleanStyle({ hide: { ...it.style.hide, bar: true } }) }); // small, so without the buttons panel, and one size
  const sample = (look: string, my?: MyTemplate): Item => {
    if (item) { const x = { ...item, ...switchDesign(kind, item, now, look as ShelfLook, my) }; return bare({ ...x, type: comic ? x.type : "post", card: { ...x.card, rows: x.card.rows?.length ? x.card.rows : isTemplate(look) ? [...TEMPLATES[look].rows.eg] : undefined } }); }
    if (!my && !isTemplate(look) && used[look]?.[0]) return bare(used[look][0]);
    const options = !votes(look) ? [] : isTemplate(look) ? TEMPLATES[look].rows.eg.map((r) => r.t) : pollExample(look);
    const it: Item = { ...blank, type: options.length ? "poll" : "post", poll_options: options, category: cat, title: my?.name ?? lookName(look), subtitle: shelf[look].good, date_label: "2026", location: "Dhaka", media: lend(look), card: { ...blank.card, rows: isTemplate(look) ? [...TEMPLATES[look].rows.eg] : undefined }, scrap: { ...blank.scrap, days: shelf[look].days ? [0, 1, 2, 3, 5] : [] }, pass: { ...blank.pass, ticks: DREAMS.includes(look) ? [{ text: "Sleep on a boat", done: true }, { text: "See snow fall", done: false }, { text: "Ride a train at night", done: false }] : [] } };
    const x = { ...it, ...switchDesign(kind, it, "", look as ShelfLook, my) };
    // a drawn project is mostly its Card details, and so is an experiment, so their examples have some
    const fields = my ? [] : isProjectLook(look) ? PROJECT_FIELDS[look] : isIdeaLook(look) ? IDEA_FIELDS[look] : isGrowthLook(look) ? GROWTH_FIELDS[look] : isTravelLook(look) ? TRAVEL_FIELDS[look] : [];
    return bare(fields.length ? { ...x, card: { ...x.card, more: Object.fromEntries(fields.filter((f) => !/^Its /.test(f.ph) || !isTravelLook(look)).map((f) => [f.k, f.ph])) } } : x);
  };

  const looks = order.filter((k) => (filter === "new" ? isTemplate(k) : filter === "old" ? !isTemplate(k) : filter === "poll" ? votes(k) : filter !== "mine"));
  const count = { all: order.length + own.length, poll: order.filter(votes).length, new: order.filter(isTemplate).length, old: order.filter((k) => !isTemplate(k)).length, mine: own.length };
  const choose = (look: string, my?: MyTemplate) => { onPick(look as ShelfLook, cat, my); onClose(); };
  const cell = (look: string, my?: MyTemplate) => (
    <div key={my?.id ?? look} className={`shf-cell${!my && look === now ? " on" : ""}`}>
      <button type="button" className="shf-pick" onClick={() => choose(look, my)} aria-label={`${item ? "Change to" : "New card"}: ${my?.name ?? lookName(look)}`}>
        <span className="shf-card" inert>{draw(sample(look, my))}</span>
        <span className="shf-name"><b>{my?.name ?? lookName(look)}</b><span className="shf-tags">{!item && votes(look) && <em className="shf-poll">Poll</em>}{my ? <em className="shf-mine"><i className="ti ti-bookmark" aria-hidden />Mine</em> : isTemplate(look) ? <em className="shf-new">New</em> : <Heritage />}</span></span>
        <small>{my ? `Made from ${lookName(look)}` : `Good for: ${shelf[look].good}`}</small>
        {!my && (look === now ? <small className="shf-use">What this card is now</small> : used[look]?.length ? <small className="shf-use">On your site: {used[look].slice(0, 2).map((i) => i.title || "Untitled").join(", ")}{used[look].length > 2 ? ` and ${used[look].length - 2} more` : ""}</small> : null)}
      </button>
      {my && (naming === my.id
        ? <form className="shf-tools" onSubmit={(e) => { e.preventDefault(); const n = String(new FormData(e.currentTarget).get("n") ?? "").trim().slice(0, 40); if (n) onMine(mine.map((t) => (t.id === my.id ? { ...t, name: n } : t))); setNaming(null); }}><input className="inp" name="n" autoFocus defaultValue={my.name} maxLength={40} aria-label="New name" /><button type="submit" className="b-out b-sm">OK</button></form>
        : <div className="shf-tools"><button type="button" onClick={() => setNaming(my.id)}><i className="ti ti-edit" />Rename</button><button type="button" onClick={() => onMine(mine.filter((t) => t.id !== my.id))}><i className="ti ti-trash" />Remove</button></div>)}
    </div>
  );

  return (
    <dialog ref={box} className="info-dlg shf" aria-label={item ? "Change design" : "Add a card"} onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      <header className="shf-top">
        <div><b>{item ? `Change the design of “${item.title || "Untitled"}”` : "Pick a design for your new card"}</b>
          <small>{item?.type === "poll" ? `This is your poll in every design its ${item.poll_options.length} choices fit${item.poll_options.length > 2 ? " (most of the others hold only two)" : ""}. Its title, choices, votes and picture stay; what you styled on the design it has now comes back if you return to it.` : item ? "This is your card in each design. Its title, photos, story and list stay; what you styled on the design it has now comes back if you return to it." : "The words and photos here are only examples: your card opens empty, ready to fill in, and you can change its design later."}</small></div>
        <button type="button" className="adm-iconbtn" aria-label="Close" onClick={onClose}><i className="ti ti-x" /></button>
      </header>
      <div className="shf-bar">
        <div className="look-seg" role="group" aria-label="Which designs">
          {([["all", "All"], ["new", "New"], ["old", "Heritage"], ...(comic && !item ? [["poll", "Polls"]] : []), ["mine", "My templates"]] as [Filter, string][]).map(([k, label]) => <button key={k} type="button" className={filter === k ? "on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>{k === "old" && <i className="ti ti-crown" aria-hidden />}{label} {count[k]}</button>)}
        </div>
        {!item && cats.length > 0 && <div className="stu-pills"><span>Subsection:</span>{cats.map((c) => <button key={c} type="button" className={c === cat ? "on" : ""} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>}
        {!item && !comic && <button type="button" className="stu-link" onClick={() => { onPoll(cat); onClose(); }}>Add a poll instead</button>}
      </div>
      <div className="shf-grid">
        {(filter === "all" || filter === "mine") && own.map((t) => cell(t.look, t))}
        {looks.map((k) => cell(k))}
        {filter === "mine" && own.length === 0 && <p className="hint shf-none">Nothing here yet. Style a card the way you like, then press “Save as my template” at the end of Colours &amp; style.</p>}
      </div>
      <p className="shf-note"><i className="ti ti-crown" aria-hidden /> Heritage are the designs your site had before the templates. They stay exactly as they are, and only you see the crown.</p>
    </dialog>
  );
}
