import { HOLD_MS, wait, type Ctl, type Kit } from "./cardShows";
import { srcSetFor } from "@/lib/sized";
import { claim, release } from "./onePlays";

/**
 * What the cards that go through an entry's pictures have in common: Life's (lifeEngine.ts) and the templates of every section (tplEngine.ts). The pictures
 * one at a time, their count and lines, and the card turning over to its story. The next picture is fetched ahead, one at a time, so sixty pictures aren't
 * downloaded for a visitor who looks at three.
 */
const SIZES = "(max-width: 760px) 78vw, 330px"; // as LifeCard's LIFE_SIZES, so what was fetched ahead is what the card then shows
const READ_MS = 30000; // a row waits this long for someone reading a card's back

export const lf = <T extends Element = HTMLElement>(el: Element, key: string) => el.querySelector<T>(`[data-lf="${key}"]`);
export const all = <T extends Element = HTMLElement>(el: Element, key: string) => Array.from(el.querySelectorAll<T>(`[data-lf="${key}"]`));
export const read = <T,>(text: string | undefined, none: T): T => { try { return (JSON.parse(text ?? "") as T) ?? none; } catch { return none; } };
export const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window: kept for this page only */ } } };

const held = new WeakMap<Element, Animation>();
/** How fast this card moves (1 is the design's own): the owner's Speed, on a template (lib/cardDress.ts). */
export const paceOf = (el: Element) => Number(el.closest<HTMLElement>(".pj")?.dataset.pace) || 1;
/** One move at a time on a thing: a new one takes over from the last. It stays where it ends (`stay`) until the next, or goes back to how it stands. */
export function move(el: Element | null, frames: Keyframe[], ms: number, o: { easing?: string; delay?: number; stay?: boolean; times?: number } = {}): Promise<void> {
  if (!el) return Promise.resolve();
  const pace = paceOf(el);
  const a = el.animate(frames, { duration: ms / pace, easing: o.easing ?? "ease-out", delay: (o.delay ?? 0) / pace, iterations: o.times ?? 1, fill: "both" });
  held.get(el)?.cancel();
  held.set(el, a);
  return a.finished.then(() => { if (!o.stay && held.get(el) === a) { a.cancel(); held.delete(el); } }, () => {});
}

export type Album = {
  n: number; at: () => number; /** the card shows its back */ turned: () => boolean;
  /** Puts picture `i` up: `out` takes the old one away while the new one is fetched, `come` brings it on. False if something newer took over. */
  to: (i: number, out: () => Promise<unknown>, come: () => Promise<unknown>) => Promise<boolean>;
  next: () => number; frame: HTMLElement | null; ahead: () => void;
  /** the picture that's up is a still from a video */ clip: () => boolean; /** plays it there, with its sound, or stops it */ toggle: () => void;
};

