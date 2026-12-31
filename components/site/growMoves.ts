/**
 * The sums behind some of G6's drawn cards, shared by what draws them finished (growthArt.tsx, on the server) and what moves them (growthEngine.ts): a running
 * body, and old pages that a computer can really compare. Nothing here touches the page.
 */
const rad = (d: number) => (d * Math.PI) / 180;
type P = readonly [number, number];
const from = ([x, y]: P, deg: number, len: number): P => [x + Math.sin(rad(deg)) * len, y + Math.cos(rad(deg)) * len]; // 0 hangs straight down, forward is positive
const n = (v: number) => v.toFixed(1);
/** one bendy limb through its joint, the way he's drawn everywhere */
const hose = (a: P, joint: P, b: P) => `M${n(a[0])} ${n(a[1])}Q${n(2 * joint[0] - (a[0] + b[0]) / 2)} ${n(2 * joint[1] - (a[1] + b[1]) / 2)} ${n(b[0])} ${n(b[1])}`;
/** both ends in line with the joint: a leg that's nearly straight stays a leg */
const limb = (a: P, joint: P, b: P) => hose(a, joint, b);

export type Runner = { legN: string; legF: string; shortN: string; shortF: string; shoeN: string; shoeF: string; armN: string; armF: string; sleeveN: string; sleeveF: string; handN: string; handF: string; /** how far his body is off its usual height */ up: number; lean: number };
/** Him at `f` (0 to 2π is two steps) of a run, or standing at the finish with both arms up (`won`, 0 to 1 between the two). Box: 100 by 120, the ground at 113. */
export function runnerAt(f: number, won = 0): Runner {
  const mix = (a: number, b: number) => a + (b - a) * won, up = mix(-3.4 * Math.abs(Math.sin(f)), 0), lean = mix(7, 0);
  const hip: P = [50, 72 + up], neck: P = [50 + Math.sin(rad(lean)) * 30, 72 + up - Math.cos(rad(lean)) * 30], sho: P = [neck[0] - 0.6, neck[1] + 5];
  const leg = (p: number, side: number) => {
    const a = mix(9 + 37 * Math.sin(p), side * 13), bend = mix(13 + 80 * Math.max(0, Math.cos(p)) ** 1.3, 5), knee = from(hip, a, 19.5), foot = from(knee, a - bend, 18.5), half = from(hip, a, 13);
    const s = rad(mix(a - bend, 0)), toe: P = [foot[0] + Math.cos(s) * 8.6, foot[1] - Math.sin(s) * 8.6], heel: P = [foot[0] - Math.cos(s) * 2.4, foot[1] + Math.sin(s) * 2.4];
    return { leg: limb(hip, knee, foot), short: `M${n(hip[0])} ${n(hip[1] - 2)}L${n(half[0])} ${n(half[1])}`, shoe: `M${n(heel[0])} ${n(heel[1] + 1.4)}L${n(toe[0])} ${n(toe[1] + 1.4)}` };
  };
  const arm = (p: number, side: number) => {
    const a = mix(-4 - 44 * Math.sin(p), side * 112), bend = mix(82, side * 40), el = from(sho, a, mix(13.5, 18)), hand = from(el, a + bend, mix(12.5, 17)), half = from(sho, a, mix(9, 11)); // up beside his head, wide enough to be seen
    return { arm: limb(sho, el, hand), sleeve: `M${n(sho[0])} ${n(sho[1])}L${n(half[0])} ${n(half[1])}`, hand: `M${n(hand[0])} ${n(hand[1])}h.1` };
  };
  const ln = leg(f, 1), lf = leg(f + Math.PI, -1), an = arm(f, 1), af = arm(f + Math.PI, -1); // an arm swings against the leg on its own side
  return { legN: ln.leg, legF: lf.leg, shortN: ln.short, shortF: lf.short, shoeN: ln.shoe, shoeF: lf.shoe, armN: an.arm, armF: af.arm, sleeveN: an.sleeve, sleeveF: af.sleeve, handN: an.hand, handF: af.hand, up, lean };
}

