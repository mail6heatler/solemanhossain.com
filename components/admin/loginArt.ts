/**
 * The drawings of Mini Shourobh at the sign-in page (2026-12-29): his face in the tile (`faceArt`), the guard he turns into (`guardArt`, LoginGuard.tsx),
 * the interrogation room's things (GuardRoom.tsx) and his salute on the dashboard (`saluteArt`, HelloPop.tsx). Plain strings of SVG, so the server
 * can put his face in the page itself.
 *
 * Everything is in the rig's coordinates (his head is 76 to 164 across and 24 to 150 down). **His arms are bones, not loose hands:** a forearm is drawn
 * from its elbow to its wrist in a layer of its own, and only ever turns about that elbow, which sits under the card's edge or in the sleeve; the hand
 * turns about the wrist, under the cuff. So the browser can move them by itself (`rotate` on a layer), and nothing comes apart at a joint.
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

const NAVY = "#243556", NAVY2 = "#18233c", LINE = "rgba(90,35,15,.4)";

// ---------- hands ----------

/** the torch in his fist, along +x with the lens at LENS; his wrist is at 0,WRIST. The palm is behind it, the fingers wrap round the front, the thumb closes over them */
export const LENS = 46, WRIST = 17;
const TORCH_FIST = `<path class="zo zsk" d="M-16,-4 C-16,-12 -10,-14 0,-14 C11,-14 17,-11 17,-3 C17,8 13,17 9,20 H-9 C-13,17 -16,8 -16,-4 Z"/>
<path class="zo" fill="#2d343f" d="M-31,-6 a3,3 0 0 1 3,-3 H30 L42,-13 V13 L30,9 H-28 a3,3 0 0 1 -3,-3 Z"/><path d="M-27,-5 H29" stroke="#fff" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/><path d="M30,-9 V9 M34,-10 V10" stroke="#11151b" stroke-width="1.6"/>
<path class="zo" fill="#59657a" d="M41,-14 h4 a1.5,1.5 0 0 1 1.5,1.5 v25 a1.5,1.5 0 0 1 -1.5,1.5 h-4 Z"/><ellipse cx="47" cy="0" rx="2.6" ry="11.6" fill="#fff6c9"/>
${[8.2, 0.7, -6.8, -14.3].map((x, i) => `<rect class="zo zsk" stroke-width="2" x="${x}" y="-13" width="7.9" height="${[19, 21.5, 22.5, 21][i]}" rx="3.95"/>`).join("")}
<path d="M-14,15 C-15,8 -12,6.5 -5,6.5 H1" fill="none" stroke="var(--mz-ink)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M-14,15 C-15,8 -12,6.5 -5,6.5 H1" fill="none" stroke="var(--mz-skin)" stroke-width="6.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-1.5,4.6 q3.6,-.4 3.8,2" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-linecap="round"/>`;

/** a flat hand for the salute, along +x from the wrist at 0,0 */
const FLAT = `<path class="zo zsk" d="M-2,-8.5 C7,-10.5 19,-10 27,-7 C32.5,-5 32.5,5 27,7 C19,10 7,10.5 -2,8.5 Z"/><path d="M14,-3 L29,-2.4 M14,2.8 L29,2.4" stroke="${LINE}" stroke-width="1.4" stroke-linecap="round"/><path class="zo zsk" stroke-width="2" d="M5,8.5 C9,14 16,15 21,11 C21,8 16,7.5 11,7"/>`;

