// The dots of the "Name from particles" launch screen (lib/launch.ts, LaunchScreen.tsx, launchScenes.ts).
//
// The owner's order (2026-12-18): first the dots, then the name they make, then the blast, then the site. The plain name
// (.lp-word) is never shown; it is only the word the dots are traced from.
//
// The dots themselves live in a worker (public/launchdots.js) with the page's canvas handed over to it, because the whole
// site loads, hydrates and wakes up behind the launch screen: on the main thread they froze every time anything held the
// page (the owner, 2026-12-18: "smooth like butter"). A few lines in the page (LaunchScreen.tsx, BOOT) start that worker in
// the launch screen's first moments, before React and before GSAP, and this file takes it over when the page's own scripts
// arrive. Everything here is messages: a number a few times a second, and the beats of the opening.
//
// `local` below is the same engine on the page itself, for a browser that has no worker canvas (OffscreenCanvas). It is
// never as steady, so it is only the fallback.

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export type Particles = {
  /** how much of the site has loaded, 0 to 1: each dot leaves the float for its place in the name at its own point */
  progress(p: number): void;
  /** the finished name locks, lights up and breathes, the beat before the blast */
  hold(): void;
  /** the dots fly apart and fade */
  blast(): void;
  stop(): void;
  /** the name has been traced and the dots are running */
  readonly ready: boolean;
};

/** what the page's few lines leave behind for this file (LaunchScreen.tsx) */
type Boot = { w: Worker; cv: HTMLCanvasElement; on: boolean };
declare global { interface Window { __lcDots?: Boot } }

/** the copy already running on a scene: launchScenes.ts starts later, with GSAP, and is handed this one */
const live = new WeakMap<HTMLElement, Particles>();

/** how many dots a screen gets: fewer on a phone, where there is less room and less to spare */
const dotCap = (w: number) => (w < 560 ? 1200 : w < 1000 ? 1900 : 2600);
const WORKER = "/launchdots.js";
const FONT = "/fonts/space-grotesk-latin-1.woff2";

const canWork = () => typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined"
  && typeof HTMLCanvasElement !== "undefined" && !!HTMLCanvasElement.prototype.transferControlToOffscreen;

/** colours, the word and the size the worker needs; the same values the page's few lines send */
function initMsg(el: HTMLElement, cv: HTMLCanvasElement) {
  const cs = getComputedStyle(el);
  const W = window.innerWidth, H = window.innerHeight;
  return {
    t: "init", w: W, h: H, dpr: Math.min(1.5, window.devicePixelRatio || 1),
    word: (el.querySelector(".lp-word")?.textContent || "").trim(),
    font: FONT, cap: dotCap(W),
    colA: cs.getPropertyValue("--la").trim() || "#7ee8a2",
    colB: cs.getPropertyValue("--lsky").trim() || "#9fd8e6",
    canvas: cv.transferControlToOffscreen(),
  };
}

export function startParticles(el: HTMLElement, o: { push: boolean } = { push: true }): Particles {
  const had = live.get(el);
  if (had) return had;
  const cv = el.querySelector<HTMLCanvasElement>(".lp-cv");
  let api: Particles | null = null;
  const boot = window.__lcDots;
  if (cv && boot && boot.cv === cv) { delete window.__lcDots; api = fromWorker(boot.w, el, o.push, boot.on); }
  else if (cv && canWork()) {
    try {
      const w = new Worker(WORKER);
      const msg = initMsg(el, cv);
      w.postMessage(msg, [msg.canvas]);
      api = fromWorker(w, el, o.push, false);
    } catch { /* the page's own engine below */ }
  }
  if (!api) api = local(el, o);
  live.set(el, api);
  return api;
}