/* --- old pages: a sheet of 24 by 32 small places, some of them inked --- */
export const PAGE_W = 24, PAGE_H = 32, PAGES = 6;
export type Mark = [x: number, y: number, w: number, h: number, /** 1 ink, 2 red */ c: 1 | 2];
/** whole numbers only, so the server and every browser draw the same page */
const dice = (seed: number) => { let s = (seed * 2654435761) >>> 0 || 7; return (most: number) => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % most; }; };
export function pageOf(seed: number): Mark[] {
  const d = dice(seed + 11), out: Mark[] = [], two = d(5) < 2, big = d(3), pic = d(4), picY = 6 + d(14), picH = 6 + d(4), capX = d(2) ? 2 : 13, capY = 2 + d(3) * 7;
  if (big === 0) out.push([3 + d(5), 2, 10 + d(6), 2, 2]);
  const block = (x0: number, w: number) => {
    for (let y = big === 0 ? 6 : 2; y < PAGE_H - 2; y += 2) {
      if (d(9) === 0) continue; // a line left empty between two parts
      let x = x0;
      const end = x0 + w - (d(4) === 0 ? 3 + d(5) : 0);
      while (x < end) { const len = Math.min(end - x, 1 + d(4)); out.push([x, y, len, 1, d(23) === 0 ? 2 : 1]); x += len + 1; }
    }
  };
  if (two) { block(2, 9); block(13, 9); } else block(2, 20);
  const clear = (x: number, y: number, w: number, h: number) => { for (let i = out.length - 1; i >= 0; i--) { const m = out[i]; if (m[0] < x + w && m[0] + m[2] > x && m[1] < y + h && m[1] + m[3] > y) out.splice(i, 1); } };
  if (pic < 2) { const x = two && pic ? 13 : 2, w = two ? 9 : pic ? 20 : 11; clear(x - 1, picY - 1, w + 2, picH + 2); out.push([x, picY, w, 1, 1], [x, picY + picH - 1, w, 1, 1], [x, picY, 1, picH, 1], [x + w - 1, picY, 1, picH, 1], [x + 2 + d(3), picY + 2, 3, picH - 4, 2], [x + w - 5, picY + picH - 4, 3, 2, 1]); }
  if (capX < 13 || two) { clear(capX - 1, capY - 1, 6, 6); out.push([capX, capY, 4, 4, 2]); }
  return out;
}
/** the same page after a few hundred years: ink gone in places, and stains that weren't there */
export function agedPage(seed: number): { marks: Mark[]; stains: [x: number, y: number, r: number][] } {
  const d = dice(seed * 7 + 3), marks = pageOf(seed).filter(() => d(6) !== 0);
  return { marks, stains: [0, 1, 2].map(() => [3 + d(18), 4 + d(24), 2 + d(3)] as [number, number, number]) };
}
/** a page as numbers: 0 is bare paper, 1 is full ink */
function asInk(marks: Mark[], stains: [number, number, number][] = []): Float32Array {
  const a = new Float32Array(PAGE_W * PAGE_H);
  for (const [x, y, w, h, c] of marks) for (let j = y; j < Math.min(PAGE_H, y + h); j++) for (let i = x; i < Math.min(PAGE_W, x + w); i++) a[j * PAGE_W + i] = c === 1 ? 1 : 0.7;
  for (const [cx, cy, r] of stains) for (let j = 0; j < PAGE_H; j++) for (let i = 0; i < PAGE_W; i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) a[j * PAGE_W + i] = a[j * PAGE_W + i] * 0.55 + 0.25;
  return a;
}
/** Structural similarity (SSIM), as in Wang and others' paper of 2004: the mean over small windows of how alike two pictures' light, contrast and pattern are. 1 is the same picture. */
export function ssim(a: Float32Array, b: Float32Array): number {
  const c1 = 0.01 ** 2, c2 = 0.03 ** 2, size = 8;
  let sum = 0, count = 0;
  for (let y = 0; y + size <= PAGE_H; y += 2) for (let x = 0; x + size <= PAGE_W; x += 2) {
    let ma = 0, mb = 0, aa = 0, bb = 0, ab = 0;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const p = a[(y + j) * PAGE_W + x + i], q = b[(y + j) * PAGE_W + x + i]; ma += p; mb += q; aa += p * p; bb += q * q; ab += p * q; }
    const k = size * size;
    ma /= k; mb /= k;
    const va = aa / k - ma * ma, vb = bb / k - mb * mb, cov = ab / k - ma * mb;
    sum += ((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma * ma + mb * mb + c1) * (va + vb + c2));
    count++;
  }
  return sum / count;
}
/** One round: the six pages on the desk, which of them the piece is from, and how alike the computer finds each. */
export function roundOf(turn: number): { seeds: number[]; right: number; scores: number[] } {
  const seeds = Array.from({ length: PAGES }, (_, i) => turn * 31 + i * 5 + 1), right = dice(turn * 13 + 5)(PAGES), old = agedPage(seeds[right]), piece = asInk(old.marks, old.stains);
  return { seeds, right, scores: seeds.map((s) => ssim(piece, asInk(pageOf(s)))) };
}
/** a page's ink as one path per colour, in its own small places */
export const inkOf = (marks: Mark[], c: 1 | 2) => marks.filter((m) => m[4] === c).map(([x, y, w, h]) => `M${x} ${y + (h === 1 ? 0.14 : 0)}h${w}v${h === 1 ? 0.72 : h}h${-w}Z`).join("");
