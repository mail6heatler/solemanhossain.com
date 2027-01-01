/** What the templates' drawings (tplLife.tsx, tplMe.tsx, tplMade.tsx, tplIdeas.tsx, tplFeed.tsx, tplGrowth.tsx, tplTrips.tsx) and their movement (tplEngine.ts) agree on, apart from both so neither downloads the other. */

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

/** how many medals a rack has hooks for, patches a jacket has room for, lines a report card */
export const MEDALS = 5, PATCHES = 6, SUBJECTS = 5;
/** what a medal is made of, from how it went (0 gold, 1 silver, 2 bronze, 3 for taking part), and what's written on it */
export function medalOf(s: string): [number, string] {
  const t = s.toLowerCase(), nth = /\b(\d{1,3})(?:st|nd|rd|th)\b/.exec(t), no = nth ? Number(nth[1]) : 0;
  const kind = no ? Math.min(no, 4) - 1 : /\b(gold|champions?|winners?|won|first)\b/.test(t) ? 0 : /\b(silver|runners?[- ]up|second)\b/.test(t) ? 1 : /\b(bronze|third)\b/.test(t) ? 2 : 3;
  return [kind, nth ? nth[0] : ["1st", "2nd", "3rd", "★"][kind]];
}
/** how high each number sends the puck, beside the biggest one, which rings the bell (1); halfway without a number */
export function hitsOf(list: string[]): number[] {
  const n = list.map((s) => { const m = s.match(READING); return m ? Number(m[0].replace(/[,%]/g, "")) : NaN; }), most = Math.max(0, ...n.filter(Number.isFinite));
  return n.map((x) => (Number.isFinite(x) && most > 0 ? Math.max(0.1, x / most) : 0.5));
}
/** how a mark is written: a letter or a number large and ringed, a few words, or a whole remark */
export const markOf = (s: string) => { const n = [...s].length; return n <= 4 ? "s" : n <= 15 ? "m" : "l"; };
/** how tall he is at step `j` of `n`, of the door's height */
export const tallOf = (j: number, n: number) => (n > 1 ? 0.5 + (0.37 * j) / (n - 1) : 0.84);
/** the way up a mountain, in hundredths of its picture: by itself, and beside a photo */
export const TRAIL: [number, number][][] = [[[15, 91], [60, 80], [35, 64], [66, 50], [49, 34], [56, 10]], [[62, 92], [91, 80], [66, 65], [91, 50], [75, 34], [80, 10]]];
/** where camp `j` of `n` stands on it; the last is the top */
export function campAt(j: number, n: number, beside: boolean): [number, number] {
  const way = TRAIL[beside ? 1 : 0], legs = way.slice(1).map(([x, y], i) => Math.hypot(x - way[i][0], y - way[i][1]));
  let left = (n > 1 ? j / (n - 1) : 1) * legs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < legs.length; i++) { if (left <= legs[i] || i === legs.length - 1) { const f = Math.min(1, left / legs[i]); return [Math.round((way[i][0] + (way[i + 1][0] - way[i][0]) * f) * 10) / 10, Math.round((way[i][1] + (way[i + 1][1] - way[i][1]) * f) * 10) / 10]; } left -= legs[i]; }
  return way[0];
}

/** how many things a suitcase shows, stamps a passport's page, keys a hotel's rack */
export const PACKED = 6, STAMPS = 5, HOOKS = 6;
/** the distance a milestone's words start with ("240 km. Still cha."), and the words after it; "" when they don't */
export function kmOf(s: string): [string, string] { const m = s.match(/^\s*(\d{1,2}(?:,\d{2,3})+|\d{1,5}(?:\.\d)?)\s*(?:km|k\.m\.?|kilomet(?:er|re)s?)\b[\s.,:;–—-]*/i); return m ? [m[1], s.slice(m[0].length)] : ["", s]; }
/** the number over a hook: the room's own when the words say it, else one in order */
export const roomOf = (s: string, i: number) => s.match(/\b(?:room|no\.?|flat|cabin|seat)\s*([a-z]?\d{1,4}[a-z]?)\b/i)?.[1].toUpperCase() ?? String(101 + i);

/** A list's row as its card writes it: the two lines, and what the drawing itself needs from them (a level, a time, a number). */
export function saidOn(look: string, t: string, s: string): [string, string] | [string, string, string] {
  if (look === "mixer") return [t, /^\s*\d+\s*%?\s*$/.test(s) ? `${levelOf(s)}%` : s, String(levelOf(s))];
  if (look === "clock") return [t, s, String(minutesOf(t) ?? "")];
  if (look === "dials") return [t, s, String(gaugeOf(s))];
  if (look === "striker") { const no = readingOf(s); return [t, no && s.trimStart().startsWith(no) ? s.trimStart().slice(no.length).replace(/^[\s.,:;–—-]+/, "") : s, no]; }
  if (look === "milepost") { const [no, rest] = kmOf(s); return [t, rest, no]; }
  if (look === "keyrack") return [t, s.replace(/^\s*(?:room|cabin|flat|seat)\s*[a-z]?\d{1,4}[a-z]?[\s.,:;–—-]*/i, ""), ""];
  if (look === "jersey") { const { no, rest } = shirtOf(s); return [t, rest, no]; }
  return [t, s];
}
