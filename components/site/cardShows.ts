/**
 * The shows of the drawn cards, G2's projects (projectsEngine.ts), G1's (meEngine.ts), G4's (ideasEngine.ts), G5's (feedEngine.ts), G6's (growthEngine.ts), G7's (lifeEngine.ts) and the templates' (tplEngine.ts): each has its own short show, played as it comes on screen and
 * again later when it comes back, at most two cards at a time and never while the page scrolls. Using a card ends its show, and a moving row waits meanwhile
 * ("row-hold", SideRow). Only transform, opacity and classes change, and nothing runs for a card that's off the screen.
 */
export type Ctl = { /** plays the show; `ok` turns false when it should stop */ show?: (ok: () => boolean) => Promise<void>; /** puts it back to how it stands finished */ rest?: () => void; /** on or off the screen */ play?: (on: boolean) => void; off?: () => void };
export type Kit = { el: HTMLElement; /** movement is allowed */ lively: () => boolean; /** the visitor is using it */ used: (ms?: number) => void; on: (t: EventTarget, type: string, fn: (e: never) => void, o?: AddEventListenerOptions) => void };

const AGAIN_MS = 16000; // a card that comes back plays its show again, but not sooner than this
const AT_ONCE = 2;
export const HOLD_MS = 6000; // how long a moving row waits after someone used a card
const ARMED_MS = 7000; // after a tap on the scan or the leaf, a finger drags there instead of swiping the row

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const one = <T extends Element = HTMLElement>(el: Element, s: string) => el.querySelector<T>(s);
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** Runs `f` with 0 to 1 over `ms`, once a frame, until `ok` says no. */
export const over = (ms: number, ok: () => boolean, f: (p: number) => void) => new Promise<void>((done) => {
  const t0 = performance.now();
  const step = (t: number) => { if (!ok()) return done(); const p = clamp((t - t0) / ms, 0, 1); f(p); if (p < 1) requestAnimationFrame(step); else done(); };
  requestAnimationFrame(step);
});

/**
 * A place on something as a share of its width and height, for the beam and the lens. The mouse moves it by passing over; a click opens the project, like
 * anywhere else on a card. A finger's swipe still moves the row: a tap moves it there, and after a tap a finger can drag it for a while.
 */
