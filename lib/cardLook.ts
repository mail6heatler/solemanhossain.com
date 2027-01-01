/**
 * Which card a G1 note (layout "notes") or a G2 window (layout "windows") is, chosen by the dashboard's own words: the Subsection's name picks it,
 * unless the owner chooses one in the entry's Card look box. Stored as items.card.
 */
import { cleanPartSizes, type PartSizes } from "./partSize";
import { studyLookOf, type StudyInfo, type StudyLook } from "./studyItem";
import { comicLookOf, comicPollOf, type ComicAnyLook, type ComicInfo } from "./comicItem";
import { awardLookOf, type AwardInfo, type AwardLook } from "./awardItem";
import { scrapLookOf, type ScrapInfo, type ScrapLook } from "./scrapItem";
import { PROJECT_LOOKS, cleanMore, type ProjectMore } from "./projectCard";
import { ME_LOOKS } from "./meCard";
import { TRAVEL_LOOKS, TRAVEL_PAGE, isTravelLook } from "./travelCard";
import { cleanDresses, type Dresses } from "./cardDress";
import { MADE_TEMPLATE_LOOKS, ME_TEMPLATE_LOOKS, TEMPLATES, TRIP_TEMPLATE_LOOKS, cleanRows, isTripTemplate, type Row } from "./cardTemplates";

export const NOTE_LOOKS = [
  ["manual", "Instruction manual"],
  ["sign", "Protest sign"],
  ["story", "Story"],
  ["fact", "Collectible card"],
  ["plain", "Plain note"],
  ...ME_LOOKS, // an entry drawn as the thing it's about (lib/meCard.ts), only ever chosen by hand
  ...ME_TEMPLATE_LOOKS, // the section's collection of templates (lib/cardTemplates.ts), chosen by hand too
] as const;
export const WIN_LOOKS = [
  ["sheet", "Spreadsheet"],
  ["code", "Code editor with a terminal"],
  ["notes", "Notes app"],
  ["console", "Pocket games console"],
  ["browser", "Browser window"],
  ...PROJECT_LOOKS, // a project drawn as the thing it is (lib/projectCard.ts), only ever chosen by hand
  ...MADE_TEMPLATE_LOOKS, // the section's collection of templates (lib/cardTemplates.ts), chosen by hand too
] as const;
export const TRIP_LOOKS = [
  ["ticket", "Boarding pass"],
  ["camera", "Camera"],
  ["bucket", "Bucket-list note"],
  ["polaroid", "Polaroid"],
  ["postcard", "Postcard"],
  ...TRAVEL_LOOKS, // a trip drawn as the thing you'd remember it by (lib/travelCard.ts), only ever chosen by hand
  ...TRIP_TEMPLATE_LOOKS, // the section's collection of templates (lib/cardTemplates.ts), chosen by hand too
] as const;
/** the five older frames, one of which every trip's own page is drawn as (components/site/TripFrame.tsx) */
export type TripOldLook = "ticket" | "camera" | "bucket" | "polaroid" | "postcard";
export type NoteLook = (typeof NOTE_LOOKS)[number][0];
export type TripLook = (typeof TRIP_LOOKS)[number][0];
export type WinLook = (typeof WIN_LOOKS)[number][0];
export type CardInfo = { look: NoteLook | WinLook | TripLook | ""; /** the size of each part the owner dragged in the live editor (lib/partSize.ts) */ parts?: PartSizes;
  /** this card's own photo (the manual's photo, the story's face); without one the card uses the hero photo */ face?: string;
  /** a drawn card's own details (lib/projectCard.ts, lib/meCard.ts) */ more?: ProjectMore;
  /** its colours, lettering, material and so on, per design (lib/cardDress.ts) */ dress?: Dresses; /** a template's list of things: dishes, friends, dates (lib/cardTemplates.ts) */ rows?: Row[] };
export const EMPTY_CARD: CardInfo = { look: "" };

const KEYS: string[] = [...NOTE_LOOKS.map(([k]) => k), ...WIN_LOOKS.map(([k]) => k), ...TRIP_LOOKS.map(([k]) => k)];

export function cleanCard(raw: unknown): CardInfo {
  let o: Record<string, unknown> = {};
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (v && typeof v === "object" && !Array.isArray(v)) o = v as Record<string, unknown>;
  } catch { /* unreadable: treat as empty */ }
  const parts = cleanPartSizes(o.parts);
  const face = typeof o.face === "string" && o.face.length <= 2000 && /^(https:\/\/|\/)/.test(o.face.trim()) ? o.face.trim() : "";
  const more = cleanMore(o.more), dress = cleanDresses(o.dress), rows = cleanRows(o.rows);
  return { look: KEYS.includes(String(o.look)) ? (o.look as CardInfo["look"]) : "", ...(Object.keys(parts).length ? { parts } : {}), ...(face ? { face } : {}), ...(Object.keys(more).length ? { more } : {}),
    ...(Object.keys(dress).length ? { dress } : {}), ...(rows.length ? { rows } : {}) };
}

