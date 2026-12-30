"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./fx";

/** `every`: how many milliseconds the row takes to pass one card when it glides by itself (the section's Sliding speed) */
export type RowFx = { auto: boolean; count: boolean; marks?: boolean; every?: number };

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

const CARD_EVERY_MS = 8000; // how long the row takes to pass one card when it glides by itself, unless the section says (`every`)
const FIRST_LOOK_MS = 1200; // a row waits this long the first time it comes on screen
// No stop at the ends (the owner, 2026-12-05): it eases into an end and swings straight back out, TURN_MS each way.
const TURN_MS = 250;
const PICK_UP_MS = 100; // how quickly it's back to full speed when the mouse leaves or a finger lifts
const STOP_MS = 90; // how quickly the mouse or a finger stops it: at once to the eye, without the jolt of a dead stop
const PUSH_MS = 620; // an arrow's push onto the next card
const LOOK_MS = 120; // how often a moving row is looked at, for its counter and whether it should wait
const AFTER_SWIPE_MS = 150; // a finger's swipe: it picks up this long after the row stops gliding (at once where the browser says, `scrollend`)
const LIFT_MS = 50; // a finger that lifted: a quick flick's first scroll event may still be on its way
const LOOKING_MS = 4000; // after the dock sent it to a card: someone wants to look at that one
const PICTURES_AHEAD = 1; // how many screens' worth of cards past the edge already have their pictures

/** One stretch of a row's way, which the browser runs by itself: from `a` to `b` (px along the row) in `ms`, eased by `e` (steady without) */
type Leg = { a: number; b: number; ms: number; e?: [number, number, number, number] };

const curve = (p: number, q: number, s: number) => 3 * p * s * (1 - s) * (1 - s) + 3 * q * s * s * (1 - s) + s * s * s;
/** How far along a leg is after the share `u` of its time: the browser's own cubic-bezier, worked out here so the row's place never has to be read back */
const eased = (e: Leg["e"], u: number) => {
  if (!e) return u;
  let lo = 0, hi = 1, s = u;
  for (let i = 0; i < 26; i++) { if (curve(e[0], e[2], s) < u) lo = s; else hi = s; s = (lo + hi) / 2; }
  return curve(e[1], e[3], s);
};
/** A leg whose speed changes evenly from `v` to `w` (px a ms) on its way from `a` to `b`. A cubic-bezier draws that exactly. */
const change = (a: number, b: number, v: number, w: number): Leg => ({ a, b, ms: (2 * Math.abs(b - a)) / (v + w), e: [1 / 3, (2 * v) / (3 * (v + w)), 2 / 3, 1 - (2 * w) / (3 * (v + w))] });

/**
 * Rows add a little page height once they start (their counter and arrows), and late pictures add more, which would strand
 * a direct link (/#made) and the browser's Back or reload: the browser has already scrolled by then. So while the page is
 * still growing, the place is put right again, for a few seconds or until the visitor starts moving around.
 */
let placing = false;
function keepPlace() {
  if (placing) return;
  placing = true;
  window.addEventListener("pagehide", () => { try { sessionStorage.setItem(`lc_y:${location.pathname}`, String(Math.round(scrollY))); } catch {} });
  const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
  let saved = NaN;
  if (kind === "back_forward" || kind === "reload") { try { saved = Number(sessionStorage.getItem(`lc_y:${location.pathname}`) ?? NaN); } catch {} }
  const anchor = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (Number.isNaN(saved) && !anchor) return;
  let timer = 0;
  const put = () => {
    const y = !Number.isNaN(saved) ? saved : anchor ? anchor.getBoundingClientRect().top + scrollY : NaN;
    if (!Number.isNaN(y) && Math.abs(scrollY - y) > 2) window.scrollTo({ top: y, behavior: "instant" });
  };
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(put, 80); });
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"];
  const stop = () => {
    ro.disconnect();
    clearTimeout(timer);
    checks.forEach(clearTimeout);
    inputs.forEach((ev) => window.removeEventListener(ev, stop));
  };
  ro.observe(document.body);
  // the page can also settle without changing its total height
  const checks = [300, 800, 1500, 2500, 3500].map((ms) => window.setTimeout(put, ms));
  inputs.forEach((ev) => window.addEventListener(ev, stop, { once: true, passive: true }));
  setTimeout(stop, 4000);
}

