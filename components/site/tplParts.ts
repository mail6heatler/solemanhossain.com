/** What the templates' drawings (tplLife.tsx, tplMe.tsx) and their movement (tplEngine.ts) agree on, apart from both so neither downloads the other. */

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

/** A list's row as its card writes it: the two lines, and what the drawing itself needs from them (a level, a time, a number). */
export function saidOn(look: string, t: string, s: string): [string, string] | [string, string, string] {
  if (look === "mixer") return [t, /^\s*\d+\s*%?\s*$/.test(s) ? `${levelOf(s)}%` : s, String(levelOf(s))];
  if (look === "clock") return [t, s, String(minutesOf(t) ?? "")];
  if (look === "jersey") { const { no, rest } = shirtOf(s); return [t, rest, no]; }
  return [t, s];
}