export function pointAt(k: Kit, box: HTMLElement, move: (x: number, y: number) => void, leave: () => void) {
  let r = box.getBoundingClientRect(), at = 0, armed = 0, told = 0;
  const go = (e: PointerEvent) => {
    if (performance.now() - at > 200) { r = box.getBoundingClientRect(); at = performance.now(); }
    move(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
  };
  k.on(box, "pointermove", (e: PointerEvent) => { if (e.pointerType === "mouse" ? e.movementX || e.movementY : box.classList.contains("pj-armed")) { if (performance.now() - told > 500) { told = performance.now(); k.used(); } go(e); } }, { passive: true });
  k.on(box, "pointerleave", (e: PointerEvent) => { if (e.pointerType === "mouse") leave(); });
  k.on(box, "click", (e: PointerEvent) => {
    if (e.pointerType === "mouse") { one<HTMLAnchorElement>(k.el, ".card-link")?.click(); return; }
    k.used(ARMED_MS + 500);
    at = 0;
    go(e);
    box.classList.add("pj-armed");
    clearTimeout(armed);
    armed = window.setTimeout(() => box.classList.remove("pj-armed"), ARMED_MS);
  });
}

/**
 * Brings a row's drawn cards to life; `cards` has what each kind of card does, by the class that names it (`<prefix><key>`). On a shelf with a travelling lamp, or a row with the
 * comic strip's flying brain or the scrapbook's marker or the wall's spotlight or the trips' vehicle, a card plays when that reaches it (TicketRider gives its cell `here`), so what's lit is what's moving.
 */
export function startShows(row: HTMLElement, motion: boolean, cards: Record<string, (k: Kit) => Ctl>, prefix: string) {
  const root = document.documentElement, side = row.closest(".side"), stops: (() => void)[] = [];
  const lively = () => motion && !root.classList.contains("lite");
  const lamp = !!row.querySelector(".sty-lamp, .cm-rider, .sb-rider, .aw-rider, .tkt-rider"), lit = (el: HTMLElement) => !lamp || !!el.closest(".tkt-cell")?.classList.contains("here");
  /** the owner can keep one card still, or let it move only when someone presses something (lib/cardDress.ts) */
  const free = (el: HTMLElement) => lively() && !("still" in el.dataset), alone = (el: HTMLElement) => free(el) && !("quiet" in el.dataset);
  type Card = { el: HTMLElement; ctl: Ctl; on: boolean; busy: boolean; turn: number; last: number };
  const all: Card[] = [], queue: Card[] = [];
  let running = 0, timer = 0, ended = false;

  const pump = () => {
    clearTimeout(timer);
    if (ended || !lively()) { queue.length = 0; return; }
    if (queue.length && (root.classList.contains("scrolling") || document.hidden)) { timer = window.setTimeout(pump, 250); return; }
    while (running < AT_ONCE && queue.length) {
      const c = queue.shift()!;
      if (!c.on || c.busy || !c.ctl.show || performance.now() - c.last < AGAIN_MS) continue; // the last: someone used it while its show was waiting its turn
      const me = ++c.turn;
      c.busy = true; running++;
      c.ctl.show(() => c.turn === me && !ended).catch(() => {}).finally(() => { c.busy = false; c.last = performance.now(); running--; pump(); });
    }
  };

  for (const el of Array.from(row.querySelectorAll<HTMLElement>(".pj"))) {
    const make = cards[Object.keys(cards).find((k) => el.classList.contains(`${prefix}${k}`)) ?? ""];
    if (!make) continue;
    const c: Card = { el, ctl: {}, on: false, busy: false, turn: 0, last: -AGAIN_MS };
    c.ctl = make({
      el, lively: () => free(el),
      used: (ms = HOLD_MS) => { c.turn++; c.last = performance.now(); side?.dispatchEvent(new CustomEvent("row-hold", { detail: ms })); },
      on: (t, type, fn, o) => { t.addEventListener(type, fn as unknown as EventListener, o); stops.push(() => t.removeEventListener(type, fn as unknown as EventListener, o)); },
    });
    all.push(c);
  }

  const due = (c: Card) => { if (alone(c.el) && lit(c.el) && !c.busy && !queue.includes(c) && performance.now() - c.last > AGAIN_MS) queue.push(c); };
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      const c = all.find((x) => x.el === e.target);
      if (!c || c.on === e.isIntersecting) continue;
      c.on = e.isIntersecting;
      c.el.classList.toggle("pj-on", c.on && alone(c.el));
      c.ctl.play?.(c.on);
      if (!c.on) { c.turn++; c.ctl.rest?.(); } // it stands finished again by the time it's back
      else due(c);
    }
    timer = window.setTimeout(pump, 350);
  }, { threshold: 0.55 });
  all.forEach((c) => io.observe(c.el));
  const reached = lamp ? new MutationObserver((ms) => {
    for (const m of ms) { const c = all.find((x) => x.on && x.el.parentElement === m.target); if (c) due(c); }
    if (queue.length) { clearTimeout(timer); timer = window.setTimeout(pump, 250); }
  }) : null;
  all.forEach((c) => c.el.parentElement && reached?.observe(c.el.parentElement, { attributes: true, attributeFilter: ["class"] }));

  const calm = () => { queue.length = 0; all.forEach((c) => { c.turn++; c.ctl.rest?.(); c.el.classList.remove("pj-on"); c.ctl.play?.(false); }); };
  const seen = () => all.forEach((c) => c.ctl.play?.(c.on && !document.hidden));
  window.addEventListener("lc-lite", calm);
  document.addEventListener("visibilitychange", seen);
  return () => {
    ended = true;
    clearTimeout(timer);
    io.disconnect();
    reached?.disconnect();
    window.removeEventListener("lc-lite", calm);
    document.removeEventListener("visibilitychange", seen);
    stops.forEach((f) => f());
    all.forEach((c) => c.ctl.off?.());
  };
}

/** Plays one card's show where it stands, twice over: the live editor's Play. It draws straight onto the card, so the editor draws the card anew afterwards. */
export async function playHere(el: HTMLElement, cards: Record<string, (k: Kit) => Ctl>, prefix: string, ok: () => boolean) {
  const make = cards[Object.keys(cards).find((k) => el.classList.contains(`${prefix}${k}`)) ?? ""];
  if (!make) return;
  const ctl = make({ el, lively: ok, used: () => {}, on: () => {} });
  el.classList.add("pj-on");
  ctl.play?.(true);
  for (let i = 0; i < 2 && ok(); i++) await ctl.show?.(ok);
  ctl.off?.();
}
