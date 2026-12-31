/**
 * How the owner dresses a card in the live editor ("Colours & style"): its colours, lettering, material, drawing, layout and movement, on top of the design it is
 * (2026-12-31, the owner: "each section will have their own template collection and highly editing options"). Stored per card and per design in
 * `items.card.dress` (`{ [look]: Dress }`), so trying another design and coming back finds the first as it was left. With nothing set, a card is exactly the design.
 * The templates (lib/cardTemplates.ts) take all of it. The designs from before them (Heritage) take the colours, the lettering and movement off: `dressOld`.
 */
import { contrast, inkOn, isHex, mixed, readable } from "./colour";
import { cleanPartSizes, type PartSizes } from "./partSize";

/** the colours of a card: what's behind, the thing drawn on it, its second colour, the writing, the buttons */
export const DRESS_COLOURS = [
  ["bg", "Background"],
  ["obj", "The object"],
  ["trim", "Its second colour"],
  ["text", "Writing"],
  ["btn", "Main button"],
] as const;
export type DressColour = (typeof DRESS_COLOURS)[number][0];
export type Colours = Record<DressColour, string>;

/** Ready-made sets: each one reads well as it is. */
export const DRESS_SETS: readonly (readonly [string, string, Colours])[] = [
  ["steel", "Steel", { bg: "#e4e7ea", obj: "#b9c1c9", trim: "#b3261e", text: "#16202b", btn: "#1f2d3a" }],
  ["rickshaw", "Rickshaw", { bg: "#0f5a6b", obj: "#d8261c", trim: "#f7c600", text: "#fff6dc", btn: "#f7c600" }],
  ["night", "Load-shedding night", { bg: "#10151f", obj: "#25324a", trim: "#ffb52e", text: "#f1f4fa", btn: "#ffb52e" }],
  ["brick", "Old brick", { bg: "#5b2419", obj: "#9c4a30", trim: "#f0d9b0", text: "#fdeedd", btn: "#f0d9b0" }],
  ["paddy", "Paddy field", { bg: "#1f3d24", obj: "#4f8a34", trim: "#e9c84a", text: "#f2f6dc", btn: "#e9c84a" }],
  ["wood", "Workshop wood", { bg: "#e7d3ae", obj: "#8a5527", trim: "#f0c75e", text: "#2c1a0b", btn: "#6d3c15" }],
  ["news", "Newsprint", { bg: "#efe9dc", obj: "#26241f", trim: "#b3261e", text: "#1c1a16", btn: "#b3261e" }],
  ["denim", "Denim", { bg: "#24344f", obj: "#3f5d8c", trim: "#e08a3c", text: "#eef3fb", btn: "#e08a3c" }],
  ["tea", "Strong tea", { bg: "#3a1f10", obj: "#a85a1e", trim: "#f3cf8d", text: "#fbe9cf", btn: "#f3cf8d" }],
  ["river", "Monsoon river", { bg: "#cfe0e2", obj: "#1f6673", trim: "#d9822b", text: "#0e2a30", btn: "#17525d" }],
];

/** The lettering of the title and of what's written on the object: its font, weight, how wide it is beside the usual one (`k` shrinks it to match), and a wide word's letter in em (measured), so a word that must fit a place never splits. */
export const DRESS_FONTS = [
  ["plain", "Plain", '"Space Grotesk", system-ui, sans-serif', 700, 1, .62],
  ["poster", "Poster", 'Syne, system-ui, sans-serif', 800, 0.84, 1.06],
  ["slab", "Block print", '"Alfa Slab One", Rockwell, Georgia, serif', 400, 0.84, .69],
  ["sign", "Signboard", 'Bungee, Impact, system-ui, sans-serif', 400, 0.76, .76],
  ["marker", "Marker", '"Permanent Marker", "Segoe Print", cursive', 400, 0.98, .64],
  ["hand", "Handwriting", 'Caveat, "Segoe Print", cursive', 700, 1.2, .42],
  ["type", "Typewriter", '"JetBrains Mono", ui-monospace, monospace', 700, 0.82, .61],
  ["book", "Old book", 'Fraunces, Georgia, serif', 700, 0.98, .54],
  ["paper", "Newspaper", 'Newsreader, Georgia, serif', 700, 1.02, .6],
  ["digital", "Digital", 'Orbitron, system-ui, sans-serif', 700, 0.78, .74],
  ["comic", "Comic", 'Bangers, "Arial Narrow", system-ui, sans-serif', 400, 1.17, .5],
] as const;
export type DressFont = (typeof DRESS_FONTS)[number][0];