/** a blazer's sleeve from the elbow to the wrist, with its white cuff and buttons */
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
/** his blazer goes on down past where the ID photo stops */
const CHEST = `<path fill="${NAVY}" d="M19.5,201 C19.5,218 25,236 28,262 H212 C215,236 220.5,218 220.5,201 Z"/><path d="M20.5,202 C20,218 25,236 28,262 M219.5,202 C220,218 215,236 212,262" fill="none" stroke="var(--mz-ink)" stroke-width="2.4"/><path d="M120,203 V262" stroke="${NAVY2}" stroke-width="2.4"/><circle cx="126" cy="214" r="3" fill="#0f1729"/>`;
/** arms crossed: his right arm underneath, his left over it with the hand resting on the other sleeve. Each is one bent sleeve, no joints */
const sleeve = (d: string, w = 26) => `<path d="${d}" fill="none" stroke="var(--mz-ink)" stroke-width="${w + 4.8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const CROSSED = `${sleeve("M40,184 C24,204 30,222 58,219 C96,215 140,208 192,200")}
<path d="M44,186 Q34,204 42,211" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>
${sleeve("M200,184 C216,204 212,224 184,221 C146,217 118,208 86,203")}
<path d="M196,186 Q206,204 198,212 M180,213 Q140,209 104,200" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>
${at([80, 201], 189, `<path class="zo" fill="#fbfbf8" d="M-6,-11 h7 q3.5,11 0,22 h-7 Z"/><path class="zo zsk" d="M1,-10 C9,-13 18,-12 20,-8 C22,-2 22,6 19,10 C14,13 8,12 1,10 Z"/>${[-11.6, -5, 1.6, 8].map((y, i) => `<rect class="zo zsk" stroke-width="2" x="14" y="${y}" width="${[17, 20, 19.5, 16][i]}" height="7" rx="3.5"/>`).join("")}<path class="zo zsk" stroke-width="2" d="M3,9 C6,16 13,18 18,15 C19.5,12.5 17,11 13,10.5"/>`)}`;

/** four fingers over an edge that lies at y = 0, the back of the hand behind it, and its sleeve going up out of the picture: 0,0 is the middle of the
 * hand. **A hand is never drawn on its own** (2026-12-29, the owner: his head, body and hands looked separated): the cuff and sleeve carry it back to
 * an arm, and where the arm itself shows, the hand sits at that arm's wrist. */
export const GRIP = `<g class="lgg-cuff"><rect class="zo" fill="#fbfbf8" x="-15.5" y="-19.5" width="31" height="9" rx="4"/></g>
<path class="zo zsk" d="M-17,3 C-18,-9 -11,-13.5 0,-13.5 C11,-13.5 18,-9 17,3 Z"/><path d="M-8,-9.5 v5 M0,-10.5 v5 M8,-9.5 v5" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>
<g class="zo zsk">${[-17, -8.5, 0, 8.5].map((x, i) => `<rect class="zo zsk" stroke-width="2" x="${x}" y="-3.5" width="8.5" height="${[14, 16.5, 16, 13][i]}" rx="4.25"/>`).join("")}</g>`;

/** how the pieces of a level lie: how far down his picture is cut (the card's edge), and each arm that moves */
export type Arm = { e: P; w: P; /** where the torch points, in degrees below the horizontal */ aim: number };
export const TORCH_ABOVE: Arm = { e: [24, 198], w: [46, 146], aim: 50 }; // above the card: it starts at his shoulder (TORCH_UPPER, in the body), his hand up beside his face, the light going down over the form
export const TORCH_BESIDE: Arm = { e: [198, 214], w: [226, 160], aim: 26 }; // beside it: his left, held out toward the card
export const torchArt = (a: Arm) => ({ sleeve: layer(forearm(a.e, a.w)), hand: layer(at(turn([0, -WRIST], a.aim, a.w), a.aim, TORCH_FIST)), lens: turn([LENS + 1, -WRIST], a.aim, a.w) });
/** his upper arm, from the shoulder down to the elbow of an arm held out beside the card */
const SEAM = (...xs: P[]) => xs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${NAVY}"/>`).join(""); // covers a sleeve's round end where it meets his shoulder
const UPPER = `<path d="M190,184 Q206,196 199,214" fill="none" stroke="var(--mz-ink)" stroke-width="32" stroke-linecap="round"/><path d="M190,184 Q206,196 199,214" fill="none" stroke="${NAVY}" stroke-width="27.2" stroke-linecap="round"/>${SEAM([188, 183])}`;
/** the torch arm's upper half above the card: from his shoulder down to the elbow the forearm turns about, so the whole arm is one line of sleeve */
const TORCH_UPPER = `${sleeve("M58,178 C40,182 28,188 25,197", 27)}${SEAM([58, 178])}`;
/** his arms on the table: from each shoulder down behind the desk's edge, where the forearms lying on it take over (deskArt) */
const DESK_UPPER = `${sleeve("M48,180 C36,190 31,200 30,212", 27)}${sleeve("M192,180 C204,190 209,200 210,212", 27)}${SEAM([48, 180], [192, 180])}`;
/** leaning in: his forearms come out from behind his chin and run on down past the card's edge, which cuts them off, so his hands rest on it out of
 * sight. Elbows out to the sides read as two loose wings beside his head, and separate hands laid on the edge, dropping in after him, read as odd
 * (the owner, 2026-12-29, both times): nothing of this arm is drawn on its own. Beside the card he's drawn whole and fades out below, with no card
 * edge to cut them, so there they're left out: lying over his own blazer they were two lines across his chest. */
