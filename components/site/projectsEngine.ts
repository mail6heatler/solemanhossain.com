import { HOLD_MS, clamp, one, over, playHere, pointAt, startShows, wait, type Ctl, type Kit } from "./cardShows";

/**
 * What G2's project cards do (ProjectCard.tsx draws them finished; ProjectFx.tsx downloads this): a short show each, and its own thing to do: a switch, a
 * phone to tap, a beam and a lens to move, questions to press, a site to go into, a game. When and how often they play is cardShows.ts.
 */
const cards: Record<string, (k: Kit) => Ctl> = {
  /** the flame changes from Earth's to space's while the counter runs up */
  cabin(k) {
    const num = one(k.el, '[data-pj="num"]'), said = num?.textContent ?? "", total = Number(said.replace(/,/g, ""));
    const flip = (space?: boolean) => k.el.classList.toggle("pj-space", space);
    k.on(one(k.el, ".pj-sw")!, "click", () => { k.used(); flip(); });
    return {
      async show(ok) {
        flip(false);
        if (num && Number.isInteger(total) && total > 0) await over(1500, ok, (p) => { num.textContent = p < 1 ? Math.round(total * (1 - (1 - p) ** 3)).toLocaleString("en-US") : said; });
        if (num) num.textContent = said;
        await wait(500);
        if (ok()) flip(true);
      },
      rest() { if (num) num.textContent = said; },
    };
  },

  /** the app's screens go by, then its update message pops up */
  mobile(k) {
    const strip = one(k.el, ".pj-screens"), upd = one(k.el, ".pj-upd"), n = strip?.querySelectorAll("img").length ?? 0;
    let at = 0;
    const go = (i: number) => { if (!strip || !n) return; at = i % n; strip.style.transform = at ? `translateX(${-100 * at}%)` : ""; };
    k.on(one(k.el, ".pj-phone")!, "click", () => { k.used(); upd?.classList.remove("up"); go(at + 1); });
    return {
      async show(ok) {
        for (let i = 0; i <= n && ok(); i++) { go(i); await wait(1300); }
        if (!ok()) return;
        upd?.classList.add("up");
        await wait(2800);
        upd?.classList.remove("up");
      },
      rest() { upd?.classList.remove("up"); },
    };
  },

  /** a beam uncovers the heatmap, then the result and the scores land */
  scanner(k) {
    const box = one(k.el, ".pj-scan"), over_ = one(k.el, ".pj-hw"), pic = one(k.el, ".pj-hw img"), beam = one(k.el, ".pj-beam");
    const to = (x: number) => {
      if (!over_ || !pic || !beam) return;
      over_.style.transform = beam.style.transform = `translateX(${((x - 1) * 100).toFixed(2)}%)`;
      pic.style.transform = `translateX(${((1 - x) * 100).toFixed(2)}%)`;
      beam.style.opacity = x > 0.995 ? "0" : "1";
    };
    if (box && beam) pointAt(k, box, (x) => { k.el.classList.remove("pj-wait"); to(x); }, () => to(1));
    return {
      async show(ok) { k.el.classList.add("pj-wait"); await over(1900, ok, to); k.el.classList.remove("pj-wait"); },
      rest() { k.el.classList.remove("pj-wait"); to(1); },
    };
  },

  /** the thinking climbs a step at a time and stops where the answer is good enough */
  ladder(k) {
    const cols = Array.from(k.el.querySelectorAll(".pj-col")), qs = Array.from(k.el.querySelectorAll<HTMLButtonElement>(".pj-qs button")), say = one(k.el, ".pj-say");
    let asked = 0;
    const ask = async (q: number, ok: () => boolean) => {
      const end = [0, 2, 4][q] ?? 2, me = ++asked, mine = () => ok() && me === asked, quick = !k.lively();
      qs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === q)));
      cols.forEach((c) => c.classList.remove("lit", "stop"));
      if (!quick) { if (say) say.textContent = "Thinking…"; await wait(300); }
      for (let i = 0; i <= end; i++) { if (!mine()) return; cols[i]?.classList.add("lit"); if (!quick) await wait(300 + 38 * 2 ** i); }
      if (!mine()) return;
      cols[end]?.classList.add("stop");
      if (say) say.textContent = qs[q]?.dataset.say ?? "";
    };
    qs.forEach((b, i) => k.on(b, "click", () => { k.used(HOLD_MS + 2000); void ask(i, () => true); }));
    return {
      show: (ok) => ask(1, ok),
      rest() { if (cols.some((c) => c.classList.contains("stop"))) return; asked++; cols.forEach((c, i) => { c.classList.toggle("lit", i < 3); c.classList.toggle("stop", i === 2); }); qs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === 1))); if (say) say.textContent = qs[1]?.dataset.say ?? ""; },
    };
  },

  /** one site deeper: the small site grows until it is the site around it, and every site takes the next one's theme */
  mirror(k) {
    const zoom = one(k.el, ".pj-zoom"), levels = Array.from(k.el.querySelectorAll<HTMLElement>(".pj-lv")), n = levels.length || 1;
    let theme = 0, busy = false, turn = 0, tint = 0, zooming: Animation | undefined;
    const paint = () => { levels.forEach((l, i) => { l.dataset.t = String((theme + i) % n); }); k.el.dataset.t = String(theme); };
    const deeper = async () => {
      if (busy || !zoom) return;
      const me = ++turn;
      busy = true;
      if (k.lively()) {
        const a = zooming = zoom.animate([{ transform: "scale(1)" }, { transform: `scale(${1 / 0.42})` }], { duration: 1500, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" });
        tint = window.setTimeout(() => { k.el.dataset.t = String((theme + 1) % n); }, 700);
        await a.finished.catch(() => {});
        if (me !== turn) return;
        theme = (theme + 1) % n;
        paint();
        a.cancel();
      } else { theme = (theme + 1) % n; paint(); }
      busy = false;
    };
    k.on(one(k.el, ".pj-hall")!, "click", () => { k.used(); void deeper(); });
    k.el.querySelectorAll<HTMLElement>(".pj-dots button").forEach((b) => k.on(b, "click", () => {
      k.used();
      // a colour picked while it's going deeper ends that
      turn++;
      clearTimeout(tint);
      zooming?.cancel();
      busy = false;
      theme = Number(b.dataset.t) || 0;
      paint();
    }));
    return { show: () => deeper() };
  },

  /** the lens looks the leaf over, then the stamp lands */
  leafy(k) {
    const sheet = one(k.el, ".pj-sheet"), lens = one(k.el, ".pj-lens"), big = one(k.el, ".pj-lens svg");
    let w = 0, h = 0, back = 0;
    const size = () => { w = sheet?.clientWidth ?? 0; h = sheet?.clientHeight ?? 0; };
    // the bigger leaf slides under the lens so that what's in its middle is what's under it
    const to = (x: number, y: number) => {
      if (!lens || !big || !w) return;
      const px = clamp(x * w, 20, w - 20), py = clamp(y * h, 20, h - 20), half = h * 0.19;
      lens.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      big.style.transform = `translate(${(half - 2 * (px - 4)).toFixed(1)}px, ${(half - 2 * (py - h * 0.01)).toFixed(1)}px)`;
    };
    const home = () => { if (lens && big) lens.style.transform = big.style.transform = ""; };
    if (sheet) {
      k.on(sheet, "pointerenter", () => { clearTimeout(back); size(); });
      pointAt(k, sheet, (x, y) => { if (!w) size(); k.el.classList.remove("pj-wait"); to(x, y); }, () => { back = window.setTimeout(home, 1500); });
    }
    return {
      async show(ok) {
        size();
        if (!w) return;
        k.el.classList.add("pj-wait");
        const rx = (0.43 * h) / w, pts = [[0.2, 0.24], [0.45, 0.32], [0.23, 0.52], [0.44, 0.63], [rx, 0.5]];
        await over(2200, ok, (p) => { const q = Math.min(3.999, p * 4), i = q | 0, u = q - i, e = u * u * (3 - 2 * u); to(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * e, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * e); });
        k.el.classList.remove("pj-wait");
      },
      rest() { k.el.classList.remove("pj-wait"); home(); },
      off: () => clearTimeout(back),
    };
  },

  /** the question arrives, it reads the document, then it answers */
  lookup(k) {
    const word = one(k.el, '[data-pj="look"]'), found = word?.textContent ?? "";
    const at = (n: number) => { for (const i of [0, 1, 2]) k.el.classList.toggle(`pj-s${i}`, i === n); };
    const done = () => { at(3); k.el.classList.remove("pj-finding"); if (word) word.textContent = found; };
    return {
      async show(ok) {
        at(0); await wait(400);
        if (ok()) at(1);
        await wait(800);
        if (ok()) { if (word) word.textContent = word.dataset.reading ?? found; k.el.classList.add("pj-finding"); at(2); }
        await wait(1700);
        done();
      },
      rest: done,
    };
  },

  arcade,
};

/** A small Flappy Bird. A bird of its own plays until someone taps; then it's theirs. A pipe is half a point and a coin two, as in the real one. */
function arcade(k: Kit): Ctl {
  const cv = one<HTMLCanvasElement>(k.el, "canvas"), x = cv?.getContext("2d");
  if (!cv || !x) return {};
  x.scale(2, 2);
  type Pipe = { x: number; g: number; c: boolean; d: boolean };
  let y = 90, v = 0, pipes: Pipe[] = [], score = 0, play = false, dead = 0, best = 0, t = 0, shown = false, live = false, last = 0, raf = 0;
  try { best = Number(localStorage.getItem("lc_flap")) || 0; } catch { /* private window */ }
  const add = (X: number) => pipes.push({ x: X, g: 58 + Math.random() * 66, c: Math.random() < 0.6, d: false });
  const reset = () => { y = 90; v = 0; score = 0; pipes = []; add(230); add(390); };
  const oval = (a: number, b: number, c: number, d: number, f: string) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, c, d, 0, 0, 7); x.fill(); };
  const rect = (f: string, a: number, b: number, c: number, d: number) => { x.fillStyle = f; x.fillRect(a, b, c, d); };
  const sky = x.createLinearGradient(0, 0, 0, 190);
  sky.addColorStop(0, "#1b0b3b"); sky.addColorStop(1, "#5b2a86");
  const HILLS = [[0, 130], [18, 130], [18, 112], [30, 96], [42, 112], [42, 134], [70, 134], [70, 120], [80, 104], [90, 120], [90, 146], [150, 140], [190, 150], [214, 124], [222, 106], [230, 124], [230, 146], [262, 146], [300, 132], [300, 190]];
  const words = (s: string, b: number, f = "#fff", size = 13) => { x.textAlign = "center"; x.fillStyle = f; x.font = size > 13 ? `700 ${size}px "JetBrains Mono", monospace` : `700 ${size}px "Space Grotesk", sans-serif`; x.fillText(s, 150, b); };

  const draw = () => {
    x.fillStyle = sky; x.fillRect(0, 0, 300, 190);
    oval(238, 42, 24, 24, "#f4e9b8"); oval(231, 36, 4, 4, "#dccf95"); oval(244, 50, 6, 6, "#dccf95");
    x.fillStyle = "#3a1766"; x.beginPath(); x.moveTo(0, 190); for (const [a, b] of HILLS) x.lineTo(a, b); x.fill();
    x.fillStyle = "#170930";
    for (let i = 0; i < 3; i++) {
      const a = ((330 + i * 120 - t * 14) % 380 + 380) % 380 - 30, b = 34 + i * 17 + Math.sin(t * 3 + i) * 4, w = Math.sin(t * 9 + i) * 4;
      x.beginPath(); x.moveTo(a - 13, b - w); x.quadraticCurveTo(a - 6, b - 3, a, b + 2); x.quadraticCurveTo(a + 6, b - 3, a + 13, b - w); x.quadraticCurveTo(a + 6, b + 5, a, b + 6); x.quadraticCurveTo(a - 6, b + 5, a - 13, b - w); x.fill();
    }
    for (const p of pipes) {
      for (const [a, h, c] of [[0, p.g - 39, p.g - 49], [p.g + 39, 151 - p.g, p.g + 39]]) {
        rect("#4caf3d", p.x, a, 34, h); rect("#8be066", p.x + 5, a, 6, h); rect("#2f7d2a", p.x + 26, a, 8, h); rect("#4caf3d", p.x - 4, c, 42, 10); rect("#8be066", p.x + 2, c, 6, 10);
      }
      if (p.c) { oval(p.x + 17, p.g, 8, 8, "#d98a00"); oval(p.x + 16, p.g - 1, 6, 6, "#ffd84a"); }
    }
    rect("#170930", 0, 182, 300, 8);
    x.save(); x.translate(72, y); x.rotate(clamp(v / 420, -0.4, 0.7));
    oval(0, 0, 13, 11, "#e0a800"); oval(0, -1, 12, 10, "#ffd83b"); oval(-5, 2 + Math.sin(t * 18) * 2, 7, 4.5, "#fff0a0"); oval(6, -4, 4.5, 4.5, "#fff"); oval(7.5, -4, 2, 2, "#1b0b3b");
    x.fillStyle = "#ff7a1a"; x.beginPath(); x.moveTo(10, -1); x.lineTo(20, 2); x.lineTo(10, 6); x.fill(); x.restore();
    words(String(score), 26, "#fff", 20);
    if (dead) { rect("#170930e0", 55, 68, 190, 54); words(`R.I.P. You got ${score}`, 91, "#8be066"); words(`Best ${best}. Tap to fly again`, 110); }
    else if (!play) { rect("#170930c0", 100, 150, 100, 24); words("Tap to play", 167); }
  };
  const over_ = () => {
    if (!play) return reset();
    dead = t; play = false;
    if (score > best) { best = score; try { localStorage.setItem("lc_flap", String(best)); } catch { /* private window */ } }
  };
  const step = (d: number) => {
    t += d;
    if (dead) { if (t - dead > 5) { dead = 0; reset(); } return; }
    v += 520 * d; y += v * d;
    const next = pipes.find((p) => p.x + 34 > 58) ?? pipes[0];
    if (!play && y > next.g + 13 && v > -20) v = -150; // the bird that plays by itself
    for (const p of pipes) {
      p.x -= 74 * d;
      if (p.c && Math.abs(p.x + 17 - 72) < 17 && Math.abs(p.g - y) < 18) { p.c = false; score += 2; }
      if (!p.d && p.x + 34 < 60) { p.d = true; score += 0.5; }
      if (p.x < 82 && p.x + 34 > 62 && Math.abs(y - p.g) > 31) return over_();
    }
    if (pipes[0].x < -44) { pipes.shift(); add(pipes[pipes.length - 1].x + 160); }
    if (y > 173 || y < -8) over_();
  };
  const root = document.documentElement;
  const loop = (now: number) => {
    if (!live) return;
    raf = requestAnimationFrame(loop);
    // by itself it draws half as often as when someone plays, and it holds still while the page scrolls
    if (!play && (now - last < 30 || root.classList.contains("scrolling"))) { if (root.classList.contains("scrolling")) last = now; return; }
    step(Math.min(0.034, (now - last) / 1000));
    last = now;
    draw();
  };
  const run = (on: boolean) => { if (on === live) return; live = on; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const flap = () => {
    k.used(HOLD_MS);
    if (dead) { if (t - dead < 0.5) return; dead = 0; reset(); }
    if (!play) { play = true; reset(); }
    v = -172;
    run(true);
  };
  reset();
  const fly = one(k.el, ".pj-fly");
  k.on(cv, "pointerdown", (e: PointerEvent) => { if (!e.button) flap(); });
  k.on(cv, "keydown", (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat) flap(); } });
  if (fly) { k.on(fly, "pointerdown", (e: PointerEvent) => { if (!e.button) flap(); }); k.on(fly, "click", (e: MouseEvent) => { if (!e.detail) flap(); }); }
  return {
    // off the screen it stops where it is; on it, it plays by itself unless movement is off
    play(on) { shown = on; if (on) { if (k.lively()) run(true); return; } run(false); if (play) { play = false; reset(); } },
    rest() { if (!shown) run(false); },
    off: () => run(false),
  };
}

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "pj-");
/** the live editor's Play */
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "pj-", ok);