/** the worker's dots, driven by messages */
function fromWorker(w: Worker, el: HTMLElement, push: boolean, on: boolean): Particles {
  let ready = on, dead = false, lastP = -1, lastMouse = 0;
  const dust = () => el.querySelector(".lp-dust")?.classList.add("gone");
  if (on) dust();
  w.onmessage = (e: MessageEvent) => { if (e.data && e.data.t === "on") { ready = true; dust(); } };
  const move = (e: PointerEvent) => {
    const now = e.timeStamp || performance.now();
    if (now - lastMouse < 16) return;
    lastMouse = now;
    w.postMessage({ t: "mouse", x: e.clientX, y: e.clientY, on: true });
  };
  const leave = () => w.postMessage({ t: "mouse", x: -1e5, y: -1e5, on: false });
  if (push) { el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave); }
  const off = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  return {
    progress(p) { const v = Math.round(p * 500); if (v === lastP || dead) return; lastP = v; w.postMessage({ t: "progress", p }); },
    hold() { if (!dead) w.postMessage({ t: "hold" }); },
    blast() { if (!dead) w.postMessage({ t: "blast" }); },
    stop() { if (dead) return; dead = true; off(); w.onmessage = null; try { w.postMessage({ t: "stop" }); } catch { /* */ } w.terminate(); live.delete(el); },
    get ready() { return ready; },
  };
}

// ---------- the same dots on the page itself, for a browser without a worker canvas ----------

type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; th: number; c: number; ph: number };

function lighten(hex: string, k: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16), up = (v: number) => Math.round(v + (255 - v) * k);
  return `rgb(${up((n >> 16) & 255)},${up((n >> 8) & 255)},${up(n & 255)})`;
}

