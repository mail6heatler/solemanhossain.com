/**
 * The drawings of Mini Shourobh at the sign-in page (2026-12-29): his face in the tile (`faceArt`), the guard he turns into (`guardArt`, LoginGuard.tsx),
 * the interrogation room's things (GuardRoom.tsx) and his salute on the dashboard (`saluteArt`, HelloPop.tsx). Plain strings of SVG, so the server
 * can put his face in the page itself.
 *
 * Everything is in the rig's coordinates (his head is 76 to 164 across and 24 to 150 down, his shoes end at 378). **He's one figure standing on one spot**
 * (2026-12-30, the owner: "fixed and totally unmovable"): his body is the same drawing in every standing scene, and a wrong try only changes his arms and
 * his face. **Every arm starts at his shoulder** (the owner: "hand is detached with shoulder"): what keeps still is drawn with it, and what moves is one
 * layer, sleeve, cuff, hand and what it holds, that turns about the elbow or the shoulder, where a plain circle of cloth covers the joint.
 */
import { headParts } from "@/components/site/mascotPeek";
import { NECK, OFFICE } from "@/components/site/AwardToon";
import type { MascotSettings } from "@/lib/mascot";

export type P = [number, number];
const f = (n: number) => n.toFixed(1), rad = (d: number) => (d * Math.PI) / 180;
/** where a point ends up, turned by `d` degrees about 0,0 and moved to `o` */
export const turn = ([x, y]: P, d: number, [ox, oy]: P = [0, 0]): P => [ox + x * Math.cos(rad(d)) - y * Math.sin(rad(d)), oy + x * Math.sin(rad(d)) + y * Math.cos(rad(d))];
const at = ([x, y]: P, d = 0, g = "") => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(d)})">${g}</g>`;
/** one layer: a drawing as big as the whole figure, so layers lie exactly over each other */
export const W = 240, H = 250;
export const layer = (inner: string, box = `0 0 ${W} ${H}`) => `<svg class="mz-svg" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;

const NAVY = "#243556", NAVY2 = "#18233c", LINE = "rgba(60,22,8,.5)";

// ---------- hands (the owner's picks on the Guard hands picker, 2026-12-30: bare, one round shape and a thumb, and things you can name at a glance) ----------

/** the shirt's cuff at the wrist: 0,0 is the wrist, the hand goes on along +x */
const CUFF = `<rect class="zo" fill="#fbfbf8" x="-9" y="-13.5" width="11" height="27" rx="5"/>`;
/** a closed hand, lying over whatever it holds */
const FIST = `<path class="zo zsk" d="M-1,-11 C4,-17 21,-18.5 27.5,-12 C33.5,-5 33.5,7 27.5,13 C21,18.5 4,17 -1,11 Z"/><path d="M12,8.5 Q19,11.5 25,6.5" fill="none" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>`;
const thumb = (p: P, d: number) => at(p, d, `<rect class="zo zsk" x="-10" y="-5.6" width="21" height="11.2" rx="5.6"/>`);
/** an open hand at rest */
const MITT = `<path class="zo zsk" d="M-1,-10.5 C6,-15 22,-14.5 29,-9 C34.5,-4 34.5,6 29,10 C22,14.5 6,15 -1,10.5 Z"/>`;
/** a flat hand for the salute, along +x from the wrist at 0,0 */
const FLAT = `${at([8, 9], 24, `<rect class="zo zsk" stroke-width="2" x="-7" y="-4.8" width="19" height="9.6" rx="4.8"/>`)}<path class="zo zsk" d="M-2,-9 C7,-12 21,-11.5 28.5,-7 C33.5,-3.5 33.5,3.5 28.5,7 C21,11 7,11.5 -2,9 Z"/>`;
/** the torch along +x, held at 0,0 and shining from LENS: bright yellow, or it's lost on the navy suit */
export const LENS = 70;
const TORCH = `<rect class="zo" fill="#ffc62e" x="-46" y="-11" width="84" height="22" rx="7"/><path d="M-39,-5.5 H32" stroke="#fff" stroke-opacity=".6" stroke-width="3.4" stroke-linecap="round"/><rect x="-38" y="-9.8" width="7" height="19.6" fill="#2b323d"/><path class="zo" fill="#2b323d" d="M34,-12 L58,-23 V23 L34,12 Z"/><path class="zo" fill="#ffc62e" d="M57,-24.5 h7 a3,3 0 0 1 3,3 v43 a3,3 0 0 1 -3,3 h-7 Z"/><ellipse class="zo" cx="67.5" cy="0" rx="6" ry="19.5" fill="#fff8d6"/>`;
/** the pistol pointed at the reader, seen a little from its side: a big muzzle at 0,0 and the barrel falling away behind it to the grip */
const PISTOL = `<path class="zo" fill="#2d3440" d="M46,8 H68 L78,54 q1,6 -5,7 l-13,1 q-6,0 -7,-6 Z"/><path d="M22,16 q2,20 14,19 q12,-1 12,-16" fill="none" stroke="var(--mz-ink)" stroke-width="7.4"/><path d="M22,16 q2,20 14,19 q12,-1 12,-16" fill="none" stroke="#4a5464" stroke-width="3"/>
<path class="zo" fill="#4a5464" d="M14,8 L70,-2 V10 L14,22 Z"/><path class="zo" fill="#8d99a9" d="M15,-20 L74,-24 V0 L15,14 Z"/><path d="M60,-18 V-3 M66,-18.5 V-4.5" stroke="#5b6675" stroke-width="2.8" stroke-linecap="round"/><path class="zo" fill="#dfe6ee" d="M-14,-22 L46,-31 H74 V-24 L17,-20 Z"/><path class="zo" fill="#2d3440" d="M-4,-23 v-7 h8 v6 Z M62,-31 v-6 h9 v6 Z"/>
<path class="zo" fill="#4a5464" d="M-16,10 h33 v7 a5,5 0 0 1 -5,5 h-23 a5,5 0 0 1 -5,-5 Z"/><rect class="zo" fill="#b9c4d2" x="-18" y="-23" width="37" height="36" rx="7"/><circle class="zo" cx="0.5" cy="-4" r="12.5" fill="#e3e9f0"/><circle cx="0.5" cy="-4" r="8.8" fill="#05070a"/>`;

/** the salute's sleeve from the elbow to the wrist, with its white cuff and buttons */
function forearm(e: P, w: P, we = 14.5, ww = 11.5) {
  const a = (Math.atan2(w[1] - e[1], w[0] - e[0]) * 180) / Math.PI, len = Math.hypot(w[0] - e[0], w[1] - e[1]);
  return at(e, a, `<path class="zo" fill="#fbfbf8" d="M${f(len - 7)},${-ww + 1.5} h6 q3.5,${ww - 1.5} 0,${2 * ww - 3} h-6 Z"/>