/** What the object is made of. */
export const DRESS_MATS = [
  ["metal", "Metal"],
  ["wood", "Wood"],
  ["paper", "Paper"],
  ["plastic", "Plastic"],
  ["glass", "Glass"],
  ["neon", "Neon"],
] as const;
export type DressMat = (typeof DRESS_MATS)[number][0];

export const DRESS_LAYOUTS = [
  ["photo", "Big photo", "The picture takes all the room the words leave."],
  ["half", "Half and half", "The drawing on the top half, bigger words and the start of the story on the other."],
  ["words", "Big words", "A small picture, a big title and more of the story. Good without photos."],
] as const;
export type DressLayout = (typeof DRESS_LAYOUTS)[number][0];

export const PACE: readonly [number, number] = [40, 250];
export type Dress = {
  c?: Partial<Colours>; font?: DressFont; mat?: DressMat; lay?: DressLayout;
  /** the drawing on the object, and in the picture's place when there's none: "m:<motif>" one of ours, "e:<emoji>", "u:<uploaded picture>"; empty is worked out from the card's words */ art?: string;
  /** this card doesn't move */ still?: 1; /** how fast it moves, in % */ pace?: number; /** it moves only when someone presses something */ quiet?: 1;
  /** the words on the thing itself (its button, its label) while the card is another design, so they come back with it */ w?: Record<string, string>;
  /** and the boxes moved, sized or taken off on this design, for the same reason (`items.card.parts` holds those of the design it is now) */ p?: PartSizes;
};
export type Dresses = Record<string, Dress>;

const pick = <T extends string>(list: readonly (readonly [T, ...unknown[]])[], v: unknown) => (list.some(([k]) => k === v) ? (v as T) : undefined);
const cleanArt = (v: unknown): string => {
  const s = typeof v === "string" ? v.trim() : "";
  if (/^m:[a-z]{2,20}$/.test(s)) return s;
  if (s.startsWith("e:") && s.length > 2 && s.length <= 18 && !/[<>&"'\\\s]/.test(s)) return s;
  return s.startsWith("u:") && s.length <= 2002 && /^u:(https:\/\/|\/)/.test(s) ? s : "";
};
export function cleanDress(raw: unknown): Dress | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>, d: Dress = {}, c: Partial<Colours> = {};
  for (const [k] of DRESS_COLOURS) { const v = (o.c as Record<string, unknown> | undefined)?.[k]; if (isHex(v)) c[k] = v.toLowerCase(); }
  if (Object.keys(c).length) d.c = c;
  const font = pick(DRESS_FONTS, o.font), mat = pick(DRESS_MATS, o.mat), lay = pick(DRESS_LAYOUTS, o.lay), art = cleanArt(o.art), pace = Math.round(Number(o.pace));
  if (font) d.font = font;
  if (mat) d.mat = mat;
  if (lay) d.lay = lay;
  if (art) d.art = art;
  if (o.still === 1 || o.still === true) d.still = 1;
  if (o.quiet === 1 || o.quiet === true) d.quiet = 1;
  if (Number.isFinite(pace) && pace > 0 && pace !== 100) d.pace = Math.min(PACE[1], Math.max(PACE[0], pace));
  if (o.w && typeof o.w === "object" && !Array.isArray(o.w)) {
    const w = Object.fromEntries(Object.entries(o.w).filter((e): e is [string, string] => /^[a-z0-9]{1,12}$/.test(e[0]) && typeof e[1] === "string" && !!e[1].trim()).slice(0, 12).map(([k, v]) => [k, v.trim().slice(0, 240)]));
    if (Object.keys(w).length) d.w = w;
  }
  const p = cleanPartSizes(o.p);
  if (Object.keys(p).length) d.p = p;
  return Object.keys(d).length ? d : undefined;
}
export function cleanDresses(raw: unknown): Dresses {
  const out: Dresses = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw).slice(0, 40)) { const d = /^[a-z0-9]{1,20}$/.test(k) ? cleanDress(v) : undefined; if (d) out[k] = d; }
  return out;
}
/** Has the owner changed how this card looks (what's only kept for a design doesn't count)? */
export const isDressed = (d?: Dress) => !!d && Object.keys(d).some((k) => k !== "w" && k !== "p");

