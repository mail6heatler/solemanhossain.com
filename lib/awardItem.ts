import { GROWTH_TEMPLATE_LOOKS, TEMPLATES, isGrowthTemplate, type GrowthTemplate } from "./cardTemplates";
import { GROWTH_LOOKS, GROWTH_PAGE, isGrowthLook, type GrowthLook } from "./growthCard";

/** What an Achievement wall entry stores (items.award): the object it's chosen to be, if the owner chose one, and the details its Details box asks for. */
export const AWARD_LOOKS = [
  ["trophy", "Star on the red carpet"],
  ["cert", "Certificate with a gold seal"],
  ["paper", "Research paper page"],
  ["id", "RFID staff card, bright"],
  ["plate", "RFID staff card, faded"],
  ["student", "Student ID card"],
  ["medal", "Newspaper front page"],
  ["crack", "Mended in gold"],
] as const;

/** the older cards, and what is only ever chosen: G6's drawn cards (lib/growthCard.ts) and its templates (lib/cardTemplates.ts) */
export type AwardOldLook = (typeof AWARD_LOOKS)[number][0];
export type AwardLook = AwardOldLook | GrowthLook | GrowthTemplate;
/** the older card a look's own page is drawn as, and whose Details it asks for */
export const awardPageOf = (look: AwardLook): AwardOldLook => (isGrowthLook(look) ? GROWTH_PAGE[look] : isGrowthTemplate(look) ? (TEMPLATES[look].page as AwardOldLook) : look);
export type AwardInfo = {
  look: AwardLook | "";
  /** a job's */
  position: string; company: string; start: string; end: string; still: boolean;
  /** a certificate's */
  issuer: string; issued: string; expires: string; credential: string;
  /** a medal's or a trophy's */
  by: string;
  /** a research paper's (2026-12-22): who wrote it, where it was published, its DOI */
  authors: string; venue: string; doi: string;
  /** a student card's department (its role is `position`, its school `company`, its card number `credential`) */
  dept: string;
};
export const EMPTY_AWARD: AwardInfo = { look: "", position: "", company: "", start: "", end: "", still: false, issuer: "", issued: "", expires: "", credential: "", by: "", authors: "", venue: "", doi: "", dept: "" };

const TEXT_FIELDS = ["position", "company", "start", "end", "issuer", "issued", "expires", "credential", "by", "authors", "venue", "doi", "dept"] as const;
export const AWARD_TEXT_MAX = 80;
/** a paper's authors and where it was published can be long: a conference's full name alone is often over 100 letters */
export const AWARD_LONG_MAX = 200;
export const awardMax = (k: string) => (k === "authors" || k === "venue" ? AWARD_LONG_MAX : AWARD_TEXT_MAX);

export function cleanAward(raw: unknown): AwardInfo {
  let parsed: unknown = raw;
  if (typeof raw === "string") { try { parsed = JSON.parse(raw); } catch { parsed = {}; } }
  const o = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  const out: AwardInfo = { ...EMPTY_AWARD };
  if ([...AWARD_LOOKS, ...GROWTH_LOOKS, ...GROWTH_TEMPLATE_LOOKS].some(([k]) => k === o.look)) out.look = o.look as AwardLook;
  for (const k of TEXT_FIELDS) if (typeof o[k] === "string") out[k] = o[k].trim().slice(0, awardMax(k));
  out.still = o.still === true;
  return out;
}

/** A Date saying this means it's still going on. */
export const isNow = (date: string) => /\b(now|present|current|currently|today|ongoing)\b/i.test(date);

/** Whether this is a job they still have: the tick says so, or with no End given, a Date saying Now. */
export const isCurrent = (date: string, a: Pick<AwardInfo, "still" | "end">) => a.still || (!a.end.trim() && isNow(date));

/** The object an entry gets: what the owner chose, or else the words in its Subsection, whether it's a job they still have, and its Mood. */
export function awardLookOf(subsection: string, mood: string, date: string, a: Pick<AwardInfo, "look" | "still" | "end"> = EMPTY_AWARD): AwardLook {
  if (a.look) return a.look;
  const s = subsection.toLowerCase();
  if (/\b(hall|fame|proud\w*|greatest|legend\w*)\b/.test(s)) return "trophy";
  if (/\b(research\w*|papers?|publications?|published|journals?|thes[ie]s)\b/.test(s)) return "paper";
  if (/\b(students?|universit\w*|campus|schools?|colleges?)\b/.test(s)) return "student";
  if (/\b(skills?|certif\w*|courses?|diplomas?|degrees?|licen[cs]es?|training|education)\b/.test(s)) return "cert";
  if (/\b(careers?|jobs?|work\w*|roles?|positions?|milestones?)\b/.test(s)) return isCurrent(date, a) ? "id" : "plate";
  return mood === "sad" ? "crack" : "medal"; // the Mood called "heavy"
}

/** A title like "Data Officer at T.K. Group" already names the position and the company, so those boxes can stay empty. */
export function jobFromTitle(title: string) {
  const m = /^(.+?)\s+at\s+(.+)$/i.exec(title.trim());
  return m ? { position: m[1], company: m[2] } : { position: title.trim(), company: "" };
}

/** When a job was: "Since March 2024" or "2021 – 2023". */
export function jobSpan(a: Pick<AwardInfo, "start" | "end" | "still">, current: boolean) {
  const end = a.still ? "" : a.end;
  if (a.start && end) return `${a.start} – ${end}`;
  if (a.start) return current ? `Since ${a.start}` : a.start;
  return end ? `Until ${end}` : "";
}

/** What a certificate, a medal, a trophy or a paper lists under its writing (a paper's own page lists it; its card already says it), once filled in. */
export function awardFields(chosen: AwardLook, a: AwardInfo): [string, string][] {
  const look = awardPageOf(chosen);
  const fields: [string, string][] = look === "cert"
    ? [["Issued by", a.issuer], ["Issued", a.issued], ["Expires", a.expires], ["Credential ID", a.credential]]
    : look === "paper" ? [["Authors", a.authors], ["Published in", a.venue], ["DOI", a.doi]]
    : look === "trophy" || look === "medal" ? [["Awarded by", a.by]] : [];
  return fields.filter(([, v]) => v);
}

/** Everything the Details box says, for the entry's own page, which always shows it all. */
export function awardFacts(it: { category: string; title: string; mood?: string; date_label: string; award: AwardInfo }): [string, string][] {
  const a = it.award;
  const look = awardPageOf(awardLookOf(it.category, it.mood ?? "", it.date_label, a));
  if (look === "student") {
    const card = jobFromTitle(it.title);
    const facts: [string, string][] = [["School", a.company || card.company], ["Role", a.position || card.position], ["Department", a.dept], ["Card number", a.credential], ["When", jobSpan(a, isCurrent(it.date_label, a))]];
    return facts.filter(([, v]) => v);
  }
  if (look !== "id" && look !== "plate") return awardFields(look, a);
  const job = jobFromTitle(it.title);
  const facts: [string, string][] = [["Position", a.position || job.position], ["Company", a.company || job.company], ["When", jobSpan(a, isCurrent(it.date_label, a))]];
  return facts.filter(([, v]) => v);
}
