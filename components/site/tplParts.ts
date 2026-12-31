/** What the templates' drawings (tplLife.tsx, tplMe.tsx, tplMade.tsx, tplIdeas.tsx, tplFeed.tsx) and their movement (tplEngine.ts) agree on, apart from both so neither downloads the other. */

/** how many of a list's things a tiffin carrier and a carrom board show at once; the engine writes the next ones on the same tiers and pieces */
export const TIERS = 5, PIECES = 8;
/** what's written on a carrom piece: the initials */
export const initials = (name: string) => {
  const w = name.trim().split(/\s+/).filter(Boolean);
  return (w.length > 1 ? [...w[0]][0] + [...w[w.length - 1]][0] : [...(w[0] ?? "")].slice(0, 1).join("")).toUpperCase();
};

/** how many sliders a mixing desk has, buttons a vending machine, number plates a scoreboard */
export const SLIDERS = 5, KEYS = 6, PLATES = 6;
/** a slider's level, from the first number in what's typed; halfway without one */
export const levelOf = (s: string) => { const m = s.match(/\d+/); return m ? Math.min(100, Number(m[0])) : 50; };
/** the time in what's typed, in minutes since midnight ("7:30 am", "19.30", "1 pm"), or null */
export function minutesOf(t: string): number | null {
  const m = t.match(/(\d{1,2})(?:\s*[:.]\s*(\d{2}))?\s*(am|pm|a\.m|p\.m)?/i);
  if (!m) return null;
  let h = Number(m[1]);
  const half = m[3]?.[0].toLowerCase();
  if (h > 24 || Number(m[2] ?? 0) > 59) return null;
  if (half === "p" && h < 12) h += 12;
  if (half === "a" && h === 12) h = 0;
  return (h % 24) * 60 + Number(m[2] ?? 0);
}
/** what a clock without a time stands at: ten past ten, as in every shop */
export const SHOP_TIME = 610;
/** a shirt's number, and what's typed after it */
export const shirtOf = (s: string) => { const m = s.match(/^\s*(?:no\.?\s*|#)?(\d{1,3})(?!\d)[\s.,:;–—-]*/i); return m ? { no: m[1], rest: s.slice(m[0].length) } : { no: "", rest: s }; };
/** the name on a shirt's back: the last word, as on a real one */
export const backOf = (t: string) => t.trim().split(/\s+/).pop() ?? "";
/** a vending machine's button: A1, A2, B1… */
export const codeOf = (i: number) => `${"ABCDEFGHIJKLMN"[Math.floor(i / 2) % 14]}${(i % 2) + 1}`;
/** a number on its plates, one letter each, to the right; nothing when it's too long for them (it's written on one long plate then) */
export const platesOf = (t: string) => { const c = [...t.trim()]; return c.length > PLATES ? null : c; };

/** how many numbers a blueprint has, boxes on an assembly line, floors on a building site, chips on a circuit board */
export const MARKS = 5, BOXES = 5, FLOORS = 4, CHIPS = 6;
/** the number on a box of the assembly line at step `i` of `n`: place 2 of its five is under the press; with no steps to go round, the boxes are counted */
export const boxNo = (i: number, place: number, n: number) => { const at = i + place - 2; return n > 1 ? String((((at % n) + n) % n) + 1) : at < 0 ? "" : String(at + 1); };
/** a speedometer's needle when nothing has been measured */
export const IDLE = 9;
const READING = /\d+(?:,\d{2,3})*(?:\.\d+)?%?/;
/** what a speedometer shows: the first number in what's typed, as it was typed; and where its needle stands, which goes up to 100 (halfway without a number) */
export const readingOf = (s: string) => s.match(READING)?.[0].slice(0, 7) ?? "";
export const gaugeOf = (s: string) => { const m = s.match(READING); return m ? Math.min(100, Number(m[0].replace(/[,%]/g, ""))) : 50; };

/** how many spines a bookshelf has, notes a case board, dominoes a row */
export const SPINES = 7, CLUES = 5, TILES = 6;
/** where a station stands on the radio's dial, in %: at its own frequency (88 to 108) when one is typed, else spread evenly along it */
export const stationAt = (text: string, i: number, n: number) => {
  const m = text.match(/\b(?:8[89]|9\d|10[0-8])(?:\.\d+)?\b/);
  return Math.round((m ? Math.min(100, (Number(m[0]) - 88) * 5) : ((i + 0.5) / Math.max(1, n)) * 100) * 10) / 10;
};
/**
 * How far domino `j` of `size` leans once `at` was the last one pushed, in degrees. They are .32 of their height thick and stand .66 of it apart, and turn
 * about their lower right corner: the pushed one rests on the next, which still stands (or lies flat, at the end of the row), and each one before it rests on
 * the one after it.
 */
export const leanOf = (j: number, at: number, size: number) => {
  if (j > at) return 0;
  let a = at >= size - 1 ? 90 : 19.9;
  for (let k = at; k > j; k--) a += (Math.asin(0.66 * Math.cos((a * Math.PI) / 180) - 0.32) * 180) / Math.PI;
  return Math.round(a * 10) / 10;
};

/** how many lines a comic strip shows at once (one less beside a picture), trains a station board */
export const LINES = 3, TRAINS = 5;
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** the two choices in what's typed ("Cha or coffee", "Bus / rickshaw"); one thing alone is asked, to say no or yes to */
export function choiceOf(t: string): { ask: string; two: [string, string] } {
  const text = t.trim().replace(/[?？]+\s*$/, ""), m = text.split(/\s+(?:or|vs\.?|versus|বা|নাকি)\s+|\s*[/|]\s*/i).map((x) => x.trim()).filter(Boolean);
  return m.length > 1 ? { ask: "", two: [upper(m[0]), upper(m[1])] } : { ask: text, two: ["Nope", "Yes"] };
}
/** which side the owner picks, 0 or 1, from the words of their answer; -1 when it isn't said */
export function sideOf(s: string, two: [string, string]): number {
  const t = s.toLowerCase().replace(/[^\p{L}\p{N}\p{M} ]+/gu, " ").replace(/\s+/g, " ").trim(), [a, b] = two.map((x) => ` ${x.toLowerCase()} `.replace(/[^\p{L}\p{N}\p{M}]+/gu, " "));
  if (!t) return -1;
  const at = [` ${t} `.indexOf(a), ` ${t} `.indexOf(b)];
  if (at[0] >= 0 || at[1] >= 0) return at[1] < 0 || (at[0] >= 0 && at[0] < at[1]) ? 0 : 1;
  if (/^(no|nope|nah|never|na|1|left|first)\b/.test(t)) return 0;
  return /^(yes|yeah|yep|always|sure|of course|ha|haan|2|right|second)\b/.test(t) ? 1 : -1;
}
/** a train on the station's board: its time if one is typed first, the plan, how it's going, and the colour of its lamp */
export function trainOf(t: string, s: string): [string, string, string, string] {
  const m = t.match(/^\s*(\d{1,2}[:.]\d{2}(?:\s*[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?)[\s,–-]+(.+)$/i), w = s.toLowerCase();
  const lamp = /\b(cancel\w*|never|missed|closed|lost|gone|failed|no|departed)\b|বাতিল/.test(w) ? "off" : /\b(delay\w*|late|later|soon|tomorrow|waiting|maybe|pending|stuck|slow|next)\b|দেরি/.test(w) ? "late" : /\b(on time|done|arrived|boarding|now|ready|here|yes|open|running|early)\b/.test(w) ? "ok" : "";
  return [m ? m[1].replace(".", ":").replace(/\s+/g, "") : "", m ? m[2].trim() : t.trim(), s.trim(), lamp];
}

/** A list's row as its card writes it: the two lines, and what the drawing itself needs from them (a level, a time, a number). */
export function saidOn(look: string, t: string, s: string): [string, string] | [string, string, string] {
  if (look === "mixer") return [t, /^\s*\d+\s*%?\s*$/.test(s) ? `${levelOf(s)}%` : s, String(levelOf(s))];
  if (look === "clock") return [t, s, String(minutesOf(t) ?? "")];
  if (look === "dials") return [t, s, String(gaugeOf(s))];
  if (look === "jersey") { const { no, rest } = shirtOf(s); return [t, rest, no]; }
  return [t, s];
}