const fontOf = (k: DressFont) => DRESS_FONTS.find(([f]) => f === k)!;
type Vars = Record<string, string | number>;
/** the shades that follow from the writing, the background and the button */
const follow = (c: Pick<Colours, "bg" | "text" | "btn">): Vars => ({
  "--card": c.bg, "--bg": mixed(c.bg, c.text, 0.08), "--bk": mixed(c.bg, c.text, 0.05), "--fg": c.text, "--muted": readable(mixed(c.text, c.bg, 0.28), c.bg), "--line": `${c.text}2b`,
  "--mint": c.btn, "--mint-deep": readable(c.btn, c.bg), "--on": inkOn(c.btn), "--dp": mixed(c.btn, "#000000", 0.45),
});
/** What a template's object looks like from in front: glass lets the background through, neon is a dark thing with lit edges. */
export const faceOf = (obj: string, bg: string, mat: DressMat) => (mat === "glass" ? mixed(bg, obj, 0.42) : mat === "neon" ? mixed("#0a0c12", obj, 0.16) : obj);

/** A template's colours, lettering and movement as CSS variables: all of them, so its stylesheet names none. */
export function dressNew(base: { c: Colours; font: DressFont; mat: DressMat; lay: DressLayout }, d?: Dress) {
  const c = { ...base.c, ...d?.c }, mat = d?.mat ?? base.mat, lay = d?.lay ?? base.lay, f = fontOf(d?.font ?? base.font);
  const face = faceOf(c.obj, c.bg, mat), lit = readable(mixed(c.obj, "#ffffff", 0.35), face, 3);
  const vars: Vars = {
    ...follow(c), "--o": c.obj, "--of": face, "--oi": mat === "neon" ? readable(mixed(c.obj, "#ffffff", 0.62), face, 7) : inkOn(face), "--ol": lit, "--od": mixed(face, "#000000", 0.35),
    "--t": c.trim, "--ti": inkOn(c.trim), "--tr": readable(c.trim, c.bg, 3), "--ts": readable(c.trim, face), "--ff": f[2], "--fw": f[3], "--fk": f[4], "--fl": f[5],
    ...(d?.pace ? { "--pace": d.pace / 100 } : {}),
  };
  return { vars, mat, lay, c };
}
/** What the owner changed on one of the older designs, and nothing when they changed nothing. */
export function dressOld(d?: Dress): { vars?: Vars; cls: string; still: boolean } {
  const { bg, text, btn } = d?.c ?? {}, f = d?.font ? fontOf(d.font) : null, vars: Vars = {};
  if (bg) { vars["--card"] = vars["--bg"] = bg; vars["--bk"] = mixed(bg, inkOn(bg), 0.05); }
  if (text) { vars["--fg"] = text; vars["--line"] = `${text}2b`; }
  if (bg || text) vars["--muted"] = text ? mixed(text, bg ?? (contrast(text, "#ffffff") > 4.5 ? "#ffffff" : "#000000"), 0.22) : mixed(inkOn(bg!), bg!, 0.22);
  if (bg && !text) { vars["--fg"] = inkOn(bg); vars["--line"] = `${inkOn(bg)}2b`; } // a new background never leaves the old writing unreadable
  if (bg || text) { vars["--text-2"] = vars["--muted"]; vars["--muted-2"] = vars["--muted"]; vars["--bg-2"] = vars["--bg"] ?? "transparent"; if (!bg) delete vars["--bg-2"]; }
  if (bg && !btn) vars["--mint-deep"] = `color-mix(in srgb, var(--mint) 45%, ${text ?? inkOn(bg)})`; // small icons in the design's own button colour stay readable on the new background
  if (btn) { vars["--mint"] = btn; vars["--on"] = inkOn(btn); vars["--on-mint"] = inkOn(btn); vars["--dp"] = mixed(btn, "#000000", 0.45); vars["--mint-deep"] = bg ? readable(btn, bg) : btn; vars["--label"] = btn; vars["--patch"] = btn; }
  if (f) { vars["--ff"] = f[2]; vars["--fw"] = f[3]; vars["--fk"] = f[4]; vars["--fl"] = f[5]; }
  return { vars: Object.keys(vars).length ? vars : undefined, cls: `${bg ? " dr-bg" : ""}${bg || text ? " dr-tx" : ""}${btn ? " dr-bt" : ""}${f ? " dr-ff" : ""}${d?.still ? " dr-still" : ""}`, still: !!d?.still };
}
