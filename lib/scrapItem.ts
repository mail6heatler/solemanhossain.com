/**
 * What a Scrapbook pages entry stores (items.scrap): the page it's chosen to be, if the owner chose one, and a ritual's ticked days.
 * Its Subsection picks the page otherwise: a photo diary gets a diary page with a taped photo, where they've lived a scrap of map with a pin,
 * rituals a habit tracker, and random snapshots a pile of photos under a paperclip.
 */
import { LIFE_LOOKS } from "./lifeCard";
import { LIFE_TEMPLATE_LOOKS } from "./cardTemplates";

export const SCRAP_LOOKS = [
  ["diary", "Diary page with a taped photo"],
  ["lived", "Scrap of map with a pin"],
  ["ritual", "Habit tracker with ticks"],
  ["snaps", "Pile of photos under a paperclip"],
  // drawn cards that go through the pictures one press at a time (lib/lifeCard.ts), only ever chosen by hand
  ...LIFE_LOOKS,
  // the section's collection of templates (lib/cardTemplates.ts), chosen by hand too
  ...LIFE_TEMPLATE_LOOKS,
] as const;
export type ScrapLook = (typeof SCRAP_LOOKS)[number][0];

/** Monday first. The tracker ticks the days in `days`. */
export const SCRAP_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/**
 * What a page is about, which decides how it's decorated (the drawing where a photo would go, the map's kind, the tracker's kind and the patch):
 * picked from its tags, then its other words (`scrapMotifOf`), or chosen in the dashboard. Rugged things, never hearts or flowers (the owner,
 * 2026-12-22: "don't make it feminine, keep it masculine").
 */
export const SCRAP_MOTIFS = [
  ["gym", "Gym: a barbell and plates"],
  ["work", "Office: a laptop, charts and coffee"],
  ["class", "Class: a chalkboard and a paper plane"],
  ["music", "Concert: a stage, speakers and lights"],
  ["football", "Football: a turf, a goal and the ball"],
  ["feast", "Family and weddings: fairy lights and a pot of kacchi"],
  ["campus", "College: books, a backpack and a calculator"],
  ["uni", "University days: the campus blocks and the gate"],
  ["village", "The village: a tin-roofed house, palms and the paddy field"],
  ["cricket", "Childhood: para cricket on a brick wall"],
  ["night", "Night out: the city at night"],
  ["tea", "Tea stall: a kettle and cups of cha"],
  ["hills", "Hills and the sea: a survey map"],
  ["city", "City: a street plan"],
  ["camera", "Snapshots: a camera and film"],
  ["compass", "Explorer: a compass on an old map"],
] as const;
export type ScrapMotif = (typeof SCRAP_MOTIFS)[number][0];

const MOTIF_WORDS: [ScrapMotif, RegExp][] = [
  ["gym", /\b(gym|lift\w*|workouts?|fitness|muscles?|weights?|bench ?press|deadlifts?|squats?|cardio|protein|bodybuilding)\b/],
  ["work", /\b(office|work|works|working|jobs?|careers?|data|dashboards?|spreadsheets?|excel|meetings?|desk|officer|company|corporate|business)\b/],
  ["class", /\b(class|classes|classroom|lectures?|lessons?|exams?|teachers?|faculty|courses?|semesters?|quiz)\b/],
  ["music", /\b(concerts?|music|bands?|gigs?|songs?|guitar|stage|festivals?|fest|dj)\b/],
  ["football", /\b(football|turf|soccer|futsal|goals?|messi)\b/],
  ["feast", /\b(weddings?|biye|marriage|married|holud|reception|engagement|walima|family|cousins?|mama|chacha|khala|fupu|eid|feast|biryani|kacchi)\b/],
  // whole phrases only, and before "campus", because a page about the university years is the campus itself, not a desk of textbooks;
  // nothing already on the site says any of these, so no page changes its decoration
  ["uni", /\b(nsu days|uni days|campus days|university days|university life|campus life|varsity days)\b/],
  ["campus", /\b(college|universit\w*|campus|school|nsu|students?|hostel|graduat\w*|varsity|study|studies)\b/],
  ["village", /\b(village|gram|paddy|canal|pukur|tin ?roof|countryside|desher bari)\b/],
  ["cricket", /\b(childhood|little|kids?|child|cricket|boyhood|grew up|growing up|para)\b/],
  ["night", /\b(nights?|night-?outs?|late|midnight|outings?)\b/],
  ["tea", /\b(tea|cha|chai|tong|adda|locals?|strangers?|people|talks?|stories|chill\w*|hang ?outs?)\b/],
  ["hills", /\b(hills?|village|villages|sitakunda|chattogram|chittagong|bhatiary|mountains?|sea|river|hometown|born)\b/],
  ["city", /\b(city|dhaka|towns?|apartments?|flats?|r\/a|blocks?|roads?|streets?|urban|bashundhara|gulshan|banani|dhanmondi|uttara|mirpur)\b/],
  ["camera", /\b(photos?|snap\w*|pics?|pictures?|camera|memories|moments?)\b/],
];