<path class="zo" fill="${NAVY}" d="M-4,${-we} Q${f(len * 0.5)},${-we - 1} ${f(len - 5)},${-ww} Q${f(len - 2)},0 ${f(len - 5)},${ww} Q${f(len * 0.5)},${we + 1} -4,${we} A${we},${we} 0 0 1 -4,${-we} Z"/>
<path d="M4,${-we + 5} Q${f(len * 0.5)},${-we + 4} ${f(len - 12)},${-ww + 4}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"/><g fill="#0f1729">${[0, 1, 2].map((i) => `<circle cx="${f(len - 12 - i * 5.4)}" cy="${ww - 4.5}" r="1.7"/>`).join("")}</g>`);
}

// ---------- his face ----------
const lid = (x: number, y1: number, y2: number) => `<path fill="var(--mz-skin)" d="M${x - 11},100 C${x - 11.5},85 ${x + 11.5},85 ${x + 11},100 L${x + 9.6},${y2} L${x - 9.6},${y1} Z"/><path class="zln" stroke-width="2.4" d="M${x - 9.8},${y1} L${x + 9.8},${y2}"/>`;
const look = (o: { l: string; r: string; mouth: string; lids?: number }) => (s: string) => s
  .replace(`<path class="zbrow" d="M92,86 Q102,79 113,84"/><path class="zbrow" d="M127,84 Q138,79 148,86"/>`, `${o.lids ? lid(103, o.lids, o.lids + 4.5) + lid(137, o.lids + 4.5, o.lids) : ""}<path class="zbrow" d="${o.l}"/><path class="zbrow" d="${o.r}"/>`)
  .replace("M108,130 Q120,139 132,130", o.mouth);
/** from curious to nothing at all: one brow up, both up, then the brows come down, the eyes half close and the smile goes */
const FACE = {
  1: look({ l: "M92,80 Q102,71 113,77", r: "M127,87 Q138,83 148,89", mouth: "M110,132 Q121,132 131,127" }),
  2: look({ l: "M92,84 Q103,80 113,86", r: "M127,80 Q138,73 148,80", mouth: "M110,131 Q120,129 131,132" }),
  3: look({ l: "M90,82 Q102,83 113,90", r: "M127,90 Q138,83 150,82", mouth: "M109,133 Q120,128 131,133", lids: 94 }),
  4: look({ l: "M89,80 Q102,79 114,88", r: "M126,88 Q138,79 151,80", mouth: "M110,133 Q121,130 131,131" }),
  5: look({ l: "M90,83 Q102,83 113,90", r: "M127,90 Q138,83 150,83", mouth: "M109,133 Q120,128 131,133", lids: 95 }),
} as const;

const wire = (end: string) => `<path d="M73,110 q-5,5 0,9 q5,5 0,9 q-4,5 3,11 ${end}" fill="none" stroke="#dfe6ee" stroke-width="2" stroke-linecap="round"/>`;
const BADGE = `<path class="zo" stroke-width="1.4" fill="#ffd34d" d="M72,170 l2.8,5.8 6.2,.8 -4.6,4.3 1.2,6.3 -5.6,-3.1 -5.6,3.1 1.2,-6.3 -4.6,-4.3 6.2,-.8 Z"/>`;
/** how tall the whole of him is, and where the edge of the card cuts him when he stands behind it */
export const FIG_TALL = 400, CUT = 226;
/** from the blazer's ID-photo bust (OFFICE, which stops at 204) down to his shoes. His jacket is narrower than his shoulders, because his arms hang outside it: as
 *  wide as them, it stuck out beside the hanging arm like one body part too many (the owner, 2026-12-30) */
const STAND = `<ellipse cx="120" cy="379" rx="92" ry="9" fill="#000" opacity=".34"/>
<path class="zo" fill="#1c2742" d="M57,250 H119 L115,364 H66 Z"/><path class="zo" fill="#1c2742" d="M121,250 H183 L174,364 H125 Z"/><path d="M72,276 L77,352 M168,276 L163,352" stroke="#141d33" stroke-width="3" stroke-linecap="round"/>
<path class="zo" fill="#10151d" d="M63,355 h53 v13 q0,10 -11,10 H48 q-12,0 -12,-8 q0,-8 14,-12 Z"/><path class="zo" fill="#10151d" d="M177,355 h-53 v13 q0,10 11,10 H192 q12,0 12,-8 q0,-8 -14,-12 Z"/>`;
const JACKET = `<path fill="${NAVY}" d="M40,196 H200 C198,222 194,244 191,268 Q160,275 128,268 L120,256 L112,268 Q80,275 49,268 C46,244 42,222 40,196 Z"/><path d="M42,208 C44,230 47,250 49,268 Q80,275 112,268 L120,256 L128,268 Q160,275 191,268 C193,250 196,230 198,208" fill="none" stroke="var(--mz-ink)" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M120,200 V256" stroke="${NAVY2}" stroke-width="2.4"/><circle cx="126.5" cy="214" r="3" fill="#0f1729"/><circle cx="126.5" cy="236" r="3" fill="#0f1729"/><path d="M63,240 h26 M151,240 h26" stroke="${NAVY2}" stroke-width="3" stroke-linecap="round"/>`;