/** G1: the manual for who they are, a protest sign for beliefs, a story for what's on now, a collectible card for facts. */
export function noteLookOf(subsection: string, chosen: CardInfo["look"] = ""): NoteLook {
  if (chosen && NOTE_LOOKS.some(([k]) => k === chosen)) return chosen as NoteLook;
  const s = subsection.toLowerCase();
  if (/\b(manual|unfiltered|about|bio\w*|who|intro\w*|guide)\b/.test(s)) return "manual";
  if (/\b(belie\w*|values?|principles?|rules?|die on|opinions?|manifesto)\b/.test(s)) return "sign";
  if (/\b(currently|current|obsess\w*|now|lately|playing|watching|reading|listening|loving)\b/.test(s)) return "story";
  if (/\b(facts?|random|trivia|define\w*|quirks?)\b/.test(s)) return "fact";
  return "plain";
}

/** G2: a spreadsheet for data, an editor for code, a notes app for brain dumps, a games console for side quests. */
export function winLookOf(subsection: string, chosen: CardInfo["look"] = ""): WinLook {
  if (chosen && WIN_LOOKS.some(([k]) => k === chosen)) return chosen as WinLook;
  const s = subsection.toLowerCase();
  if (/\b(data\w*|analy\w*|dashboards?|charts?|reports?|excel|sheets?|numbers|statistic\w*)\b/.test(s)) return "sheet";
  if (/\b(code|coding|problems?|program\w*|dev\w*|engineer\w*|scripts?|algorithms?|software|apps?)\b/.test(s)) return "code";
  if (/\b(brain|dumps?|ideas?|notes?|thoughts?|sketch\w*|drafts?)\b/.test(s)) return "notes";
  if (/\b(side|quests?|fun|games?|hobb\w*|play\w*|experiments?)\b/.test(s)) return "console";
  return "browser";
}

/** The card an entry is, for the section's layout: a window for Made (G2), a note otherwise. */
export function cardLookOf(layout: string, it: { category: string; card: CardInfo; study?: StudyInfo; comic?: ComicInfo; award?: AwardInfo; scrap?: ScrapInfo; mood?: string; date_label?: string; type?: string; poll_options?: string[]; media?: { type: string }[] }): NoteLook | WinLook | TripLook | StudyLook | ComicAnyLook | AwardLook | ScrapLook {
  if (layout === "scrapbook") return scrapLookOf(it.category, it.scrap?.look ?? "");
  if (layout === "awards") return awardLookOf(it.category, it.mood ?? "", it.date_label ?? "", it.award);
  if (layout === "study") return studyLookOf(it.category, it.study?.look ?? "");
  if (layout === "comic") return it.type === "poll"
    ? comicPollOf(it.category, it.poll_options ?? [], it.comic?.look ?? "", !!it.media?.some((m) => m.type !== "audio"))
    : comicLookOf(it.category, it.comic?.look ?? "");
  return layout === "windows" ? winLookOf(it.category, it.card.look) : layout === "tickets" ? tripLookOf(it.category, it.card.look) : noteLookOf(it.category, it.card.look);
}

/** G3: a camera for quests, a note for the bucket list, a polaroid for "Through my eyes", a postcard for moments, and a boarding pass otherwise. */
export function tripLookOf(subsection: string, chosen: CardInfo["look"] = ""): TripLook {
  if (chosen && TRIP_LOOKS.some(([k]) => k === chosen)) return chosen as TripLook;
  const s = subsection.toLowerCase();
  if (/\b(quests?|missions?|challenges?)\b/.test(s)) return "camera";
  if (/\b(buckets?|dreams?|wish(es)?|someday)\b/.test(s)) return "bucket";
  if (/\b(eyes?|photos?|snapshots?|lens)\b/.test(s)) return "polaroid";
  if (/\b(moments?|wander\w*|postcards?|memor(y|ies))\b/.test(s)) return "postcard";
  return "ticket";
}

/** The older frame a look's own page is drawn as: itself, unless it's one of the drawn cards or templates. */
export const tripPageOf = (look: TripLook): TripOldLook => (isTravelLook(look) ? TRAVEL_PAGE[look] : isTripTemplate(look) ? (TEMPLATES[look].page as TripOldLook) : look);

/** A quest's progress from its Status: done fills the bar, anything under way half of it, nothing an empty one. */
export function questProgress(status: string): { level: number; label: string } {
  const s = status.toLowerCase().trim();
  if (!s) return { level: 0, label: "New quest" };
  if (/\b(done|finished|complete\w*|shipped|launched|live)\b/.test(s)) return { level: 10, label: "Quest complete" };
  return { level: 5, label: `Quest ${s}` };
}