/** What a page is about: the dashboard's choice, else its tags, else its subsection, title, subtitle and place. */
export function scrapMotifOf(it: { category: string; title?: string; subtitle?: string; tags?: string[]; location?: string }, chosen: ScrapMotif | "" = ""): ScrapMotif {
  if (chosen) return chosen;
  const tags = (it.tags ?? []).join(" ").toLowerCase();
  for (const [m, words] of MOTIF_WORDS) if (words.test(tags)) return m;
  const text = `${it.title ?? ""} ${it.subtitle ?? ""} ${it.category} ${it.location ?? ""}`.toLowerCase();
  for (const [m, words] of MOTIF_WORDS) if (words.test(text)) return m;
  return "compass";
}

export type ScrapInfo = { look: ScrapLook | ""; motif: ScrapMotif | ""; days: number[] };
export const EMPTY_SCRAP: ScrapInfo = { look: "", motif: "", days: [] };

export function cleanScrap(raw: unknown): ScrapInfo {
  let o: Record<string, unknown> = {};
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (v && typeof v === "object" && !Array.isArray(v)) o = v as Record<string, unknown>;
  } catch { /* unreadable: treat as empty */ }
  const days = Array.isArray(o.days) ? o.days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d < 7) : [];
  return {
    look: SCRAP_LOOKS.some(([k]) => k === o.look) ? (o.look as ScrapLook) : "",
    motif: SCRAP_MOTIFS.some(([k]) => k === o.motif) ? (o.motif as ScrapMotif) : "",
    days: Array.from(new Set(days)).sort((a, b) => a - b),
  };
}

/** The page an entry gets: what the owner chose, or else the words in its Subsection's name. */
export function scrapLookOf(subsection: string, chosen: ScrapLook | "" = ""): ScrapLook {
  if (chosen) return chosen;
  const s = subsection.toLowerCase();
  if (/\b(diar\w*|journal\w*)\b/.test(s)) return "diary";
  if (/\b(lived?|living|homes?|hous\w*|moved|moving|cit(y|ies)|towns?|places?|neighbou?rhoods?|address\w*)\b/.test(s)) return "lived";
  if (/\b(rituals?|habits?|routines?|daily|every\w*|mornings?|nights?|weekly)\b/.test(s)) return "ritual";
  if (/\b(snap\w*|random|dumps?|misc\w*|bits|moments?|photos?|pics?)\b/.test(s)) return "snaps";
  return "diary";
}

/** The days left unticked when there are only one or two of them, for a tracker's "rest day" stamp ("FRI", "FRI · SUN"). */
export function restOf(days: number[]) {
  if (days.length < 5) return "";
  return SCRAP_DAYS.filter((_, i) => !days.includes(i)).map((d) => d.toUpperCase()).join(" · ");
}

/** The longest run of ticked days, going round the week, for the tracker's "days in a row". */
export function streakOf(days: number[]) {
  if (days.length >= 7) return 7;
  const on = new Set(days);
  let best = 0;
  for (let start = 0; start < 7; start++) {
    let n = 0;
    while (n < 7 && on.has((start + n) % 7)) n++;
    best = Math.max(best, n);
  }
  return best;
}