function local(el: HTMLElement, o: { push: boolean }): Particles {
  const cv = el.querySelector<HTMLCanvasElement>(".lp-cv");
  const word = el.querySelector<HTMLElement>(".lp-word");
  const dust = el.querySelector<HTMLElement>(".lp-dust");
  const ctx = cv ? cv.getContext("2d") : null;
  const W = el.clientWidth || window.innerWidth, H = el.clientHeight || window.innerHeight;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const CX = W / 2, CY = H * 0.44;
  const cs = getComputedStyle(el);
  const halo = cs.getPropertyValue("--la").trim() || "#7ee8a2";
  const coreA = lighten(halo, 0.3) || "#a9f0c4", coreB = lighten(cs.getPropertyValue("--lsky").trim(), 0.3) || "#bee6f0";

  let P: Dot[] = [], size = 2, prog = 0, want = 0, phase: "drift" | "hold" | "blast" = "drift";
  let mx = 0, my = 0, mouseOn = false, t = 0, held = 0, glow = 0, fade = 1, breath = 1, intro = 0;
  let ready = false, dead = false, raf = 0, last = 0;

  const trace = () => {
    if (dead || !ctx || !cv || !word) return;
    const text = (word.textContent || "").trim();
    if (!text) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const off = document.createElement("canvas");
    const o2 = off.getContext("2d", { willReadFrequently: true });
    if (!o2) return;
    const font = (s: number) => `700 ${s}px "Space Grotesk", Arial, sans-serif`;
    let fs = Math.min(W * 0.24, H * 0.3);
    o2.font = font(fs);
    while (o2.measureText(text).width > W * 0.88 && fs > 8) { fs *= 0.95; o2.font = font(fs); }
    const bw = Math.min(W, Math.ceil(o2.measureText(text).width) + 12), bh = Math.ceil(fs * 1.5);
    off.width = bw; off.height = bh; // this clears the canvas, so everything is set again below
    o2.font = font(fs); o2.textAlign = "center"; o2.textBaseline = "middle"; o2.fillStyle = "#fff";
    o2.fillText(text, bw / 2, bh / 2);
    const data = o2.getImageData(0, 0, bw, bh).data;
    const x0 = Math.round(CX - bw / 2), y0 = Math.round(CY - bh / 2);
    let ink = 0;
    for (let y = 1; y < bh; y += 2) for (let x = 1; x < bw; x += 2) if (data[(y * bw + x) * 4 + 3] > 140) ink++;
    if (!ink) return;
    // a grid over the lettering, each place nudged a little: the letters fill solidly and evenly, with no rows showing
    const cap = dotCap(W);
    const gap = Math.max(2, Math.sqrt((ink * 4) / cap)), jit = gap * 0.34;
    const raw: number[] = [];
    for (let gy = gap / 2; gy < bh; gy += gap) for (let gx = gap / 2; gx < bw; gx += gap) {
      const sx = Math.round(gx), sy = Math.round(gy);
      if (sx < 0 || sy < 0 || sx >= bw || sy >= bh) continue;
      if (data[(sy * bw + sx) * 4 + 3] < 140) continue;
      raw.push(x0 + gx + rnd(-jit, jit), y0 + gy + rnd(-jit, jit));
    }
    const n = raw.length / 2;
    if (!n) return;
    P = new Array(n);
    for (let i = 0; i < n; i++) {
      P[i] = { x: rnd(0, W), y: rnd(0, H), vx: rnd(-26, 26), vy: rnd(-26, 26), tx: raw[i * 2], ty: raw[i * 2 + 1], th: rnd(0.02, 0.78), c: Math.random() < 0.84 ? 0 : 1, ph: rnd(0, 6.283) };
    }
    size = Math.max(1, Math.min(10, Math.round(gap * 0.86)));
    ready = true;
    if (dust) dust.classList.add("gone");
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  const draw = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    const hs = Math.max(3, size * 2.2), ho = (hs - size) / 2;
    ctx.globalAlpha = (0.1 + glow * 0.07) * fade * intro;
    ctx.fillStyle = halo;
    ctx.beginPath();
    for (const p of P) ctx.rect((p.x - ho) | 0, (p.y - ho) | 0, hs, hs);
    ctx.fill();
    const a = (0.88 + glow * 0.12) * fade * intro;
    for (let c = 0; c < 2; c++) {
      ctx.globalAlpha = a;
      ctx.fillStyle = c ? coreB : coreA;
      ctx.beginPath();
      for (const p of P) if (p.c === c) ctx.rect(p.x | 0, p.y | 0, size, size);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const loop = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now; t += dt;
    if (intro < 1) intro = Math.min(1, intro + dt * 1.7);
    prog += (want - prog) * (1 - Math.exp(-dt * 3.6));
    const home = phase === "hold";
    if (home) { held += dt; breath = 1 + 0.015 * Math.sin(held * 5); glow = Math.min(1, glow + dt * 2.6); }
    if (phase === "blast") { fade = Math.max(0, fade - dt * 1.1); glow = Math.max(0, glow - dt * 2.2); }
    const df = Math.exp(-0.95 * dt), stiff = home ? 120 : 44, damp = home ? 19 : 9;
    for (const p of P) {
      if (phase === "blast") p.vy += 60 * dt;
      else if (home || prog >= p.th) {
        const tx = home ? CX + (p.tx - CX) * breath : p.tx, ty = home ? CY + (p.ty - CY) * breath : p.ty;
        p.vx += ((tx - p.x) * stiff - p.vx * damp) * dt;
        p.vy += ((ty - p.y) * stiff - p.vy * damp) * dt;
      } else {
        p.vx = (p.vx + Math.sin(t * 0.8 + p.ph) * 42 * dt) * df;
        p.vy = (p.vy + Math.cos(t * 0.63 + p.ph * 1.7) * 42 * dt) * df;
      }
      if (mouseOn && phase !== "blast") {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 4900) { const d = Math.sqrt(d2) || 1, f = (1 - d2 / 4900) * 1600 * dt; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (phase !== "blast") { if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
    }
    draw();
    if (phase === "blast" && fade <= 0) { stop(); return; }
    raf = requestAnimationFrame(loop);
  };

  const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; mouseOn = true; };
  const leave = () => { mouseOn = false; };
  if (o.push) { el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave); }

  const stop = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf); raf = 0;
    el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave);
    if (ctx) ctx.clearRect(0, 0, W, H);
    P = [];
    live.delete(el);
  };

  const fontP = document.fonts
    ? Promise.race([document.fonts.load('700 40px "Space Grotesk"'), new Promise((r) => setTimeout(r, 700))])
    : Promise.resolve(null);
  fontP.then(trace, trace);

  return {
    progress(p) { want = p; },
    hold() { if (phase === "drift") { phase = "hold"; held = 0; } },
    blast() {
      if (phase === "blast") return;
      phase = "blast";
      for (const p of P) {
        const dx = p.x - CX, dy = p.y - CY, d = Math.hypot(dx, dy) || 1, s = rnd(260, 820);
        p.vx = (dx / d) * s; p.vy = (dy / d) * s - 80;
      }
    },
    stop,
    get ready() { return ready; },
  };
}