/** The pictures, their count and lines, and the card turning over: what every card that goes through its pictures shares. */
export function album(k: Kit): Album {
  const frame = lf(k.el, "frame"), img = lf<HTMLImageElement>(k.el, "pic"), no = lf(k.el, "no"), zoom = lf(k.el, "zoom"), line = lf(k.el, "line");
  const pics = read<[string, number][]>(frame?.dataset.pics, []), caps = read<string[]>(line?.dataset.caps, []);
  const got = new Map<number, Promise<HTMLImageElement>>();
  let at = 0, turn = 0;

  const shape = (im: HTMLImageElement) => { if (im.naturalWidth && im.naturalHeight) frame?.style.setProperty("--ar", (im.naturalWidth / im.naturalHeight).toFixed(4)); };
  if (img) { if (img.complete) shape(img); else k.on(img, "load", () => { if (!at) shape(img); }); }

  const fetchOne = (i: number) => {
    let p = got.get(i);
    if (!p) {
      const im = new Image(), set = srcSetFor(pics[i][0]);
      im.sizes = SIZES;
      if (set) im.srcset = set;
      im.src = pics[i][0];
      p = im.decode().catch(() => {}).then(() => im);
      got.set(i, p);
    }
    return p;
  };
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const ahead = () => { if (pics.length > 1 && !saver) void fetchOne((at + 1) % pics.length); };

  // a video in the album: its still stands there like any picture, and plays in its place when someone presses it, with its sound. Nothing is fetched before that
  const clips = read<Record<string, string>>(frame?.dataset.clips, {}), play = lf<HTMLButtonElement>(k.el, "play");
  let film: HTMLVideoElement | null = null, watch: IntersectionObserver | null = null;
  const stop = () => {
    if (!film) return;
    const v = film;
    film = null;
    release(stop);
    watch?.disconnect();
    v.pause(); v.removeAttribute("src"); v.load(); v.remove();
    k.el.classList.remove("lf-plays", "lf-rolls");
    play?.setAttribute("aria-label", play.dataset.say ?? "Play the video");
    k.el.dispatchEvent(new Event("lf-clip"));
    k.used(1200);
  };
  const toggle = () => {
    if (film) return stop();
    if (!frame || !clips[at]) return;
    const v = film = document.createElement("video");
    v.className = "lf-clip"; v.playsInline = true; v.preload = "auto"; v.src = clips[at];
    frame.insertBefore(v, play);
    claim(stop);
    k.el.classList.add("lf-plays");
    if (play) { play.dataset.say ??= play.getAttribute("aria-label") ?? ""; play.setAttribute("aria-label", "Stop the video"); }
    k.used(20000);
    v.addEventListener("loadedmetadata", () => { if (film === v && Number.isFinite(v.duration)) k.used(Math.min(120, v.duration + 2) * 1000); });
    v.addEventListener("playing", () => { if (film === v) k.el.classList.add("lf-rolls"); });
    v.addEventListener("ended", stop);
    v.addEventListener("error", stop);
    v.play().catch(stop);
    watch = new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); }, { threshold: 0.15 }); // nothing plays for an empty room
    watch.observe(frame);
    k.el.dispatchEvent(new Event("lf-clip"));
  };
  if (play) k.on(play, "click", () => { k.used(); toggle(); });

  const over = async (yes: boolean, from: HTMLElement) => {
    stop();
    const keys = from.matches(":focus-visible"), box = k.el.querySelector(".scrolly");
    const swap = () => { k.el.classList.toggle("lf-over", yes); if (box) box.scrollTop = 0; };
    k.used(yes ? READ_MS : HOLD_MS);
    if (k.lively()) {
      const d = yes ? 90 : -90;
      await move(k.el, [{ transform: "perspective(1200px) rotateY(0deg)" }, { transform: `perspective(1200px) rotateY(${d}deg)` }], 190, { easing: "ease-in", stay: true });
      swap(); // edge-on, so nobody sees the change
      void move(k.el, [{ transform: `perspective(1200px) rotateY(${-d}deg)` }, { transform: "perspective(1200px) rotateY(0deg)" }], 300, { easing: "cubic-bezier(.2,.9,.3,1)" });
    } else swap();
    if (keys) lf(k.el, yes ? "back" : "turn")?.focus({ preventScroll: true });
  };
  for (const [key, yes] of [["turn", true], ["back", false]] as const) { const b = lf(k.el, key); if (b) k.on(b, "click", () => void over(yes, b)); }

  return {
    n: pics.length, frame, ahead, toggle,
    clip: () => !!clips[at],
    at: () => at,
    turned: () => k.el.classList.contains("lf-over"),
    next: () => (pics.length ? (at + 1) % pics.length : 0),
    async to(i, out, come) {
      const me = ++turn;
      stop();
      if (!pics.length || !img) { if (k.lively()) { await out(); if (me === turn) await come(); } return me === turn; } // no pictures yet: the thing still moves
      at = i;
      if (no) no.textContent = `${i + 1}/${pics.length}`;
      if (zoom) zoom.dataset.at = String(pics[i][1]);
      const [im] = await Promise.all([Promise.race([fetchOne(i), wait(6000)]), k.lively() ? out() : null]);
      if (me !== turn) return false;
      const set = srcSetFor(pics[i][0]);
      if (set) img.srcset = set; else img.removeAttribute("srcset");
      img.src = pics[i][0];
      if (im) shape(im);
      if (play) play.hidden = !clips[i];
      await Promise.race([img.decode().catch(() => {}), wait(1500)]);
      if (me !== turn) return false;
      if (line) line.textContent = caps[i] || line.dataset.sub || "";
      if (k.lively()) await come(); else if (frame) { held.get(frame)?.cancel(); held.delete(frame); }
      if (me === turn) ahead();
      return me === turn;
    },
  };
}

/** The shape of most cards: a press takes one step, and so does the card's own show, quietly (`own` false: nothing is counted as the visitor's). */
export function steps(k: Kit, a: Album, step: (own: boolean) => Promise<unknown>, more: Ctl = {}): Ctl {
  const go = lf(k.el, "go");
  if (go) k.on(go, "click", () => { k.used(); void step(true); });
  return {
    async show(ok) { if (a.turned()) return; await wait(450); if (!ok() || a.turned()) return; await step(false); await wait(900); },
    play: (on) => { if (on) a.ahead(); },
    ...more,
  };
}
