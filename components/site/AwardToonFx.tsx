"use client";
import { useEffect, useRef } from "react";

/**
 * Mini Shourobh's salute (staff cards) and wave (student cards) in the Achievement wall's ID photos (AwardToon.tsx), when the spotlight reaches
 * the card (`.here` on its cell). The owner (2026-12-22): stiff pieces turning about the shoulder and elbow looked "partitioned"; "make it smooth
 * like a real cartoon hand movement". So the arm is one bendy curve: each frame the wrist's place is worked out from the poses below (up from below
 * the photo, in front of his chest, eased), the elbow from the arm's two lengths (two-bone IK, bending outward), and the sleeve is drawn as one curve from
 * the shoulder through the elbow to the wrist. The hand follows the forearm with its own wrist bend, which lags a beat behind in a wave and
 * wobbles as a salute lands. The camera's flash and his blink are classes (`aw-snap`) at the right moment; app/site.css draws them.
 *
 * Only one card's arm moves at a time (the spotlight's), only for about 3 seconds, and only with the `awardfx` switch on, never on `html.lite`
 * or with reduced motion. It rides inside the spotlight (TicketRider), so a row without the spotlight has none of it. Coordinates are the rig's.
 */
type Ease = (k: number) => number;
type Pose = { t: number; x: number; y: number; /** the wrist's bend from the forearm's line, in degrees */ w: number; e?: Ease; ew?: Ease; /** a point the wrist's path curves toward */ c?: [number, number] };
type Arm = { s: [number, number]; l1: number; l2: number; /** which way the elbow bends: outward from his body */ side: 1 | -1; delay: number; snap: number; poses: Pose[];
  wave?: { from: number; to: number; n: number; x: number; w: number } };

const cubicIn: Ease = (k) => k * k * k;
const cubicOut: Ease = (k) => 1 - (1 - k) ** 3;
const inOut: Ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const backOut: Ease = (k) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2;

const ARMS: Record<"office" | "student", Arm> = {
  // The arm rises from below the photo, in front of his chest, so no part of it ever sticks out past his body (the owner, 2026-12-22: the elbow
  // swinging out beside him looked like "his bone are out that side"); the shoulder and elbow stay under the photo's bottom edge or on his blazer.
  // his right hand comes up to his temple, fingers to the brow, holds while the camera flashes, flicks off and drops out of the photo
  office: { s: [80, 236], l1: 60, l2: 82, side: -1, delay: 900, snap: 1000, poses: [
    { t: 0, x: 70, y: 300, w: 0 },
    { t: 560, x: 52, y: 108, w: 48, e: cubicOut, ew: backOut, c: [44, 190] },
    { t: 1480, x: 52, y: 108, w: 48 },
    { t: 1680, x: 60, y: 118, w: 62, e: inOut },
    { t: 2250, x: 70, y: 300, w: 0, e: cubicIn },
  ] },
  // his left hand comes up beside his head and waves three times, the wrist a beat behind the forearm, then the flash, and down
  student: { s: [160, 236], l1: 60, l2: 82, side: 1, delay: 1300, snap: 1900, poses: [
    { t: 0, x: 176, y: 300, w: 0 },
    { t: 560, x: 190, y: 106, w: 14, e: cubicOut, ew: backOut, c: [196, 190] },
    { t: 1950, x: 190, y: 106, w: 14 },
    { t: 2500, x: 176, y: 300, w: 0, e: cubicIn },
  ], wave: { from: 600, to: 1860, n: 3, x: 5, w: 24 } },
};

const END = (a: Arm) => a.poses[a.poses.length - 1].t;

/** where the wrist is and how it's bent, at `t` ms into the arm's move */
function poseAt(a: Arm, t: number) {
  const ps = a.poses;
  let x = ps[0].x, y = ps[0].y, w = ps[0].w;
  for (let i = 1; i < ps.length; i++) {
    const p0 = ps[i - 1], p1 = ps[i];
    if (t > p1.t) { x = p1.x; y = p1.y; w = p1.w; continue; }
    const f = Math.max(0, (t - p0.t) / (p1.t - p0.t)), k = (p1.e ?? inOut)(f), kw = (p1.ew ?? p1.e ?? inOut)(f);
    if (p1.c) { const m = 1 - k; x = m * m * p0.x + 2 * m * k * p1.c[0] + k * k * p1.x; y = m * m * p0.y + 2 * m * k * p1.c[1] + k * k * p1.y; }
    else { x = p0.x + (p1.x - p0.x) * k; y = p0.y + (p1.y - p0.y) * k; }
    w = p0.w + (p1.w - p0.w) * kw;
    break;
  }
  const v = a.wave;
  if (v && t > v.from && t < v.to) {
    const f = (t - v.from) / (v.to - v.from), env = Math.min(1, f * 5, (1 - f) * 5), ph = f * v.n * Math.PI * 2;
    x += v.x * Math.sin(ph) * env;
    w += v.w * Math.sin(ph - 0.9) * env; // the hand follows the forearm a beat late
  }
  return { x, y, w };
}