const sleeve = (d: string, w = 28) => `<path d="${d}" fill="none" stroke="var(--mz-ink)" stroke-width="${w + 4.8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shine = (d: string) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"/>`;
/** cloth over a joint, so no sleeve's round end shows: r 18 where an arm grows out of the shoulder, half a sleeve's width at an elbow */
const joint = (r: number, ...ps: P[]) => ps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${NAVY}"/>`).join("");

/** his arm hanging at his side, on the left of the picture: it goes on from the shoulder's own outline, so arm and shoulder are one piece */
const HANG = `<path fill="${NAVY}" d="M23,195 C19.6,212 18,232 20,250 H48 C48,232 50,214 54,194 Z"/><path d="M21.2,194 C18.8,214 18.4,234 20,250 M54,204 C50,218 48,234 48,250" fill="none" stroke="var(--mz-ink)" stroke-width="2.4" stroke-linecap="round"/>${shine("M27,200 Q25,220 26,238")}
${at([34, 253], 90, CUFF)}${at([34, 254], 90, MITT)}<path d="M38.5,262 C34.5,267 35,275 39.5,277.5" fill="none" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>`; // his thumb is a line on the hand: sticking out beside it, half behind the jacket, it read as a stray extra part (the owner, 2026-12-30)
/** 3: arms crossed, his right one underneath, the other over it with the hand on the sleeve */
const CROSSED = `${sleeve("M40,186 C22,206 30,224 58,221 C96,217 140,210 190,202")}${sleeve("M200,186 C218,206 212,226 184,223 C146,219 122,211 96,206")}${joint(18, [44, 184], [196, 184])}${shine("M197,192 Q208,206 200,214 M180,215 Q140,211 112,205")}${at([96, 206], 190, CUFF)}${at([94, 206], 190, FIST)}${thumb([76, 192], 14)}`;

