// The visitors' avatars (2026-12-27, the Terms box): 30 small characters in 10 colours, drawn here as SVG so there is nothing to download and
// nothing anyone uploaded. One is stored as "Tiger:4" (its name and its colour's number); anything else is refused by cleanAv, so a drawing
// can only ever come from this file. Original drawings, no pictures from elsewhere. Loaded only by what shows one.
const K = "#1a1a1a";
/** main colour, darker, lighter, and what stands behind */
const COL = [["#ff9ec4", "#d4508a", "#ffdbe9", "#bfeede"], ["#7ee8a2", "#2f9a5e", "#d3f8df", "#ffd9ea"], ["#8fd3f0", "#3487b0", "#d6f0fb", "#ffe6a6"], ["#ffd166", "#d99a1c", "#fff0c4", "#cfe3ff"], ["#ff9f5a", "#cf5f1a", "#ffe0c7", "#c9f0ee"], ["#ff7a70", "#c23a33", "#ffd5d0", "#d9f2c4"], ["#b79cf5", "#7350c9", "#e6dcff", "#ffefb0"], ["#9bd15a", "#5a8a22", "#e2f3c9", "#ffd8d0"], ["#c99a6b", "#8a5c32", "#f1dcc4", "#cdeaf7"], ["#b9c0c9", "#6c7683", "#e7eaee", "#ffcfe0"]] as const;
export const AV_COLORS = ["Pink", "Mint", "Sky", "Yellow", "Orange", "Red", "Purple", "Green", "Brown", "Grey"];
type Draw = (c: string, d: string, l: string) => string;
const E = (x: number, y: number, rx: number, ry: number, f = "", r = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${f && ` fill="${f}"`}${r ? ` transform="rotate(${r} ${x} ${y})"` : ""}/>`;
const P = (d: string, f = "") => `<path d="${d}"${f && ` fill="${f}"`}/>`, L = (d: string) => P(d, "none");
const R = (x: number, y: number, w: number, h: number, r: number, f = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${f && ` fill="${f}"`}/>`;
const dot = (x: number, y: number, r = 4.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}" stroke="none"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .34}" fill="#fff" stroke="none"/>`;
const two = (y = 54, g = 12, r?: number) => dot(50 - g, y, r) + dot(50 + g, y, r);
const smile = (y = 66, w = 7, h = 6) => L(`M${50 - w},${y} q${w},${h} ${2 * w},0`);
const blush = (y: number, g = 20) => [50 - g, 50 + g].map((x) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#ff6f8d" opacity=".45" stroke="none"/>`).join("");
const nose = (y: number, f = K) => E(50, y, 4, 2.8, f);
const AV: Record<string, Draw> = {
  Bunny: (c, d, l) => E(38, 27, 8, 20, c, -8) + E(62, 27, 8, 20, c, 8) + E(38, 29, 3, 12, l, -8) + E(62, 29, 3, 12, l, 8) + E(50, 62, 29, 26) + two(58) + nose(67, "#ff6f8d") + L("M50,70 v3 M43,73 q3.5,4 7,0 q3.5,4 7,0") + blush(68),
  Robot: (c, d) => L("M50,28 v-12") + E(50, 13, 5, 5, "#ffd166") + R(14, 46, 9, 16, 3, d) + R(77, 46, 9, 16, 3, d) + R(21, 28, 58, 54, 11) + R(29, 38, 42, 22, 7, K) + `<rect x="36" y="44" width="8" height="10" rx="3" fill="#7ee8a2" stroke="none"/><rect x="56" y="44" width="8" height="10" rx="3" fill="#7ee8a2" stroke="none"/>` + L("M37,71 h26 M44,67 v8 M50,67 v8 M56,67 v8"),
  Cat: () => P("M23,52 L21,20 L44,34 Z") + P("M77,52 L79,20 L56,34 Z") + E(50, 59, 30, 26) + two(56) + P("M46.5,64 h7 l-3.5,4 Z", "#ff6f8d") + L("M50,68 q-4,5 -8,2 M50,68 q4,5 8,2 M24,61 h-13 M25,68 l-12,4 M76,61 h13 M75,68 l12,4"),
  Tiger: (c, d) => E(27, 34, 10, 10) + E(73, 34, 10, 10) + E(27, 34, 4, 4, d) + E(73, 34, 4, 4, d) + E(50, 58, 32, 28) + `<g stroke-width="4">${L("M50,31 v10 M39,33 l3,8 M61,33 l-3,8 M20,54 l9,2 M21,66 l9,-1 M80,54 l-9,2 M79,66 l-9,-1")}</g>` + E(50, 70, 14, 10, "#fff") + two(54) + nose(65) + L("M50,68 v3 M44,71 q3,4 6,0 q3,4 6,0"),
  Duck: () => P("M46,26 q-3,-14 10,-14 q-5,7 3,14") + E(50, 54, 30, 30) + two(47, 12) + P("M32,62 q18,-10 36,0 q2,9 -18,10 q-20,-1 -18,-10 Z", "#ff9f43") + L("M34,64 q16,5 32,0") + blush(56, 23),
  Ghost: () => P("M22,86 V48 a28,30 0 0 1 56,0 V86 l-9,-8 l-10,8 l-9,-8 l-9,8 l-10,-8 Z") + two(48, 10, 5.5) + E(50, 63, 5, 7, K) + blush(58, 20),
  Alien: (c, d) => L("M37,26 l-7,-14 M63,26 l7,-14") + E(30, 11, 4, 4, d) + E(70, 11, 4, 4, d) + P("M50,20 C80,20 85,44 75,62 C67,79 58,88 50,88 C42,88 33,79 25,62 C15,44 20,20 50,20 Z") + E(37, 52, 8, 12, K, -24) + E(63, 52, 8, 12, K, 24) + `<circle cx="35" cy="47" r="2.5" fill="#fff" stroke="none"/><circle cx="59" cy="47" r="2.5" fill="#fff" stroke="none"/>` + smile(75, 5, 4),
  Frog: () => E(31, 33, 13, 13) + E(69, 33, 13, 13) + E(50, 61, 35, 25) + E(31, 32, 7.5, 7.5, "#fff") + E(69, 32, 7.5, 7.5, "#fff") + dot(32, 33, 4) + dot(68, 33, 4) + L("M25,62 q25,20 50,0 M47,53 v.1 M53,53 v.1") + blush(59, 29),
  Bear: (c, d, l) => E(25, 34, 12, 12) + E(75, 34, 12, 12) + E(25, 34, 5, 5, d) + E(75, 34, 5, 5, d) + E(50, 58, 32, 28) + E(50, 69, 15, 11, l) + two(53, 13) + nose(64) + L("M50,67 v4 M44,72 q6,5 12,0"),
  Panda: c => E(25, 33, 12, 12, K) + E(75, 33, 12, 12, K) + P("M20,80 q30,14 60,0 l3,14 h-66 Z") + E(50, 56, 32, 28, "#fff") + E(37, 54, 9, 11, K, 20) + E(63, 54, 9, 11, K, -20) + `<circle cx="39" cy="53" r="3.6" fill="#fff" stroke="none"/><circle cx="61" cy="53" r="3.6" fill="#fff" stroke="none"/>` + nose(65) + smile(70, 6, 5),
  Fox: () => P("M22,48 L16,14 L44,32 Z") + P("M78,48 L84,14 L56,32 Z") + P("M17,46 Q50,20 83,46 Q80,70 50,88 Q20,70 17,46 Z") + P("M18,51 Q38,58 50,87 Q23,72 18,51 Z", "#fff") + P("M82,51 Q62,58 50,87 Q77,72 82,51 Z", "#fff") + two(53, 13) + E(50, 84, 5.5, 4, K),
  Owl: (c, d, l) => P("M24,32 L19,12 L40,24 Z") + P("M76,32 L81,12 L60,24 Z") + P("M50,20 C80,20 84,46 82,60 C79,82 64,90 50,90 C36,90 21,82 18,60 C16,46 20,20 50,20 Z") + P("M34,72 q16,-10 32,0 q-2,14 -16,15 q-14,-1 -16,-15 Z", l) + E(36, 48, 14, 14, "#fff") + E(64, 48, 14, 14, "#fff") + dot(37, 48, 6.5) + dot(63, 48, 6.5) + P("M44,57 h12 l-6,10 Z", "#ff9f43"),
  Octopus: () => P("M22,48 a28,30 0 0 1 56,0 V64 q8,14 -3,18 q-9,1 -9,-9 q-2,14 -11,13 q-5,-1 -5,-10 q0,9 -5,10 q-9,1 -11,-13 q0,10 -9,9 q-11,-4 -3,-18 Z") + two(48) + smile(58) + blush(57, 21),
  Penguin: () => E(50, 54, 32, 35) + P("M50,38 C40,26 25,38 28,58 C30,76 40,84 50,84 C60,84 70,76 72,58 C75,38 60,26 50,38 Z", "#fff") + two(51, 11) + P("M42,59 h16 l-8,9 Z", "#ff9f43") + blush(64, 16),
  Monkey: (c, d, l) => E(17, 54, 11, 13, l) + E(83, 54, 11, 13, l) + E(50, 54, 32, 32) + P("M50,42 C40,30 27,40 30,55 C25,72 38,82 50,82 C62,82 75,72 70,55 C73,40 60,30 50,42 Z", l) + two(52, 10) + L("M47,61 v.5 M53,61 v.5") + smile(68, 10, 8),
  Elephant: (c, d) => E(17, 48, 15, 20, d) + E(83, 48, 15, 20, d) + E(50, 46, 29, 29) + two(43, 13) + P("M41,54 C41,72 39,90 54,91 C65,91 66,81 59,80 C55,80 58,70 59,54 Z") + L("M42,64 h15 M42,73 h14") + blush(53, 21),
  Lion: (c, d, l) => [...Array(12)].map((_, i) => E(50 + 29 * Math.cos(i * .5236), 54 + 28 * Math.sin(i * .5236), 12, 12, d)).join("") + E(50, 55, 27, 26, l) + two(51, 10) + nose(61) + L("M50,64 v4 M43,68 q3.5,5 7,0 q3.5,5 7,0") + blush(62, 17),
  Dino: (c, d) => P("M26,32 L31,12 L42,22 L50,8 L58,22 L69,12 L74,32 Z", d) + P("M18,54 C18,32 32,22 50,22 C68,22 82,32 82,54 C82,76 70,86 50,86 C30,86 18,76 18,54 Z") + two(47, 13) + P("M30,63 h40 l-5,8 l-5,-8 l-5,8 l-5,-8 l-5,8 l-5,-8 l-5,8 Z", "#fff"),
  Unicorn: c => P("M50,3 L42,32 L58,32 Z", "#ffd166") + E(50, 59, 28, 29, "#fff") + P("M44,30 C14,30 10,62 18,84 C27,72 24,56 40,44 Z", c) + P("M56,30 C86,30 90,62 82,84 C73,72 76,56 60,44 Z", c) + two(56, 11) + E(50, 76, 15, 9, "#ffd5e2") + L("M45,75 v1.5 M55,75 v1.5") + blush(66, 17),
  Ilish: (c, d) => P("M76,53 L95,34 L91,53 L95,72 Z", d) + P("M44,34 q10,-14 24,-6 l-6,10 Z", d) + P("M5,54 C20,28 58,24 82,53 C58,84 20,80 5,54 Z") + dot(24, 49, 5) + L("M42,37 q9,17 0,34 M54,38 q8,15 0,30 M66,43 q5,10 0,20 M11,61 q7,4 13,0"),
  Mango: () => P("M50,18 C80,15 92,44 79,67 C68,88 40,92 25,75 C8,54 21,21 50,18 Z") + P("M52,19 q1,-13 18,-14 q0,14 -18,14 Z", "#4fae54") + P("M24,45 h22 v8 q-11,10 -22,0 Z M54,45 h22 v8 q-11,10 -22,0 Z M46,48 h8 v3 h-8 Z", K) + smile(68, 9, 7),
  Teacup: () => L("M40,22 q-6,-7 0,-14 M54,22 q-6,-7 0,-14") + `<g stroke-width="6">${L("M74,42 h6 a10,10 0 0 1 0,22 h-8")}</g>` + P("M22,28 H76 L70,86 H28 Z", "#fff") + P("M24.5,40 H74 L69,83 H29 Z") + `<g transform="translate(-1 3)">${two(55, 10) + smile(64)}</g>`,
  Rickshaw: (c, d, l) => E(50, 84, 11, 11, "#fff") + E(50, 84, 3, 3, K) + P("M12,52 C12,20 32,9 50,9 C68,9 88,20 88,52 Z") + P("M25,52 C25,32 36,23 50,23 C64,23 75,32 75,52 Z", d) + L("M50,23 v29 M37,27 l-4,25 M63,27 l4,25") + R(15, 50, 70, 25, 9, l) + E(31, 62, 8, 8, "#ffd166") + E(69, 62, 8, 8, "#ffd166") + dot(31, 62, 3.5) + dot(69, 62, 3.5) + smile(62, 7, 6),
  Cactus: () => P("M32,66 H22 a10,10 0 0 1 -10,-10 V44 a5.5,5.5 0 0 1 11,0 v9 h9 Z") + P("M68,60 H78 a10,10 0 0 0 10,-10 V38 a5.5,5.5 0 0 0 -11,0 v9 h-9 Z") + P("M30,92 V40 a20,20 0 0 1 40,0 V92 Z") + E(43, 18, 6, 6, "#ff6f8d") + E(56, 18, 6, 6, "#ff6f8d") + E(50, 12, 6, 6, "#ff6f8d") + E(50, 18, 4, 4, "#ffd166") + two(48, 9) + smile(58, 5, 5) + L("M38,72 l3,3 M58,74 l3,-3 M48,82 v4"),
  Pizza: (c, d) => P("M14,30 Q50,14 86,30 L50,94 Z", "#ffd166") + P("M8,33 Q50,6 92,33 L87,42 Q50,19 13,42 Z", d) + E(33, 47, 5, 5, c) + E(64, 44, 5, 5, c) + E(50, 80, 4, 4, c) + two(56, 9) + smile(65, 5, 5),
  Moon: (c, d, l) => E(48, 58, 32, 32, l) + E(66, 72, 5, 5, "#fff") + E(30, 74, 3.5, 3.5, "#fff") + P("M17,50 C22,16 62,2 88,34 L80,42 C76,34 74,36 77,52 Q48,38 17,50 Z") + E(86, 38, 7, 7, "#fff") + L("M31,60 q5,5 10,0 M54,60 q5,5 10,0") + smile(71, 6, 5),
  Ninja: (c, d) => P("M78,42 l17,-9 l-3,11 l6,6 l-19,2 Z", d) + E(50, 54, 33, 33) + P("M18,47 Q50,40 82,47 V60 Q50,68 18,60 Z", "#f0c7a1") + two(54, 13) + `<g stroke-width="4">${L("M29,44 l13,5 M71,44 l-13,5")}</g>`,
  Astronaut: (c, d, l) => R(8, 44, 11, 22, 4, d) + R(81, 44, 11, 22, 4, d) + E(50, 53, 37, 36, "#fff") + R(22, 34, 56, 38, 17) + two(52, 11) + smile(60, 6, 5) + `<path d="M29,46 q2,-7 9,-7" fill="none" stroke="#fff" stroke-width="4"/>`,
  Cloud: () => P("M47,68 l-9,14 h9 l-4,14 l18,-19 h-9 l6,-9 Z", "#ffd166") + P("M27,72 a17,17 0 0 1 -2,-34 a24,24 0 0 1 45,-9 a22,22 0 0 1 5,43 Z") + two(48, 10) + smile(57) + blush(57, 20),
  Toaster: (c, d) => P("M31,38 V20 a8,8 0 0 1 8,-8 h22 a8,8 0 0 1 8,8 V38 Z", "#f4c988") + R(84, 48, 9, 14, 3, d) + R(14, 34, 72, 50, 15) + L("M27,42 h46") + two(58) + smile(67) + R(24, 82, 10, 7, 2, d) + R(66, 82, 10, 7, 2, d)
};