type Parts = { ink: SVGPathElement; sl: SVGPathElement; hand: SVGGElement };

/** the arm with its wrist at x, y: the elbow from the two lengths, the sleeve one curve through it, the hand turned along the forearm plus its bend */
function draw(a: Arm, el: Parts, x: number, y: number, w: number) {
  const [sx, sy] = a.s, reach = (a.l1 + a.l2) * 0.999;
  const base = Math.atan2(y - sy, x - sx);
  const d = Math.min(Math.max(Math.hypot(x - sx, y - sy), Math.abs(a.l1 - a.l2) + 1), reach);
  const bend = Math.acos(Math.min(1, Math.max(-1, (a.l1 * a.l1 + d * d - a.l2 * a.l2) / (2 * a.l1 * d))));
  const ex = sx + a.l1 * Math.cos(base + a.side * bend), ey = sy + a.l1 * Math.sin(base + a.side * bend);
  const wx = sx + d * Math.cos(base), wy = sy + d * Math.sin(base);
  // a curve that passes through the elbow halfway, so the arm bends like a hose instead of folding at a joint
  const cx = 2 * ex - (sx + wx) / 2, cy = 2 * ey - (sy + wy) / 2;
  const fore = Math.atan2(wy - ey, wx - ex);
  // the sleeve stops a little short of the wrist, under the cuff, whatever way the hand is turned
  const end = `${(wx - 7 * Math.cos(fore)).toFixed(1)},${(wy - 7 * Math.sin(fore)).toFixed(1)}`;
  const path = `M${sx},${sy} Q${cx.toFixed(1)},${cy.toFixed(1)} ${end}`;
  el.ink.setAttribute("d", path);
  el.sl.setAttribute("d", path);
  el.hand.setAttribute("transform", `translate(${wx.toFixed(1)} ${wy.toFixed(1)}) rotate(${(fore * 180 / Math.PI + w).toFixed(1)})`);
}

/** plays his salute or wave once on one photo, whichever it's drawn for; the answer stops it. The dashboard's "Welcome, boss!" uses it as well (HelloPop.tsx) */
export function playToon(toon: Element, delay?: number): (() => void) | null {
  const a = ARMS[toon.classList.contains("student") ? "student" : "office"], wait = delay ?? a.delay;
  const ink = toon.querySelector<SVGPathElement>(".aw-a-ink"), sl = toon.querySelector<SVGPathElement>(".aw-a-sl"), hand = toon.querySelector<SVGGElement>(".aw-a-hand");
  if (!ink || !sl || !hand) return null;
  const el = { ink, sl, hand }, end = END(a);
  let raf = 0, t0 = 0;
  const frame = (now: number) => {
    const t = now - t0, p = poseAt(a, t);
    draw(a, el, p.x, p.y, p.w);
    if (t < end) raf = requestAnimationFrame(frame);
    else toon.classList.remove("aw-moving");
  };
  const timers = [
    window.setTimeout(() => { draw(a, el, a.poses[0].x, a.poses[0].y, a.poses[0].w); toon.classList.add("aw-moving"); t0 = performance.now(); raf = requestAnimationFrame(frame); }, wait),
    window.setTimeout(() => toon.classList.add("aw-snap"), wait + a.snap),
  ];
  return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); toon.classList.remove("aw-moving", "aw-snap"); };
}

export default function AwardToonFx() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = ref.current?.closest(".tkt-row");
    if (!row || !row.querySelector(".aw-toon")) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const runs = new Map<Element, () => void>();
    const stop = (cell: Element) => { runs.get(cell)?.(); runs.delete(cell); };
    const play = (cell: Element) => {
      const toon = cell.querySelector(".aw-toon");
      if (!toon || calm.matches || document.documentElement.classList.contains("lite") || !cell.closest(".fx-awardfx")) return;
      const stop = playToon(toon);
      if (stop) runs.set(cell, stop);
    };
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        const cell = m.target as Element;
        if (!cell.classList.contains("tkt-cell")) continue;
        const on = cell.classList.contains("here");
        if (on && !runs.has(cell)) play(cell);
        else if (!on && runs.has(cell)) stop(cell);
      }
    });
    mo.observe(row, { subtree: true, attributes: true, attributeFilter: ["class"] });
    row.querySelectorAll(".tkt-cell.here").forEach(play);
    return () => { mo.disconnect(); for (const c of [...runs.keys()]) stop(c); };
  }, []);
  return <i ref={ref} className="aw-toonfx" hidden aria-hidden="true" />;
}