/** An arm that moves: one layer that turns about `about`. `lens` is where its light starts and which way it goes, in degrees below the horizontal */
export type Arm = { svg: string; about: P; lens?: { o: P; aim: number } };
/** 2: the torch up at his shoulder, as a policeman holds it (the owner's pick). Above the card it points down at the form; beside it, across to it. His upper arm
 *  keeps still and the rest turns about the elbow, so the light, which hangs on the same turn, can't leave the lens */
function torchArm(side: boolean): { still: string; arm: Arm } {
  const dx = side ? 8 : 0, e: P = [220 + dx, 212], hold: P = [206 + dx, 138], aim = side ? 7 : 57;
  return {
    still: `${sleeve(`M190,184 Q${204 + dx},196 ${e}`)}${joint(18, [190, 184])}`,
    arm: { about: e, lens: { o: hold, aim }, svg: `${sleeve(`M${e} Q${226 + dx},188 ${213 + dx},164`)}${joint(14, e)}${shine(`M${229 + dx},204 Q${230 + dx},188 ${222 + dx},172`)}${at([211 + dx, 160], -100, CUFF)}${at(hold, aim, TORCH)}${at([210 + dx, 157], -97, FIST)}${thumb([203 + dx, 132], aim + 4)}` },
  };
}
/** 4: one try left, and the pistol is on whoever is reading (the owner's pick). The whole arm turns about the shoulder. It's a cartoon: no flash, nothing
 *  fired, and only ever after a wrong password */
const GUN: Arm = { about: [190, 184], svg: `${sleeve("M190,184 C214,198 222,226 198,228 C188,228 180,224 172,216")}${joint(18, [190, 184])}${shine("M205,196 Q214,210 206,219")}${at([170, 214], -148, CUFF)}<g transform="translate(92 184) scale(1.05)">${PISTOL}</g><g transform="translate(172 216) scale(-1 1) rotate(-6)">${FIST}</g>${thumb([150, 205], 14)}` };

/** 1: a hand hooked over the card's edge from behind, the edge at y = 0. No cuff: his arm is behind the card, and a cuff on this side of it would hang on nothing */
export const GRIP = `<path class="zo zsk" d="M-15,-13 C-19,-4 -18,9 -13,13 C-6,18 7,18 13,13 C18,9 19,-4 15,-13 C8,-17 -8,-17 -15,-13 Z"/><path d="M-4.5,6 v7.5 M5,6 v7.5" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/>`;

