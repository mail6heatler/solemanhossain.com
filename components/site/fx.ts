"use client";
// Small browser-only helpers shared by the fun effects.

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The page's scroll position. Asking the browser (window.scrollY, positions) makes it finish its styles on the spot,
 * which used to happen several times per frame. So it's read once per scroll event and kept.
 * So: read with this, write in requestAnimationFrame, never write during a scroll event.
 */
let scrollNow = -1, listening = false;
export function pageY() {
  if (scrollNow < 0) scrollNow = window.scrollY;
  if (!listening) {
    listening = true;
    window.addEventListener("scroll", (e) => { if (e.target === document) scrollNow = window.scrollY; }, { passive: true, capture: true });
  }
  return scrollNow;
}

/**
 * Heavy things (the 3D hero, the theme's background, the mascot) wake one at a time once the page has loaded and
 * the browser is idle, about half a second apart, so they never all land on the same moment and freeze the page.
 * A lower `order` goes first. Returns a cancel.
 */
type Waking = { fn: () => void; order: number; dead: boolean };
const waking: Waking[] = [];
let wakingNow = false;
// how far the waking has got, for the launch screen's progress: jobs added, jobs done, and when the last one woke
const woke = { n: 0, d: 0, last: 0 };
export const wakeState = () => ({ n: woke.n, d: woke.d, last: woke.last, idle: !wakingNow && waking.every((j) => j.dead) });
const idle = (f: () => void) => {
  const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: object) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 1500 }); else window.setTimeout(f, 200);
};
const wakeNext = () => {
  waking.sort((a, b) => a.order - b.order);
  const j = waking.shift();
  if (!j) { wakingNow = false; return; }
  woke.d++; woke.last = performance.now();
  if (j.dead) { wakeNext(); return; }
  try { j.fn(); } catch {}
  window.setTimeout(() => idle(wakeNext), 450);
};
const beginWaking = () => { if (wakingNow) return; wakingNow = true; idle(wakeNext); };
export function whenSettled(fn: () => void, order = 5) {
  const job: Waking = { fn, order, dead: false };
  waking.push(job);
  woke.n++;
  if (document.readyState === "complete") beginWaking();
  else window.addEventListener("load", beginWaking, { once: true });
  return () => { job.dead = true; };
}

/** An element's top in the page, ignoring transforms. Read it when the layout changes and keep it. */
export function docTop(el: HTMLElement) {
  let top = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) top += e.offsetTop;
  return top;
}

/** Turns any CSS colour into #rrggbb, for canvas and WebGL drawing. */
export function toHex(css: string, fallback: string) {
  const c = document.createElement("canvas").getContext("2d");
  if (!c || !css) return fallback;
  c.fillStyle = fallback;
  c.fillStyle = css;
  const v = String(c.fillStyle);
  return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
}

/** The current accent colour (follows the mood + theme). */
export function accent() {
  const el = document.querySelector(".site");
  const v = el ? getComputedStyle(el).getPropertyValue("--mint").trim() : "";
  return v || "#7ee8a2";
}

/** Confetti from an element (or the middle of the screen). canvas-confetti is loaded only when first needed. */
export async function confettiFrom(el?: Element | null, opts: { count?: number; spread?: number } = {}) {
  if (prefersReducedMotion()) return;
  const { default: confetti } = await import("canvas-confetti");
  let origin = { x: 0.5, y: 0.5 };
  if (el) {
    const r = el.getBoundingClientRect();
    origin = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight };
  }
  confetti({ particleCount: opts.count ?? 80, spread: opts.spread ?? 70, startVelocity: 36, origin, colors: [accent(), "#ffffff", "#b49be6", "#6fc3d4", "#f2c14e"], disableForReducedMotion: true });
}