/**
 * A row of cards that never wraps. If they all fit, nothing moves. If they don't, it glides by itself while it's on screen,
 * easing into each end and swinging straight back without a stop. Arrows send it either way at once, and it keeps going that
 * way. The mouse wheel only ever moves the page. The mouse moving onto it or a finger on it stops it on the spot, and it goes
 * again at once when they leave; it also waits while the page is scrolling, and it never runs with reduced motion or on a
 * slow device: there the arrows move one card at a time.
 * Without JavaScript it stays a plain row with its own scrollbar.
 *
 * **The browser runs the whole movement by itself (2026-12-26, the owner: "it seems like it has a little dragging").** The row used to be
 * moved by this script on every frame, so it only moved as often as the page's scripts got a turn: 33 times a second here, 23 on a
 * slower phone, while the screen drew 57. Now its way is worked out ahead as a few legs (gathering speed, steady, slowing at the end
 * and back) and handed over as one animation of `transform`, which carries on however busy the page is. Every change (an arrow, the
 * mouse, a finger) is a new way that starts at the place and speed the row has at that moment, so nothing jumps. The script only looks
 * in every LOOK_MS for the counter and the reasons to wait, and works out the place itself (`sync`), never reading it back.
 *
 * Two kinds of row (`byHand`). On computers the row's place is `transform` alone. Anything with a touch screen also has the browser's
 * own scrolling (`.side-run`), because only that follows a finger properly: the place is then the scrolling (`base`) plus `transform`,
 * and as a finger lands the whole place is handed to the scrolling. The loop sleeps whenever nothing moves.
 */