export type GuardLevel = 1 | 2 | 3 | 4 | 5;
/** the guard himself for each wrong try. `body` stays where it is and what it is, `arms` lie on it, `arm` is the one that moves, and his head can turn on its own */
export function guardArt(m: MascotSettings, level: GuardLevel, side: boolean) {
  const h = headParts(level === 4 ? { ...m, hat: "none", glasses: "shades" } : level > 2 ? { ...m, hat: "none" } : m, `lgg${level}${side ? "s" : ""}`);
  const box = `0 0 ${W} ${level === 5 ? H : FIG_TALL}`, torch = level === 2 ? torchArm(side) : null, arm: Arm | null = torch?.arm ?? (level === 4 ? GUN : null);
  return {
    body: layer(`${level === 5 ? "" : STAND}${OFFICE}${JACKET}${level === 3 || level === 5 ? BADGE : ""}`, box),
    // 5: his arms lie on the table, in front of it (deskArt)
    arms: level === 5 ? "" : layer(level === 3 ? CROSSED : `${HANG}${torch?.still ?? ""}${level === 1 ? `<g transform="matrix(-1 0 0 1 240 0)">${HANG}</g>` : ""}`, box),
    head: layer(`<defs>${h.defs}</defs>${FACE[level](h.shapes)}${level === 3 || level === 5 ? wire("L97,160") : ""}`, box),
    arm: arm && { ...arm, svg: layer(arm.svg, box) },
  };
}

// ---------- the salute ----------
export const SALUTE: { e: P; w: P } = { e: [22, 200], w: [53, 110] };
export function saluteArt(m: MascotSettings) {
  const h = headParts({ ...m, hat: "none" }, "lgghi"), box = "22 16 196 170";
  return { body: layer(OFFICE, box), head: layer(`<defs>${h.defs}</defs>${h.shapes}`, box), arm: layer(`${forearm(SALUTE.e, SALUTE.w, 15, 11.5)}${at(SALUTE.w, -36, FLAT)}`, box) };
}

// ---------- his face in the tile ----------
const TEE = `<path class="zo" style="fill:var(--mz-shirt)" d="M26,214 C28,186 42,172 62,166 C80,160 94,157 105,154 Q120,164 135,154 C146,157 160,160 178,166 C198,172 212,186 214,214 Z"/><path d="M104,155 Q120,169 136,155" fill="none" style="stroke:var(--mz-shirt-dk)" stroke-width="5" stroke-linecap="round"/>`;
/** a hand over an eye, seen from the back: the wrist at 0,0, the fingers up. `k` is 1 for the hand on the left of the picture, -1 for the other */
const COVER = (k: 1 | -1) => `<path d="M0,6 Q${-16 * k},36 ${-34 * k},84" fill="none" stroke="var(--mz-ink)" stroke-width="28" stroke-linecap="round"/><path d="M0,6 Q${-16 * k},36 ${-34 * k},84" fill="none" style="stroke:var(--mz-shirt)" stroke-width="23.4" stroke-linecap="round"/><ellipse class="zo" style="fill:var(--mz-shirt-dk)" cx="0" cy="1" rx="12.5" ry="5.5"/>
<g transform="scale(${k} 1)">${at([12, -14], -52, `<rect class="zo zsk" stroke-width="2" x="-8" y="-5" width="20" height="10" rx="5"/>`)}<path class="zo zsk" d="M-10,0 C-15.5,-8 -17,-28 -11.5,-36 C-6.5,-42.5 7.5,-42.5 12,-36 C17,-28 15.5,-8 10,0 Z"/><path d="M-4,-38 v8.5 M4.8,-38 v8.5" stroke="${LINE}" stroke-width="2" stroke-linecap="round"/></g>`;
/** the tile's picture. `.lgf-l` and `.lgf-r` are his hands, out of the picture until app/login.css brings them up */
export function faceArt(m: MascotSettings) {
  const h = headParts(m, "lgf");
  return `<svg class="mz-svg" viewBox="46 18 148 148" aria-hidden="true" focusable="false"><defs>${h.defs}</defs>${TEE}${NECK}<g class="lgf-head">${h.shapes}</g><g class="lgf-l">${at([98, 130], 5, COVER(1))}</g><g class="lgf-r">${at([142, 130], -5, COVER(-1))}</g></svg>`;
}

