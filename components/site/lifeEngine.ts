import { HOLD_MS, clamp, startShows, wait, type Ctl, type Kit } from "./cardShows";
import { srcSetFor } from "@/lib/sized";

/**
 * What Life's cards do (LifeCard.tsx draws them finished; ProjectFx.tsx downloads this): every one goes through the entry's pictures, one a press, each in its
 * own way, and turns over to the story. The next picture is fetched ahead, one at a time, so sixty pictures aren't downloaded for a visitor who looks at three.
 * When they play by themselves is cardShows.ts: as the row's marker reaches them.
 */
const SIZES = "(max-width: 760px) 78vw, 330px"; // as LifeCard's LIFE_SIZES, so what was fetched ahead is what the card then shows
const ARMED_MS = 8000; // after a press on Sign it, a finger draws on the shirt instead of moving the page
const READ_MS = 30000; // a row waits this long for someone reading a card's back

const lf = <T extends Element = HTMLElement>(el: Element, key: string) => el.querySelector<T>(`[data-lf="${key}"]`);
const all = <T extends Element = HTMLElement>(el: Element, key: string) => Array.from(el.querySelectorAll<T>(`[data-lf="${key}"]`));
const read = <T,>(text: string | undefined, none: T): T => { try { return (JSON.parse(text ?? "") as T) ?? none; } catch { return none; } };
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window: kept for this page only */ } } };

const held = new WeakMap<Element, Animation>();
/** One move at a time on a thing: a new one takes over from the last. It stays where it ends (`stay`) until the next, or goes back to how it stands. */
function move(el: Element | null, frames: Keyframe[], ms: number, o: { easing?: string; delay?: number; stay?: boolean; times?: number } = {}): Promise<void> {
  if (!el) return Promise.resolve();
  const a = el.animate(frames, { duration: ms, easing: o.easing ?? "ease-out", delay: o.delay ?? 0, iterations: o.times ?? 1, fill: "both" });
  held.get(el)?.cancel();
  held.set(el, a);
  return a.finished.then(() => { if (!o.stay && held.get(el) === a) { a.cancel(); held.delete(el); } }, () => {});
}

type Album = {
  n: number; at: () => number; /** the card shows its back */ turned: () => boolean;
  /** Puts picture `i` up: `out` takes the old one away while the new one is fetched, `come` brings it on. False if something newer took over. */
  to: (i: number, out: () => Promise<unknown>, come: () => Promise<unknown>) => Promise<boolean>;
  next: () => number; frame: HTMLElement | null; ahead: () => void;
};

