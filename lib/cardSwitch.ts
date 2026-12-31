import type { Item } from "./data";
import { cleanDress, type Dress } from "./cardDress";
import { drawnFields, isDrawnLook } from "./drawnCard";
import { scrapLookOf, scrapMotifOf, type ScrapLook } from "./scrapItem";
import { SHELVES, isTemplate, type MyTemplate } from "./cardTemplates";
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

/** `to` may be empty: the design its subsection picks. `mine` is one of the owner's own templates, which brings its colours and words along. */
export function switchDesign(it: Item, from: string, to: ScrapLook | "", mine?: MyTemplate): Partial<Item> {
  const next = to || scrapLookOf(it.category);
  if (next === from && !mine) return { scrap: { ...it.scrap, look: to } };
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
  return { scrap: { ...it.scrap, look: to, motif }, card: { ...it.card, more: Object.keys(more).length ? more : undefined, parts, dress: Object.keys(dress).length ? dress : undefined } };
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
  const shelf = SHELVES[layout] ?? {}, motif = scrapMotifOf(it, it.scrap.motif), n = it.media.filter((m) => m.type !== "audio").length;
  const said = !!(it.title.trim() || it.category || it.tags.length); // "compass" is what a card about nothing in particular gets
  const score = (k: string) => { const s = shelf[k]; return (said && motif !== "compass" && s.about.includes(motif) ? 4 : 0) + (n >= s.pics[0] && n <= s.pics[1] ? 1 : 0) + (s.days && it.scrap.days.length ? 3 : 0) + (isTemplate(k) ? 0.5 : 0); };
  return Object.keys(shelf).map((k, i) => ({ k, i, s: score(k) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.k);
}