export const AV_KEYS = Object.keys(AV);
/** the nearest emoji, for places that only take text (no use for it now; phone notifications will, see PROGRESS.md) */
const EMO: Record<string, string> = {
  Bunny: "🐰", Robot: "🤖", Cat: "🐱", Tiger: "🐯", Duck: "🦆", Ghost: "👻", Alien: "👽", Frog: "🐸", Bear: "🐻", Panda: "🐼", Fox: "🦊", Owl: "🦉", Octopus: "🐙", Penguin: "🐧", Monkey: "🐵",
  Elephant: "🐘", Lion: "🦁", Dino: "🦖", Unicorn: "🦄", Ilish: "🐟", Mango: "🥭", Teacup: "🍵", Rickshaw: "🛺", Cactus: "🌵", Pizza: "🍕", Moon: "🌙", Ninja: "🥷", Astronaut: "🚀", Cloud: "⛅", Toaster: "🍞",
};
/** "🐯 Rafi", or only the name for someone without an avatar */
export const avSay = (av: string, name: string) => { const e = EMO[String(av).split(":")[0]]; return e ? `${e} ${name}` : name; };
export const AV_N = COL.length;
/** a colour's swatch */
export const avInk = (i: number) => (COL[i] ?? COL[0])[0];
export type Av = { k: string; c: number };
export const avOf = (s: string): Av => { const [k, c] = String(s ?? "").split(":"); return { k: Object.hasOwn(AV, k) ? k : "Ghost", c: COL[Number(c)] ? Number(c) : 9 }; };
/** "Tiger:4", or "" for anything that isn't one of these */
export const cleanAv = (s: unknown) => { const [k, c, x] = String(s ?? "").split(":"); return x === undefined && Object.hasOwn(AV, k) && /^\d$/.test(c ?? "") && COL[Number(c)] ? `${k}:${c}` : ""; };
export const anyAv = (not = "") => { const keys = AV_KEYS.filter((k) => k !== not); return `${keys[Math.floor(Math.random() * keys.length)]}:${Math.floor(Math.random() * COL.length)}`; };
/** the drawing, a square; `size` only for turning it into a picture (the PDF) */
export function avSvg(s: string, size = 0): string {
  const { k, c: i } = avOf(s), [c, d, l, b] = COL[i];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${size ? ` width="${size}" height="${size}"` : ""} aria-hidden="true" focusable="false"><rect width="100" height="100" fill="${b}"/><g transform="translate(50 52) scale(.86) translate(-50 -50)" fill="${c}" stroke="${K}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${AV[k](c, d, l)}</g></svg>`;
}