// ---------- the interrogation room ----------
/** what's on his table: his arms, and in front of them the case file, a recorder and his tea. Its back edge is at y = 200, where he's cut, and its front at TABLE */
export const TABLE = 234;
/** each arm is one sleeve from his shoulder to the wrist, lying on the table, one hand closed and the other over it */
export const deskArt = () => layer(`${sleeve("M46,184 C28,200 24,216 44,214 C62,212 78,210 90,208", 27)}${sleeve("M194,184 C212,200 216,216 196,214 C178,212 162,210 150,208", 27)}${joint(17.5, [48, 184], [192, 184])}${at([90, 207], -2, CUFF)}${at([150, 207], 182, CUFF)}${at([150, 207], 180, MITT)}${at([92, 207], -3, FIST)}${thumb([118, 195], 12)}
<path class="zo" stroke-width="2" fill="#c99a56" d="M74,216 H92 l4,-3.5 h14 l3,3.5 H170 L180,232 H64 Z"/><path fill="#fbf7ea" stroke="var(--mz-ink)" stroke-width="1.2" d="M80,218 H165 L171,229 H73 Z"/><path d="M103,221.5 H140 M101,225 H146" stroke="#8d8570" stroke-width="1.4"/><path d="M83,220 h13 l-1.5,7.5 h-14 Z" fill="#aab4c0" stroke="var(--mz-ink)" stroke-width="1"/><path d="M150,220.5 l13,1 .8,5.4 -13.4,-1 Z" fill="none" stroke="#c8362b" stroke-width="1.6"/>
<g transform="translate(6 211)"><rect class="zo" stroke-width="2" x="-14" y="0" width="42" height="20" rx="3" fill="#3b424c"/><circle cx="-4" cy="8" r="4.8" fill="#11151b" stroke="#aab4c0" stroke-width="1.4"/><circle cx="10" cy="8" r="4.8" fill="#11151b" stroke="#aab4c0" stroke-width="1.4"/><circle class="lgg-rec" cx="22" cy="5" r="2.1" fill="#ff4b3e"/><path d="M-10,16.4 H22" stroke="#7d8895" stroke-width="1.6"/></g>
<g transform="translate(222 202)"><path class="zo" stroke-width="2" fill="none" d="M12,7 q9,0 8,7 q-1,6 -9,6"/><path class="zo" stroke-width="2" fill="#e9e4d6" d="M-9,2 H13 L11.5,26 q-9.5,3.4 -19,0 Z"/><ellipse class="zo" stroke-width="1.6" cx="2" cy="2.4" rx="11" ry="3" fill="#3a2317"/></g>`);
/** a lamp on its cord: the cord is a line above it (GuardRoom.tsx), 0,0 is where it's tied to the shade */
export const LAMP = `<svg viewBox="-64 -6 128 62" aria-hidden="true" focusable="false"><ellipse cx="0" cy="41" rx="17" ry="13" fill="#fff4c4"/><path d="M-6,-4 h12 v9 h-12 Z" fill="#0f1317"/><path d="M-9,4 H9 C14,18 34,28 58,38 a2,2 0 0 1 -1,4 H-57 a2,2 0 0 1 -1,-4 C-34,28 -14,18 -9,4 Z" fill="#26313a"/><path d="M-6,8 C-12,20 -30,29 -50,37" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.4" stroke-linecap="round"/><path d="M-56,41 H56" stroke="#ffe9a3" stroke-width="2.6" stroke-linecap="round"/></svg>`;
export const CAMERA = `<svg viewBox="0 0 74 52" aria-hidden="true" focusable="false"><path d="M4,0 v20 h10 M9,20 v-20" stroke="#4a555f" stroke-width="5" fill="none"/><g transform="rotate(16 34 26)"><rect x="12" y="15" width="44" height="20" rx="4" fill="#59656f"/><rect x="12" y="15" width="44" height="6" rx="3" fill="#77848f"/><path d="M56,18 h9 v14 h-9 Z" fill="#2b343c"/><circle cx="63" cy="25" r="5" fill="#0b0f13" stroke="#8a96a1" stroke-width="1.6"/><circle class="lgr-led" cx="19" cy="29" r="2.6" fill="#ff4b3e"/></g></svg>`;
