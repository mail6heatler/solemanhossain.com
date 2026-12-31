/** Sums on colours, as #rrggbb: mixing two, how well one reads on another (the web's own contrast rule: 4.5 is comfortable), and the nearest shade that does. */
export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => `#${c.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0")).join("")}`;

/** `a` with `share` (0 to 1) of `b` in it */
export const mixed = (a: string, b: string, share: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((n, i) => n + (y[i] - n) * share)); };
const light = (h: string) => { const [r, g, b] = rgb(h).map((n) => { const v = n / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** 1 (the same) to 21 (black on white) */
export const contrast = (a: string, b: string) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Black or white ink, whichever reads better on this colour: one of the two always passes 4.5 */
export const inkOn = (bg: string) => (contrast("#14110d", bg) >= contrast("#ffffff", bg) ? "#14110d" : "#ffffff");
/** `c` itself if it reads on `bg`, else the nearest lighter or darker shade of it that does */
export function readable(c: string, bg: string, least = 4.5): string {
  if (contrast(c, bg) >= least) return c;
  for (let s = 0.04; s < 1; s += 0.04) for (const to of [inkOn(bg), inkOn(bg) === "#ffffff" ? "#000000" : "#ffffff"]) { const t = mixed(c, to, s); if (contrast(t, bg) >= least) return t; }
  return inkOn(bg);
}