/** Side cannons for party mode. */
export async function confettiCannons(ms = 2500) {
  if (prefersReducedMotion()) return;
  const { default: confetti } = await import("canvas-confetti");
  const end = Date.now() + ms;
  (function frame() {
    confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
    confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

/** Emojis that burst out from a point. */
export function burst(x: number, y: number, emojis: string[], n = 8, spread = 100) {
  if (prefersReducedMotion() || emojis.length === 0) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "fx-particle";
    s.textContent = emojis[i % emojis.length];
    document.body.appendChild(s);
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const d = spread * (0.5 + Math.random() * 0.6);
    const anim = s.animate(
      [
        { transform: `translate(${x - 10}px, ${y - 12}px) scale(.6)`, opacity: 1 },
        { transform: `translate(${x - 10 + Math.cos(a) * d}px, ${y - 42 + Math.sin(a) * d}px) scale(1.1) rotate(${(Math.random() - 0.5) * 120}deg)`, opacity: 0 },
      ],
      { duration: 800 + Math.random() * 400, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
    anim.onfinish = () => s.remove();
  }
}

/** Emojis raining from the top (party mode). */
export function rain(emojis: string[], n = 36) {
  if (prefersReducedMotion()) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "fx-particle";
    s.textContent = emojis[i % emojis.length];
    s.style.fontSize = 18 + Math.random() * 16 + "px";
    document.body.appendChild(s);
    const x = Math.random() * innerWidth;
    s.animate(
      [
        { transform: `translate(${x}px, -40px) rotate(0deg)` },
        { transform: `translate(${x + (Math.random() - 0.5) * 120}px, ${innerHeight + 40}px) rotate(${(Math.random() - 0.5) * 540}deg)` },
      ],
      { duration: 2400 + Math.random() * 2200, delay: Math.random() * 1500, easing: "linear", fill: "backwards" }
    ).onfinish = () => s.remove();
  }
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
/** A short message at the bottom of the screen. */
export function toast(msg: string, ms = 3000) {
  let t = document.getElementById("site-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "site-toast";
    t.className = "site-toast";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    (document.querySelector(".site") ?? document.body).appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("on");
  window.dispatchEvent(new Event("lc-toast")); // the scroll hint has the same spot and steps aside
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t!.classList.remove("on"), ms);
}

/**
 * Runs `fn` once the launch screen is gone and the Terms box too, or right away without them. It watches the launch screen itself rather than waiting to be told:
 * where its scripts are too slow to take over, it lifts itself without `lc-launch-done`, and whatever waited for that never came
 * (the hanging banner on a slow computer, 2026-12-26). Returns a cancel.
 */
export const onceLaunched = (fn: () => void) => onceWithout(["launching", "terms-wait"], fn);
/** Runs `fn` once this visitor has agreed in the Terms box (lib/terms.ts), or right away when there's nothing to agree to. Whatever counts, records or shows
    a visitor to others starts in here, so nothing is kept about someone who hasn't agreed. Returns a cancel. */
export const onceAgreed = (fn: () => void) => onceWithout(["terms-no"], fn);
/** runs `fn` once <html> has none of these classes */
export function onceWithout(names: string[], fn: () => void) {
  const h = document.documentElement, clear = () => !names.some((n) => h.classList.contains(n));
  if (clear()) { fn(); return () => {}; }
  const seen = new MutationObserver(() => { if (clear()) { seen.disconnect(); fn(); } });
  seen.observe(h, { attributes: true, attributeFilter: ["class"] });
  return () => seen.disconnect();
}

// Whether the hanging banner is down or about to be, so the news pop-up doesn't open on top of it
let bannerOut = false;
export function setBannerOut(on: boolean) {
  const up = bannerOut && !on;
  bannerOut = on;
  if (up) window.dispatchEvent(new Event("lc-banner-up"));
}
/** Runs `fn` right away, or a moment after the banner has rolled up. Returns a cancel. */
export function onceBannerUp(fn: () => void) {
  if (!bannerOut) { fn(); return () => {}; }
  let timer = 0;
  const up = () => { timer = window.setTimeout(fn, 700); };
  window.addEventListener("lc-banner-up", up, { once: true });
  return () => { clearTimeout(timer); window.removeEventListener("lc-banner-up", up); };
}