export default function SideRow({ className, fx, children, after }: { className: string; fx: RowFx; children: React.ReactNode; after?: React.ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const now = useRef<HTMLElement>(null);
  const total = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const on = useRef<HTMLButtonElement>(null);
  const press = useRef<(d: 1 | -1) => void>(() => {});
  const { auto, count, marks = false } = fx;
  const every = fx.every && fx.every > 0 ? fx.every : CARD_EVERY_MS;

  useEffect(() => {
    const o = outer.current, w = run.current, t = track.current;
    if (!o || !w || !t) return;
    const root = document.documentElement;
    const still = prefersReducedMotion();
    const touchy = window.matchMedia("(any-pointer: coarse)");
    let light = root.classList.contains("lite");
    let mode: "fit" | "slide" = "fit";
    let byHand = false;
    let over = 0, half = 1, lastW = 0, wide = 0;
    let pos = 0, vel = 0, speed = 0.04; // where the row is, and how fast (px a ms, below zero going back), as of the last `sync`
    let base = 0; // the part of `pos` that is the browser's scrolling (always 0 on computers)
    let dir: 1 | -1 = 1;
    let way: Leg[] = [], doing: "" | "glide" | "push" | "stop" = "", began = 0, took = 0, anims: Animation[] = [];
    let aim = 0, pushEnd = 0; // an arrow's card, and when its push is over
    let nap = 0;
    let onScreen = false, firstLook = true, hover = false, touching = false, swiped = false, focused = false, quick = false;
    let hold = 0, overlay = false, overlayAt = 0;
    let shown = -1, barAt = -1, arrowsAt = "";
    let cards: { el: HTMLElement; left: number; right: number; mid: number; on: boolean }[] = [];
    let closeBy = false, nextPicture = 0;
    let stops: number[] = [];
    let here: HTMLElement | null = null;

    // Back or a reload returns to the card the visitor left from
    const key = `lc_row:${location.pathname}:${Array.from(document.querySelectorAll(".side")).indexOf(o)}`;
    const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
    let restore = NaN;
    if (kind === "back_forward" || kind === "reload") { try { restore = Number(sessionStorage.getItem(key) ?? NaN); } catch {} }
    const remember = () => { try { sessionStorage.setItem(key, String(Math.round(pos))); } catch {} };

    // `marks`: each card gets "passed" once it has reached the middle of the screen, and the latest one "here"
    const mark = (shift: number, atEnd: boolean) => {
      let latest: HTMLElement | null = null;
      for (const c of cards) {
        const lit = atEnd || c.mid + shift - half < half * 0.15;
        if (lit !== c.on) { c.on = lit; c.el.classList.toggle("passed", lit); }
        if (lit) latest = c.el;
      }
      if (latest !== here) { here?.classList.remove("here"); latest?.classList.add("here"); here = latest; }
    };

    // The browser's lazy loading only looks up and down the page, so on its own a picture starts loading as its card
    // comes onto the screen. Once the row is close by, the next cards' pictures start early, a few at a time.
    const loadAhead = () => {
      while (closeBy && nextPicture < cards.length && cards[nextPicture].left - pos < half * 2 * (1 + PICTURES_AHEAD)) {
        cards[nextPicture++].el.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((i) => { i.loading = "eager"; });
      }
    };

    const show = () => {
      loadAhead();
      const p = over > 0 ? clamp(pos / over, 0, 1) : 0;
      if (marks) mark(-pos, light || p > 0.995);
      if (bar.current && !way.length && p !== barAt) { barAt = p; bar.current.style.transform = `scaleX(${p.toFixed(4)})`; }
      if (cards.length) {
        const i = Math.round(p * (cards.length - 1));
        if (i !== shown) {
          const first = shown < 0;
          shown = i;
          o.dispatchEvent(new CustomEvent("row-at", { detail: i })); // for the dock
          if (now.current) {
            now.current.textContent = String(i + 1);
            if (!light && !still && !first) now.current.animate?.([{ translate: "0 35%", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
          }
        }
      }
      // the arrow it's travelling towards is lit, and the one it can't go any further towards is dimmed
      const going = auto && !light && !still ? dir : 0, atStart = pos <= 1, atEnd = pos >= over - 1;
      const state = `${going}${atStart}${atEnd}`;
      if (state !== arrowsAt) {
        arrowsAt = state;
        back.current?.classList.toggle("on", going < 0);
        on.current?.classList.toggle("on", going > 0);
        back.current?.classList.toggle("off", atStart);
        on.current?.classList.toggle("off", atEnd);
      }
    };

    /** 0 if it's free to glide now, otherwise how long until that's worth checking again. Infinity: an event will wake it. */
    const waitFor = (time: number) => {
      if (!auto || light || still || !onScreen || document.hidden || hover || touching || focused) return Infinity;
      if (time < hold) return hold - time;
      // a computer's row waits while the page scrolls; a phone's keeps going (the owner, 2026-12-05: it stopped every time the page moved)
      if (byHand && root.classList.contains("scrolling")) return 200;
      if (time - overlayAt > 400) { overlayAt = time; overlay = !!document.querySelector(".lb, dialog[open]"); }
      return overlay ? 400 : 0;
    };

    /** Works out where the row is right now, and how fast */
    const sync = () => {
      const time = performance.now();
      if (way.length) {
        let into = time - began;
        const l = way.find((x) => { if (into < x.ms) return true; into -= x.ms; return false; });
        if (l) {
          const u = Math.max(0, into / l.ms), a = Math.max(0, u - 0.001), b = Math.min(1, u + 0.001);
          pos = l.a + (l.b - l.a) * eased(l.e, u);
          vel = ((l.b - l.a) * (eased(l.e, b) - eased(l.e, a))) / (b - a) / l.ms;
          if (doing === "glide" && time >= pushEnd) dir = l.b > l.a ? 1 : -1;
          return time;
        }
        pos = way[way.length - 1].b;
        way = [];
        anims = [];
        doing = "";
      }
      vel = 0;
      if (pos <= 0) dir = 1; else if (pos >= over) dir = -1;
      return time;
    };

    /** Hands the browser a way to run from now on. An empty one puts the row at `pos` and leaves it there. */
    const start = (legs: Leg[], time: number, as: typeof doing) => {
      const gliding = doing === "glide";
      way = legs;
      began = time;
      took = legs.reduce((n, l) => n + l.ms, 0);
      doing = legs.length ? as : "";
      const end = legs.length ? legs[legs.length - 1].b : pos;
      // At rest a touch screen's row is all scrolling, so a finger has the whole row to itself. While it glides the scrolling stands still, a
      // little away from both ends, or a finger landing there couldn't pull the row that way.
      const edge = Math.min(160, Math.floor(over / 2));
      const to = byHand ? 0 : doing === "glide" ? clamp(gliding ? base : Math.round(pos), edge, over - edge) : Math.round(end);
      const run = (el: HTMLElement, at: (x: number) => string) => {
        el.style.transform = at(end);
        if (!legs.length) return [];
        let ms = 0;
        const frames: Keyframe[] = legs.map((l) => { const k = { transform: at(l.a), offset: Math.min(1, ms / took), easing: l.e ? `cubic-bezier(${l.e.map((n) => n.toFixed(5)).join()})` : "linear" }; ms += l.ms; return k; });
        const a = el.animate([...frames, { transform: at(end), offset: 1 }], { duration: took, fill: "backwards" }); // a frame being drawn right now can be a moment older than `time`: without this it would show the row at its end
        a.startTime = time; // it began now, not when the browser gets round to it, so `sync` and the screen agree
        return [a];
      };
      const old = anims;
      anims = [...run(t, (x) => `translateX(${(to - x).toFixed(3)}px)`), ...(bar.current ? run(bar.current, (x) => `scaleX(${(over ? clamp(x / over, 0, 1) : 0).toFixed(5)})`) : [])];
      old.forEach((a) => a.cancel());
      barAt = -1;
      if (to !== base) { base = to; w.scrollLeft = to; }
    };

    /** From `a` to the end `b` starting at speed `v`: gathering speed at `up`, steady, and slowing to nothing exactly there */
    const trip = (a: number, b: number, v: number, up: number): Leg[] => {
      const d = Math.abs(b - a), s = b > a ? 1 : -1, down = speed / TURN_MS;
      if (d < 0.01) return [];
      const top = Math.min(speed, Math.sqrt((d + (v * v) / (2 * up)) / (1 / (2 * up) + 1 / (2 * down))));
      if (top <= v * 1.0001 && d <= (v * v) / (2 * down) + 0.01) return [change(a, b, v, 0)]; // too close to the end to do anything but slow down
      const from = a + (s * (top * top - v * v)) / (2 * up), to = b - (s * top * top) / (2 * down);
      const legs: Leg[] = [];
      if (Math.abs(from - a) > 0.01) legs.push(change(a, from, v, top)); else a = from;
      if (Math.abs(to - from) > 0.01) legs.push({ a: legs.length ? from : a, b: to, ms: Math.abs(to - from) / top });
      legs.push(change(to, b, top, 0));
      return legs;
    };
    /** Gliding by itself from `a`: to the end it's heading for and all the way back */
    const there = (a: number, v: number) => {
      const end = dir > 0 ? over : 0, up = speed / (quick ? PICK_UP_MS : TURN_MS);
      quick = false;
      return [...trip(a, end, v, up), ...trip(end, over - end, 0, speed / TURN_MS)];
    };
    const glide = (time: number) => start(there(pos, clamp(vel * dir, 0, speed)), time, "glide");

    /** Stops it within `ms`, on a whole pixel so text stays sharp */
    const stop = (time: number, ms: number) => {
      const s = vel < 0 ? -1 : 1, v = Math.abs(vel);
      pushEnd = 0;
      let to = Math.round(pos + s * Math.min((v * ms) / 2, 24));
      if ((to - pos) * s < 0.3) to += s;
      to = clamp(to, 0, over);
      if (v < 0.004 || Math.abs(to - pos) < 0.05) { pos = clamp(Math.round(pos), 0, over); start([], time, ""); return; }
      start([change(pos, to, v, 0)], time, "stop");
    };

    /** A quick push that settles on `to`, then (`on`) carries on gliding from there */
    const push = (to: number, on: boolean, time: number) => {
      const b = on ? clamp(to + dir * speed * PUSH_MS, 0, over) : to, d = Math.abs(b - pos);
      if (d < 0.5) { pushEnd = 0; if (on) glide(time); else { pos = to; start([], time, ""); } return; }
      const rolling = on && b > 0 && b < over;
      const first = clamp((Math.abs(vel) * PUSH_MS) / d, 4.7, 6.2), last = rolling ? (speed * PUSH_MS) / d : 0;
      aim = to;
      pushEnd = time + PUSH_MS;
      start([{ a: pos, b, ms: PUSH_MS, e: [0.16, 0.16 * first, 0.3, 1 - 0.7 * Math.min(1, last)] }, ...(on ? there(b, rolling ? speed : 0) : [])], time, on ? "glide" : "push");
    };

    /** Looks at how things are, sets off or stops accordingly, and sleeps until that's worth doing again */
    const steer = () => {
      clearTimeout(nap);
      if (mode !== "slide") return;
      const time = sync(), wait = waitFor(time), pushing = time < pushEnd;
      if (wait === 0) {
        // the next way there and back is handed over before this one ends, so it swings round without a stop
        if (!pushing && (doing !== "glide" || began + took - time < 1000)) glide(time);
      } else if (doing === "glide") {
        if (pushing && !touching) push(aim, false, time); // an arrow's push still reaches its card
        else stop(time, hover || touching || focused ? STOP_MS : TURN_MS);
      }
      show();
      if (way.length) nap = window.setTimeout(steer, clamp(began + took - time + 1, 16, LOOK_MS));
      else if (wait !== Infinity) nap = window.setTimeout(steer, Math.max(16, wait));
    };
    const waitAtLeast = (ms: number) => { hold = Math.max(hold, performance.now() + ms); };

    const measure = () => {
      const kids = (Array.from(t.children) as HTMLElement[]).filter((k) => !k.hasAttribute("data-rider")); // what rides along isn't a card
      const last = kids[kids.length - 1];
      if (!last) return;
      const hand = !still && !touchy.matches;
      sync();
      if (hand !== byHand) { byHand = hand; base = 0; w.scrollLeft = 0; }
      o.dataset.drive = byHand ? "hand" : "browser";
      const css = getComputedStyle(t);
      const padL = parseFloat(css.paddingLeft) || 0;
      const end = last.offsetLeft + last.offsetWidth + (parseFloat(css.paddingRight) || 0);
      wide = w.clientWidth;
      half = wide / 2;
      lastW = window.innerWidth;
      over = Math.max(0, Math.floor(end - wide));
      mode = over > 40 ? "slide" : "fit";
      o.dataset.mode = mode;
      // on a touch screen the scrolling reaches exactly the last card's end, wherever `transform` has the cards at that moment
      if (room.current) room.current.style.width = !byHand && mode === "slide" ? `${end}px` : "";
      cards = kids.map((el) => ({ el, left: el.offsetLeft, right: el.offsetLeft + el.offsetWidth, mid: el.offsetLeft + el.offsetWidth / 2, on: el.classList.contains("passed") }));
      stops = kids.map((el) => clamp(Math.round(el.offsetLeft - padL), 0, over));
      if (kids.length > 1) speed = clamp((kids[kids.length - 1].offsetLeft - kids[0].offsetLeft) / (kids.length - 1) / every, 0.01, 2.5);
      if (marks && mode === "fit") mark(0, true); // everything is in view, so the whole trail is lit
      if (total.current) total.current.textContent = `/ ${kids.length}`;
      shown = barAt = -1;
      arrowsAt = "";
      pushEnd = 0;
      if (!Number.isNaN(restore)) { pos = restore; restore = NaN; waitAtLeast(FIRST_LOOK_MS * 2); }
      pos = mode === "slide" ? clamp(Math.round(pos), 0, over) : 0;
      if (dir > 0 && pos >= over) dir = -1;
      start([], performance.now(), "");
      if (mode === "fit") t.style.transform = "";
      show();
      keepPlace();
      steer();
    };

    // an arrow: off that way at once, onto the next card, and carrying on that way
    press.current = (d) => {
      if (mode !== "slide") return;
      const time = sync();
      const from = time < pushEnd ? aim : pos;
      dir = d;
      hold = 0;
      const to = d > 0 ? stops.find((x) => x > from + 8) ?? over : [...stops].reverse().find((x) => x < from - 8) ?? 0;
      if (still) { pos = to; start([], time, ""); show(); return; }
      push(to, waitFor(time) === 0, time);
      steer();
    };

    // the dock asks for a card by number, and the row then waits there so it can be looked at
    const goTo = (e: Event) => {
      const to = stops[(e as CustomEvent<number>).detail];
      if (mode !== "slide" || to === undefined) return;
      waitAtLeast(LOOKING_MS);
      const time = sync();
      if (still) { pos = to; start([], time, ""); show(); return; }
      if (to !== pos) dir = to > pos ? 1 : -1;
      push(to, false, time);
      steer();
    };

    // The mouse stops the row on the spot, but only by really moving over it: a mouse left resting on a row the page brought under
    // it doesn't count. Leaving starts it again at once (the owner, 2026-12-05: no delay either way).
    const stopHere = () => { hover = true; steer(); };
    const mouseMoved = (e: PointerEvent) => {
      if (hover || e.pointerType !== "mouse" || (!e.movementX && !e.movementY)) return;
      stopHere();
    };
    const mouseLeft = (e: PointerEvent) => {
      if (!hover || e.pointerType !== "mouse") return;
      hover = false;
      quick = true;
      steer();
    };
    // A finger on the row stops it on the spot, like the mouse. Lifting it starts it again at once, unless it swiped the row: then it
    // goes again as soon as the swipe's glide ends (the owner, 2026-12-05: no stop and delay on phones).
    const fingerDown = () => { touching = true; swiped = false; const time = sync(); if (way.length || pos !== base) stop(time, STOP_MS); steer(); };
    const fingerUp = () => { touching = false; quick = true; waitAtLeast(swiped ? AFTER_SWIPE_MS : LIFT_MS); steer(); };
    // the browser's scrolling moved it, not this script: a finger, its momentum, a scrollbar or keyboard focus
    const scrolled = () => {
      if (byHand) return;
      const by = w.scrollLeft - base;
      if (Math.abs(by) <= 2) return;
      const time = sync();
      base += by;
      way.forEach((l) => { l.a += by; l.b += by; }); // what's left of a glide is on top of the scrolling, so it goes along
      pos = clamp(pos + by, 0, over);
      dir = by > 0 ? 1 : -1;
      swiped = true;
      quick = true;
      waitAtLeast(AFTER_SWIPE_MS); // a swipe's glide: it picks up once that has ended
      if (doing === "glide") stop(time, STOP_MS); // no finger: keyboard focus or a scrollbar took the row somewhere
      steer();
    };
    // where the browser says a scroll has ended, a swipe's glide is over: go again now
    const scrollDone = () => { if (byHand || !swiped || touching) return; swiped = false; hold = 0; steer(); };
    // The plain wheel is the page's. A wheel over the row means the mouse is on it, so the row stops there, in case the wheel is
    // scrolling a long card's text; if the page moves instead, that ends it (pageMoved) and the row carries on once the page rests.
    // A sideways trackpad swipe does move a computer's row, as the browser would for a row it scrolls itself.
    const wheel = (e: WheelEvent) => {
      if (!hover) stopHere();
      if (!byHand || mode !== "slide" || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const time = sync();
      dir = e.deltaX > 0 ? 1 : -1;
      pushEnd = 0;
      pos = clamp(Math.round(pos + e.deltaX), 0, over);
      start([], time, "");
      show();
    };
    // over a computer's row that slides, a sideways swipe is the row's: the browser mustn't take it as Back or Forward
    const keepSwipe = () => { if (byHand && mode === "slide") root.style.overscrollBehaviorX = "none"; };
    const freeSwipe = () => { root.style.overscrollBehaviorX = ""; };
    // keyboard focus waits on the row, and on a computer's row brings its card into view
    const focusIn = (e: FocusEvent) => {
      if (!(e.target as Element).matches?.(":focus-visible")) return;
      focused = true;
      const c = cards.find((x) => x.el.contains(e.target as Node));
      const time = sync();
      if (byHand && c && (c.left - pos < 0 || c.right - pos > half * 2)) push(stops[cards.indexOf(c)], false, time);
      steer();
    };
    const focusOut = () => { if (focused) { focused = false; quick = true; steer(); } };
    const toLite = () => { light = true; steer(); };
    // leaving: it stands still where it is, and coming back from the browser's memory of this page it stays there long enough to be seen
    const leaving = () => { const time = sync(); remember(); if (way.length) { pushEnd = 0; pos = Math.round(pos); start([], time, ""); } };
    const returned = (e: PageTransitionEvent) => { if (e.persisted) { waitAtLeast(FIRST_LOOK_MS * 2); steer(); } };
    // the page moving under a resting mouse ends its pause
    const pageMoved = () => { if (hover) { hover = false; quick = true; steer(); } };

    // a row is kept as a ready-made picture only while it's near the screen, so text isn't redrawn as it moves
    const near = new IntersectionObserver(([e]) => o.classList.toggle("live", e.isIntersecting), { rootMargin: "20% 0px" });
    if (!still) near.observe(o);
    const soon = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      soon.disconnect();
      closeBy = true;
      loadAhead();
    }, { rootMargin: "0px 0px 50% 0px" }); // starting a whole screen away, in both directions, made phones stutter while scrolling
    soon.observe(o);
    const inView = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) {
        waitAtLeast(firstLook ? FIRST_LOOK_MS : byHand ? 500 : 0);
        firstLook = false;
        if (w.clientWidth !== wide) { measure(); return; } // a section shrunk to fit the screen since it was measured ends somewhere else
      }
      steer();
    }, { rootMargin: "-12% 0px" });
    inView.observe(o); // not the track: it moves, and travels off the side of the screen

    measure();
    document.fonts?.ready.then(measure).catch(() => {});

    // someone is using a card (a project's game or switch, projectsEngine.ts): the row waits that long, on phones too, where only a finger down stops it
    const holdOn = (e: Event) => { waitAtLeast((e as CustomEvent<number>).detail); steer(); };
    o.addEventListener("row-go", goTo);
    o.addEventListener("row-hold", holdOn);
    w.addEventListener("pointermove", mouseMoved, { passive: true });
    w.addEventListener("pointerleave", mouseLeft, { passive: true });
    w.addEventListener("touchstart", fingerDown, { passive: true });
    w.addEventListener("touchend", fingerUp, { passive: true });
    w.addEventListener("touchcancel", fingerUp, { passive: true });
    w.addEventListener("scroll", scrolled, { passive: true });
    w.addEventListener("scrollend", scrollDone, { passive: true });
    // passive, so the page never waits for this script before it scrolls
    w.addEventListener("wheel", wheel, { passive: true });
    w.addEventListener("pointerenter", keepSwipe);
    w.addEventListener("pointerleave", freeSwipe);
    w.addEventListener("focusin", focusIn);
    w.addEventListener("focusout", focusOut);
    // a phone's address bar sliding away is not a real resize
    const resized = () => { if (window.innerWidth !== lastW) measure(); };
    window.addEventListener("resize", resized);
    window.addEventListener("scroll", pageMoved, { passive: true });
    window.addEventListener("lc-lite", toLite);
    window.addEventListener("pagehide", leaving);
    document.addEventListener("visibilitychange", steer);
    window.addEventListener("pageshow", returned);
    touchy.addEventListener("change", measure);
    return () => {
      clearTimeout(nap);
      anims.forEach((a) => a.cancel());
      near.disconnect();
      soon.disconnect();
      inView.disconnect();
      press.current = () => {};
      o.removeEventListener("row-go", goTo);
      o.removeEventListener("row-hold", holdOn);
      w.removeEventListener("pointermove", mouseMoved);
      w.removeEventListener("pointerleave", mouseLeft);
      w.removeEventListener("touchstart", fingerDown);
      w.removeEventListener("touchend", fingerUp);
      w.removeEventListener("touchcancel", fingerUp);
      w.removeEventListener("scroll", scrolled);
      w.removeEventListener("scrollend", scrollDone);
      w.removeEventListener("wheel", wheel);
      w.removeEventListener("pointerenter", keepSwipe);
      w.removeEventListener("pointerleave", freeSwipe);
      freeSwipe();
      w.removeEventListener("focusin", focusIn);
      w.removeEventListener("focusout", focusOut);
      window.removeEventListener("resize", resized);
      window.removeEventListener("scroll", pageMoved);
      window.removeEventListener("lc-lite", toLite);
      window.removeEventListener("pagehide", leaving);
      document.removeEventListener("visibilitychange", steer);
      window.removeEventListener("pageshow", returned);
      touchy.removeEventListener("change", measure);
      t.style.transform = "";
      o.classList.remove("live");
      delete o.dataset.mode;
      delete o.dataset.drive;
    };
  }, [auto, marks, every]);

  return (
    <div ref={outer} className="side">
      <div className="side-stage reveal r3">
        <div className="side-top">
          {count && <div className="side-count" aria-hidden><b ref={now} /><span ref={total} /></div>}
          <div className="side-arrows">
            <button ref={back} type="button" className="side-arrow" aria-label="Slide the cards back" onClick={() => press.current(-1)}><i className="ti ti-arrow-left" aria-hidden /></button>
            <button ref={on} type="button" className="side-arrow" aria-label="Slide the cards forward" onClick={() => press.current(1)}><i className="ti ti-arrow-right" aria-hidden /></button>
          </div>
        </div>
        <div ref={run} className="side-run">
          <div ref={track} className={`side-track ${className}`}>{children}</div>
          <i ref={room} className="side-room" aria-hidden />
        </div>
        <div className="side-bar" aria-hidden><i ref={bar} /></div>
        {after}
      </div>
    </div>
  );
}