/** The pictures, their count and lines, and the card turning over: what all seven share. */
function album(k: Kit): Album {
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

  const over = async (yes: boolean, from: HTMLElement) => {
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
    n: pics.length, frame, ahead,
    at: () => at,
    turned: () => k.el.classList.contains("lf-over"),
    next: () => (pics.length ? (at + 1) % pics.length : 0),
    async to(i, out, come) {
      const me = ++turn;
      if (!pics.length || !img) { await out(); if (me === turn) await come(); return me === turn; } // no pictures yet: the thing still moves
      at = i;
      if (no) no.textContent = `${i + 1}/${pics.length}`;
      if (zoom) zoom.dataset.at = String(pics[i][1]);
      const [im] = await Promise.all([Promise.race([fetchOne(i), wait(6000)]), k.lively() ? out() : null]);
      if (me !== turn) return false;
      const set = srcSetFor(pics[i][0]);
      if (set) img.srcset = set; else img.removeAttribute("srcset");
      img.src = pics[i][0];
      if (im) shape(im);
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
function steps(k: Kit, a: Album, step: (own: boolean) => Promise<unknown>, more: Ctl = {}): Ctl {
  const go = lf(k.el, "go");
  if (go) k.on(go, "click", () => { k.used(); void step(true); });
  return {
    async show(ok) { if (a.turned()) return; await wait(450); if (!ok() || a.turned()) return; await step(false); await wait(900); },
    play: (on) => { if (on) a.ahead(); },
    ...more,
  };
}

const cards: Record<string, (k: Kit) => Ctl> = {
  /** the picture goes down into the trunk, there's some rummaging, and the next comes up */
  trunk(k) {
    const a = album(k), lid = lf(k.el, "lid"), tin = lf(k.el, "tin");
    let opened = false;
    const step = () => a.to(a.next(),
      () => { void move(tin, [{ transform: "none" }, { transform: "translateX(-3px) rotate(-.5deg)" }, { transform: "translateX(3px) rotate(.5deg)" }, { transform: "none" }], 170, { times: 3, delay: 240 }); return move(a.frame, [{ transform: "none" }, { transform: "translateY(125%) rotate(3deg)" }], 330, { easing: "cubic-bezier(.5,0,.9,.6)", stay: true }); },
      () => move(a.frame, [{ transform: "translateY(125%) rotate(-5deg)" }, { transform: "translateY(-4%) rotate(1.5deg)", offset: 0.72 }, { transform: "none" }], 560, { easing: "cubic-bezier(.2,.8,.3,1)" }));
    const ctl = steps(k, a, step);
    return {
      ...ctl,
      async show(ok) {
        if (!opened && !a.turned()) { // the first time, its lid opens
          opened = true;
          await move(lid, [{ transform: "scaleY(.03)" }, { transform: "scaleY(1.03)", offset: 0.8 }, { transform: "none" }], 620, { easing: "cubic-bezier(.3,.9,.4,1)" });
          await wait(1100);
        }
        if (ok()) await ctl.show?.(ok);
      },
    };
  },

  /** each press writes the visitor's name on the shirt; a mouse, or a finger after a press, draws on it. All of it stays in this browser */
  shirt(k) {
    const a = album(k), go = lf(k.el, "go"), mine = lf(k.el, "mine"), pen = lf(k.el, "marker"), ink = lf<HTMLCanvasElement>(k.el, "ink"), wash = lf(k.el, "wash");
    const key = `lc_shirt:${ink?.dataset.id ?? ""}`, g = ink?.getContext("2d") ?? null;
    const LEANS = [-3, 2, -1, 3]; // it has one place of its own, under the photo: signed again, it is written anew instead of over the others
    const [SX, SY] = [6, 88];
    const kept = read<{ n?: number; s?: number[][] }>(store.get(key) ?? undefined, {});
    let names = clamp(Math.floor(Number(kept.n) || 0), 0, 99), armed = 0, idle = 0, drew = false, turn = 0;
    const lines: number[][] = (Array.isArray(kept.s) ? kept.s : []).filter((s) => Array.isArray(s) && s.every((x) => typeof x === "number")).slice(-40);
    const who = () => { const w = (store.get("lc_name") ?? "").trim(); return !w ? "I was here" : w.length <= 13 ? w : w.split(/\s+/)[0].slice(0, 13); };
    const save = () => { store.set(key, names || lines.length ? JSON.stringify({ n: names, s: lines }) : null); if (wash) wash.hidden = !names && !lines.length; };

    const sign = (i: number, slow: boolean) => {
      if (!mine) return null;
      const el = document.createElement("span"), name = who();
      mine.replaceChildren();
      el.style.cssText = `left:${SX}%;top:${SY}%;rotate:${LEANS[i % LEANS.length]}deg${name.length > 10 ? ";font-size:19px" : ""}`;
      // letters that join (Bangla, Arabic) must stay one word
      for (const c of /^[\x20-\x7e]+$/.test(name) ? Array.from(name) : [name]) { const t = document.createElement("i"); t.textContent = c; el.append(t); }
      mine.append(el);
      if (slow) Array.from(el.children).forEach((c, n) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 70, delay: 220 + n * 55, fill: "backwards" }));
      return el;
    };
    const paint = () => {
      if (!ink || !g) return;
      const w = ink.clientWidth, h = ink.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (ink.width !== Math.round(w * d) || ink.height !== Math.round(h * d)) { ink.width = Math.round(w * d); ink.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "#c81e2c"; g.lineWidth = 3; g.lineCap = g.lineJoin = "round";
      for (const s of lines) {
        g.beginPath();
        for (let i = 0; i + 1 < s.length; i += 2) { const x = (s[i] / 1000) * w, y = (s[i + 1] / 1000) * h; if (i) g.lineTo(x, y); else { g.moveTo(x, y); g.lineTo(x + 0.1, y); } }
        g.stroke();
      }
    };
    if (names) sign(names - 1, false);
    save();
    const size = ink ? new ResizeObserver(paint) : null;
    if (ink) size?.observe(ink);

    const flip = () => a.to(a.next(),
      () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(-14%) rotate(-7deg)", opacity: 0 }], 260, { easing: "ease-in", stay: true }),
      () => move(a.frame, [{ transform: "translateY(16%) rotate(7deg) scale(.94)", opacity: 0 }, { transform: "translateY(-1%) rotate(-1deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420));
    /** the marker comes over the shirt, to where the writing is */
    const pens = (x: number, y: number, ms: number) => {
      const box = mine?.getBoundingClientRect(), z = box && mine ? box.width / mine.offsetWidth || 1 : 1, w = (box?.width ?? 0) / z, h = (box?.height ?? 0) / z;
      const px = (w * x) / 100, py = (h * y) / 100 - 55;
      return move(pen, [{ transform: `translate(${px + 40}px, ${py + 70}px) rotate(30deg)`, opacity: 0 }, { transform: `translate(${px}px, ${py}px) rotate(22deg)`, opacity: 1, offset: 0.2 }, { transform: `translate(${px + 34}px, ${py - 5}px) rotate(16deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${px + 66}px, ${py}px) rotate(24deg)`, opacity: 1, offset: 0.8 }, { transform: `translate(${px + 100}px, ${py + 60}px) rotate(34deg)`, opacity: 0 }], ms);
    };
    const step = async (own: boolean) => {
      const me = ++turn;
      if (own) { sign(names, k.lively()); names++; save(); }
      if (k.lively()) { void pens(SX, SY, 1000); await wait(own ? 520 : 700); if (me !== turn) return; }
      await flip();
    };

    if (go) k.on(go, "click", () => { // from now on a finger can draw for a while
      if (!ink) return;
      ink.classList.add("pj-armed");
      clearTimeout(armed);
      armed = window.setTimeout(() => ink.classList.remove("pj-armed"), ARMED_MS);
    });
    if (wash) k.on(wash, "click", () => { k.used(); names = 0; lines.length = 0; mine?.replaceChildren(); paint(); save(); });
    if (ink) {
      let now: number[] | null = null, r = ink.getBoundingClientRect(), x0 = 0, y0 = 0;
      const at = (e: PointerEvent) => [Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * 1000), Math.round(clamp((e.clientY - r.top) / r.height, 0, 1) * 1000)];
      k.on(ink, "pointerdown", (e: PointerEvent) => {
        drew = false;
        if (e.button || (e.pointerType !== "mouse" && !ink.classList.contains("pj-armed"))) return;
        const f = a.frame?.getBoundingClientRect(); // nobody writes on the picture
        if (f && e.clientX > f.left && e.clientX < f.right && e.clientY > f.top && e.clientY < f.bottom) return;
        r = ink.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; now = at(e);
        clearTimeout(idle);
        try { ink.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
      });
      k.on(ink, "pointermove", (e: PointerEvent) => {
        if (!now) return;
        if (!drew) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return; drew = true; k.used(ARMED_MS); lines.push(now); if (lines.length > 40) lines.shift(); }
        if (now.length < 400) now.push(...at(e));
        paint();
      }, { passive: true });
      const up = () => {
        if (!now) return;
        now = null;
        if (!drew) return;
        save();
        k.used(ARMED_MS);
        if (ink.classList.contains("pj-armed")) { clearTimeout(armed); armed = window.setTimeout(() => ink.classList.remove("pj-armed"), ARMED_MS); }
        idle = window.setTimeout(() => void flip(), 1300); // the pen has rested: the next picture
      };
      k.on(ink, "pointerup", up);
      k.on(ink, "pointercancel", up);
      k.on(ink, "click", () => { if (!drew) k.el.querySelector<HTMLAnchorElement>(".card-link")?.click(); drew = false; }); // a plain click opens the card, like anywhere else on it
    }
    return steps(k, a, step, { off: () => { clearTimeout(armed); clearTimeout(idle); size?.disconnect(); } });
  },

  /** the doors close, the numbers run, the doors open on another picture */
  lift(k) {
    const a = album(k), da = lf(k.el, "da"), db = lf(k.el, "db"), led = lf(k.el, "led"), floors = Array.from(k.el.querySelectorAll<HTMLButtonElement>("[data-floor]"));
    let shown = 0, ride = 0, shut = false;
    const say = (i: number, way: string) => { if (led) led.textContent = `${way} ${String(i + 1).padStart(2, "0")}`; };
    const go = async (i: number) => {
      const me = ++ride, from = shown, way = i >= from ? "▲" : "▼";
      floors.forEach((b, n) => b.classList.toggle("on", n === i));
      const run = async () => { // the floors it passes, quicker the further it goes
        const d = Math.abs(i - from), ms = d ? Math.min(170, 950 / d) : 0;
        for (let s = 1; s <= d; s++) { await wait(ms); if (me !== ride) return; shown = from + Math.sign(i - from) * s; say(shown, way); }
      };
      if (!k.lively()) { shown = i; say(i, way); }
      // from wherever the doors are, so a press on the way never makes them jump
      const doors = (open: boolean) => Promise.all(([[da, -93], [db, 93]] as [HTMLElement | null, number][]).map(([el, x]) => el && move(el, [{ transform: getComputedStyle(el).transform }, { transform: open ? `translateX(${x}%)` : "none" }], open ? 520 : 380, { easing: open ? "cubic-bezier(.3,.7,.3,1)" : "ease-in", stay: !open })));
      await a.to(i, async () => { if (!shut) await doors(false); shut = true; await run(); }, () => { shut = false; return doors(true); });
    };
    floors.forEach((b, i) => k.on(b, "click", () => { k.used(); if (i !== a.at() || !a.n) void go(a.n ? i : 0); }));
    return steps(k, a, () => go(a.next()));
  },

  /** the lights sweep, the hands go up and there's another picture on the big screen */
  gig(k) {
    const a = album(k), beams = all<SVGElement>(k.el, "beam"), rows = all<SVGElement>(k.el, "crowd"), count = lf(k.el, "count");
    const step = async () => {
      const i = a.next();
      if (count) count.textContent = String(i + 1);
      if (k.lively()) {
        beams.forEach((b, n) => { const s = n % 2 ? -1 : 1; void move(b, [{ transform: `rotate(${s * 14}deg)`, opacity: 0.3 }, { transform: `rotate(${s * -30}deg)`, opacity: 0.75, offset: 0.35 }, { transform: `rotate(${s * 26}deg)`, opacity: 0.75, offset: 0.7 }, { transform: `rotate(${s * 14}deg)`, opacity: 0.3 }], 1700, { easing: "ease-in-out" }); });
        rows.forEach((c, n) => void move(c, [{ transform: "none" }, { transform: `translateY(${-7 + n}px)` }, { transform: "none" }], 300, { times: 6, delay: n * 70, easing: "ease-in-out" }));
      }
      return a.to(i,
        () => move(a.frame, [{ opacity: 1 }, { opacity: 0.35, offset: 0.3 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0 }], 300, { stay: true }),
        () => move(a.frame, [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "scale(1.012)", offset: 0.6 }, { opacity: 1, transform: "none" }], 380));
    };
    return steps(k, a, step);
  },

  /** the ball goes where it's aimed; the chair stops what hits it, and a goal brings the next picture */
  turf(k) {
    const a = album(k), goal = lf(k.el, "goal"), net = lf(k.el, "net"), chair = lf(k.el, "chair"), ball = lf(k.el, "ball"), us = lf(k.el, "us"), them = lf(k.el, "them"), shout = lf(k.el, "shout");
    const seats = [0.2, 0.5, 0.8]; // where the chair can stand, as a share of the goal's width
    let seat = 1, won = 0, lost = 0, flying = false, waiting: [number, number] | null = null;
    const sit = () => { if (chair) chair.style.transform = `translateX(${((seats[seat] - 0.07) / 0.14) * 100}%)`; };
    sit();
    const say = (text: string | undefined) => { if (!shout || !text) return; shout.textContent = text; void move(shout, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 1500).then(() => { shout.textContent = ""; }); };
    const shoot = async (x: number, y: number, own: boolean) => {
      if (!goal) return;
      if (flying) { if (own) waiting = [x, y]; return; } // a press while a ball is in the air is the next shot, not a lost one
      flying = true;
      const saved = Math.abs(x - seats[seat]) < 0.095 && y > 0.12, lively = k.lively();
      try {
        if (lively && ball) {
          const r = goal.getBoundingClientRect(), b = ball.getBoundingClientRect(), z = b.width / ball.clientWidth || 1;
          const dx = (r.left + r.width * x - (b.left + b.width / 2)) / z, dy = (r.top + r.height * y - (b.top + b.height / 2)) / z;
          await move(ball, [{ transform: "none" }, { transform: `translate(${dx * 0.55}px, ${dy * 0.8 - 12}px) scale(.8) rotate(${dx * 2}deg)`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(.56) rotate(${dx * 5}deg)` }], 430, { easing: "cubic-bezier(.2,.6,.6,1)", stay: true });
          if (saved) {
            void move(chair?.firstElementChild ?? null, [{ transform: "none" }, { transform: `rotate(${dx > 0 ? 13 : -13}deg)` }, { transform: `rotate(${dx > 0 ? -7 : 7}deg)` }, { transform: "none" }], 480);
            void move(ball, [{ transform: `translate(${dx}px, ${dy}px) scale(.56)` }, { transform: `translate(${dx * 0.7}px, ${dy * 0.35}px) scale(.8) rotate(-160deg)`, offset: 0.55 }, { transform: "none" }], 620);
          } else {
            void move(net, [{ transform: "none" }, { transform: "scale(1.02, 1.07)" }, { transform: "scale(.995, .97)" }, { transform: "none" }], 380);
            void move(ball, [{ transform: `translate(${dx}px, ${dy}px) scale(.56)` }, { transform: `translate(${dx}px, ${Math.max(dy, dy * 0.3)}px) scale(.56)`, offset: 0.35 }, { transform: `translate(${dx}px, ${Math.max(dy, dy * 0.3)}px) scale(.5)`, opacity: 1, offset: 0.7 }, { transform: `translate(${dx}px, ${Math.max(dy, dy * 0.3)}px) scale(.5)`, opacity: 0 }], 700).then(() => move(ball, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], 200));
          }
        }
        if (own) { if (saved) { lost++; if (them) them.textContent = String(lost); } else { won++; if (us) us.textContent = String(won); } }
        say(saved ? shout?.dataset.out : shout?.dataset.in);
        if (!saved) void a.to(a.next(),
          () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-12%)", opacity: 0 }], 230, { easing: "ease-in", stay: true }),
          () => move(a.frame, [{ transform: "translateX(12%)", opacity: 0 }, { transform: "none", opacity: 1 }], 330));
        await wait(lively ? 640 : 0);
        seat = (seat + 1 + Math.floor(Math.random() * 2)) % 3; // the chair stands somewhere else for the next one
        sit();
      } finally { flying = false; }
      const w = waiting;
      waiting = null;
      if (w) void shoot(w[0], w[1], true);
    };
    /** a shot nobody aimed: mostly away from the chair */
    const wild = (own: boolean) => {
      let x = 0.09 + Math.random() * 0.82;
      if (Math.abs(x - seats[seat]) < 0.12 && (!own || Math.random() < 0.6)) x = seats[(seat + 1) % 3];
      return shoot(x, 0.25 + Math.random() * 0.5, own);
    };
    if (goal) k.on(goal, "click", (e: MouseEvent) => {
      k.used();
      if (e.detail === 0) { void wild(true); return; } // from the keyboard
      const r = goal.getBoundingClientRect();
      void shoot(clamp((e.clientX - r.left) / r.width, 0.05, 0.95), clamp((e.clientY - r.top) / r.height, 0.15, 0.85), true);
    });
    return steps(k, a, wild);
  },

  /** the glass is drunk and filled again, the clock moves on, and the next picture is passed along */
  tong(k) {
    const a = album(k), kettle = lf(k.el, "kettle"), pour = lf(k.el, "pour"), tea = lf(k.el, "tea"), count = lf(k.el, "count"), hh = lf(k.el, "hh"), mm = lf(k.el, "mm");
    const empties = Array.from(lf(k.el, "empties")?.children ?? []), start = Number(lf(k.el, "clock")?.dataset.min) || 0;
    let cups = 1;
    const step = () => {
      cups++;
      const t = start + (cups - 1) * 15;
      if (count) count.textContent = String(cups);
      if (hh) hh.style.transform = `rotate(${t / 2}deg)`;
      if (mm) mm.style.transform = `rotate(${t * 6}deg)`;
      empties.forEach((e, i) => e.classList.toggle("on", i < (cups - 2) % (empties.length + 1) + (cups > 1 ? 1 : 0)));
      if (k.lively()) {
        void move(tea, [{ transform: "none" }, { transform: "scaleY(0)", offset: 0.2 }, { transform: "scaleY(0)", offset: 0.42 }, { transform: "none", offset: 0.92 }, { transform: "none" }], 1500, { easing: "linear" });
        void move(kettle, [{ transform: "none" }, { transform: "translate(6px, -17px) rotate(24deg)", offset: 0.3 }, { transform: "translate(6px, -17px) rotate(24deg)", offset: 0.85 }, { transform: "none" }], 1650, { easing: "ease-in-out" });
        void move(pour, [{ transform: "scaleY(0)" }, { transform: "scaleY(0)", offset: 0.36 }, { transform: "scaleY(1)", offset: 0.46 }, { transform: "scaleY(1)", offset: 0.86 }, { transform: "scaleY(0)" }], 1500, { easing: "linear" });
      }
      return a.to(a.next(),
        () => move(a.frame, [{ transform: "none" }, { transform: "translateX(-135%) rotate(-4deg)" }], 420, { delay: 260, easing: "cubic-bezier(.5,0,.8,.5)", stay: true }),
        () => move(a.frame, [{ transform: "translateX(135%) rotate(4deg)" }, { transform: "translateX(-1.5%)", offset: 0.75 }, { transform: "none" }], 560, { easing: "cubic-bezier(.2,.8,.3,1)" }));
    };
    return steps(k, a, step);
  },

  /** the bar goes up, and what's in the mirror changes at the top of the rep */
  gym(k) {
    const a = album(k), bar = lf(k.el, "bar"), count = lf(k.el, "count");
    let reps = 0;
    const step = (own: boolean) => {
      if (own && count) count.textContent = String(++reps);
      if (k.lively()) void move(bar, [{ transform: "none" }, { transform: "translateY(2px)", offset: 0.08 }, { transform: "translateY(-19px)", offset: 0.42 }, { transform: "translateY(-19px)", offset: 0.6 }, { transform: "translateY(2px)", offset: 0.88 }, { transform: "none" }], 1000, { easing: "ease-in-out" });
      return a.to(a.next(),
        () => move(a.frame, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.04)" }], 380, { easing: "ease-in", stay: true }),
        () => move(a.frame, [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], 420));
    };
    return steps(k, a, step);
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "lf-");