const LEAN = `${forearm([100, 150], [40, 242], 16, 12)}${forearm([140, 150], [200, 242], 16, 12)}`; // the elbows are behind his head, which is drawn over them

export type GuardLevel = 1 | 2 | 3 | 4 | 5;
/** the guard himself for each wrong try: body and head as separate layers, so his head can turn on its own */
export function guardArt(m: MascotSettings, level: GuardLevel, side: boolean) {
  const h = headParts(level === 4 ? { ...m, hat: "none", glasses: "shades" } : level > 2 ? { ...m, hat: "none" } : m, `lgg${level}${side ? "s" : ""}`);
  const kit = level === 3 || level === 5 ? BADGE : ""; // leaning in, his badge and his earpiece wire would poke out from behind his beard
  return {
    body: layer(`${OFFICE}${CHEST}${kit}${level === 3 ? CROSSED : level === 4 ? (side ? "" : LEAN) : level === 5 ? DESK_UPPER : level === 2 ? (side ? UPPER : TORCH_UPPER) : ""}`),
    head: layer(`<defs>${h.defs}</defs>${FACE[level](h.shapes)}${level === 3 || level === 5 ? wire("L97,160") : ""}`),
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
<g transform="scale(${k} 1)"><path class="zo zsk" stroke-width="2" d="M11,-9 C17,-12 21,-17 19.5,-21.5 C16.5,-24 13,-21 10,-17"/>${[-13.6, -6.7, 0.2, 7.1].map((x, i) => `<rect class="zo zsk" stroke-width="2" x="${x}" y="${[-37, -41, -41.5, -38][i]}" width="6.9" height="26" rx="3.45"/>`).join("")}<path class="zo zsk" d="M-13.6,-22 C-15,-10 -13,-3 -9,0 H9 C13,-3 15,-10 14,-22 Z"/><path fill="var(--mz-skin)" d="M-12.2,-25 h25 v7 h-25 Z"/><path d="M-6.6,-23 v-5 M.3,-23 v-6 M7.2,-23 v-5" stroke="var(--mz-ink)" stroke-width="2" stroke-linecap="round"/></g>`;
/** the tile's picture. `.lgf-l` and `.lgf-r` are his hands, out of the picture until app/login.css brings them up */
export function faceArt(m: MascotSettings) {
  const h = headParts(m, "lgf");
  return `<svg class="mz-svg" viewBox="46 18 148 148" aria-hidden="true" focusable="false"><defs>${h.defs}</defs>${TEE}${NECK}<g class="lgf-head">${h.shapes}</g><g class="lgf-l">${at([98, 130], 5, COVER(1))}</g><g class="lgf-r">${at([142, 130], -5, COVER(-1))}</g></svg>`;
}

// ---------- the interrogation room ----------
/** what's on his table: his forearms, his hands folded, and in front of them the case file, a recorder and his tea. Its back edge is at y = 200, where he's cut, and its front at TABLE */
export const TABLE = 234;
export const deskArt = () => layer(`${forearm([30, 213], [92, 206], 14, 11)}${forearm([210, 213], [150, 206], 14, 11)}${at([150, 206], 176, FLAT)}${at([92, 206], 3, FLAT)}
<path class="zo" stroke-width="2" fill="#c99a56" d="M74,216 H92 l4,-3.5 h14 l3,3.5 H170 L180,232 H64 Z"/><path fill="#fbf7ea" stroke="var(--mz-ink)" stroke-width="1.2" d="M80,218 H165 L171,229 H73 Z"/><path d="M103,221.5 H140 M101,225 H146" stroke="#8d8570" stroke-width="1.4"/><path d="M83,220 h13 l-1.5,7.5 h-14 Z" fill="#aab4c0" stroke="var(--mz-ink)" stroke-width="1"/><path d="M150,220.5 l13,1 .8,5.4 -13.4,-1 Z" fill="none" stroke="#c8362b" stroke-width="1.6"/>
<g transform="translate(6 211)"><rect class="zo" stroke-width="2" x="-14" y="0" width="42" height="20" rx="3" fill="#3b424c"/><circle cx="-4" cy="8" r="4.8" fill="#11151b" stroke="#aab4c0" stroke-width="1.4"/><circle cx="10" cy="8" r="4.8" fill="#11151b" stroke="#aab4c0" stroke-width="1.4"/><circle class="lgg-rec" cx="22" cy="5" r="2.1" fill="#ff4b3e"/><path d="M-10,16.4 H22" stroke="#7d8895" stroke-width="1.6"/></g>
<g transform="translate(222 202)"><path class="zo" stroke-width="2" fill="none" d="M12,7 q9,0 8,7 q-1,6 -9,6"/><path class="zo" stroke-width="2" fill="#e9e4d6" d="M-9,2 H13 L11.5,26 q-9.5,3.4 -19,0 Z"/><ellipse class="zo" stroke-width="1.6" cx="2" cy="2.4" rx="11" ry="3" fill="#3a2317"/></g>`);
/** a lamp on its cord: the cord is a line above it (GuardRoom.tsx), 0,0 is where it's tied to the shade */
export const LAMP = `<svg viewBox="-64 -6 128 62" aria-hidden="true" focusable="false"><ellipse cx="0" cy="41" rx="17" ry="13" fill="#fff4c4"/><path d="M-6,-4 h12 v9 h-12 Z" fill="#0f1317"/><path d="M-9,4 H9 C14,18 34,28 58,38 a2,2 0 0 1 -1,4 H-57 a2,2 0 0 1 -1,-4 C-34,28 -14,18 -9,4 Z" fill="#26313a"/><path d="M-6,8 C-12,20 -30,29 -50,37" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2.4" stroke-linecap="round"/><path d="M-56,41 H56" stroke="#ffe9a3" stroke-width="2.6" stroke-linecap="round"/></svg>`;
export const CAMERA = `<svg viewBox="0 0 74 52" aria-hidden="true" focusable="false"><path d="M4,0 v20 h10 M9,20 v-20" stroke="#4a555f" stroke-width="5" fill="none"/><g transform="rotate(16 34 26)"><rect x="12" y="15" width="44" height="20" rx="4" fill="#59656f"/><rect x="12" y="15" width="44" height="6" rx="3" fill="#77848f"/><path d="M56,18 h9 v14 h-9 Z" fill="#2b343c"/><circle cx="63" cy="25" r="5" fill="#0b0f13" stroke="#8a96a1" stroke-width="1.6"/><circle class="lgr-led" cx="19" cy="29" r="2.6" fill="#ff4b3e"/></g></svg>`;
