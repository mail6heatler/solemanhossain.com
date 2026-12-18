// The dots of the "Name from particles" launch screen (lib/launch.ts, LaunchScreen.tsx, launchScenes.ts).
// Its own small file, loaded the moment the launch screen shows and before GSAP, so the dots are there from the start and
// gather into the name as the site loads; GSAP arrives in parallel and only plays the hold and the blast.
//
// The owner's order (2026-12-18): first the dots, then the name they make, then the blast, then the site. So the plain name
// (.lp-word) is never shown any more; it is only the word the dots are traced from. Until this file arrives, .lp-dust is a
// field of dots drawn by CSS alone from the very first frame, and it fades out as the canvas takes over.
//
// Nothing here needs GSAP: it runs on its own requestAnimationFrame and stops the moment the screen leaves. It is drawn on
// every frame while the whole site loads behind it, so everything per dot is kept cheap (see `draw` and the swirl table).

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export type Particles = {
  /** how much of the site has loaded, 0 to 1: each dot leaves the drift for its place in the name at its own point */
  progress(p: number): void;
  /** the finished name locks, lights up and breathes, the beat before the blast */
  hold(): void;
  /** the dots fly apart and fade */
  blast(): void;
  stop(): void;
  /** the name has been traced and the dots exist */
  readonly ready: boolean;
};

type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; th: number; c: number; ph: number };

const live = new WeakMap<HTMLElement, Particles>();
/** the copy already running on this scene, for launchScenes.ts, which starts later with GSAP */
export const getParticles = (el: HTMLElement) => live.get(el) ?? null;

/** how many dots a screen gets: fewer on a phone, because every dot is physics and drawing on every frame */
const dotCap = (w: number) => (w < 560 ? 820 : w < 1000 ? 1200 : 1600);

/** the drift's swirl is worked out for this many phases once a frame, instead of a sine and a cosine for every dot */
const SWIRL = 24;

export function startParticles(el: HTMLElement, o: { push: boolean } = { push: true }): Particles {
  const had = live.get(el);
  if (had) return had;

  const cv = el.querySelector<HTMLCanvasElement>(".lp-cv");
  const word = el.querySelector<HTMLElement>(".lp-word");
  const dust = el.querySelector<HTMLElement>(".lp-dust");
  const ctx = cv ? cv.getContext("2d") : null;
  const W = el.clientWidth || window.innerWidth, H = el.clientHeight || window.innerHeight;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const CX = W / 2, CY = H * 0.44;
  const colA = getComputedStyle(el).getPropertyValue("--la").trim() || "#7ee8a2";
  const colB = "#9fd8e6";

  let P: Dot[] = [], size = 2, prog = 0, phase: "drift" | "hold" | "blast" = "drift";
  let mx = 0, my = 0, mouseOn = false, t = 0, held = 0, glow = 0, fade = 1, breath = 1;
  let ready = false, dead = false, raf = 0, last = 0;
  const sx = new Float32Array(SWIRL), sy = new Float32Array(SWIRL);

  const dot = (tx: number, ty: number): Dot => ({
    x: rnd(0, W), y: rnd(0, H), vx: rnd(-30, 30), vy: rnd(-30, 30), tx, ty,
    // every dot is home by about four fifths of the loading, so the name is plainly finished before the blast
    th: rnd(0.02, 0.78), c: Math.random() < 0.78 ? 0 : 1, ph: (Math.random() * SWIRL) | 0,
  });

  /**
   * The name is drawn once on a canvas only as big as the lettering and read back from there, and the spacing between the
   * dots is worked out from a single fine count. Reading the whole screen and then sweeping all of it again for every step
   * was one long freeze just as the dots appeared (the owner saw it, 2026-12-18).
   */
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
    const bw = Math.min(W, Math.ceil(o2.measureText(text).width) + 10), bh = Math.ceil(fs * 1.5);
    off.width = bw; off.height = bh; // this clears the canvas, so everything is set again below
    o2.font = font(fs); o2.textAlign = "center"; o2.textBaseline = "middle"; o2.fillStyle = "#fff";
    o2.fillText(text, bw / 2, bh / 2);
    const data = o2.getImageData(0, 0, bw, bh).data;

    const x0 = Math.round(CX - bw / 2), y0 = Math.round(CY - bh / 2);
    const cap = dotCap(W);
    const scan = (step: number, keep: Dot[] | null) => {
      let n = 0;
      for (let y = step >> 1; y < bh; y += step) for (let x = step >> 1; x < bw; x += step) {
        if (data[(y * bw + x) * 4 + 3] < 140) continue;
        n++;
        if (keep) keep.push(dot(x0 + x, y0 + y));
      }
      return n;
    };
    const fine = scan(2, null); // dots at the finest spacing; the rest follows from it, no sweeping again and again
    let step = fine > cap ? Math.max(2, Math.ceil(2 * Math.sqrt(fine / cap))) : 2;
    let pts: Dot[] = [];
    for (;;) { pts = []; scan(step, pts); if (pts.length <= cap * 1.2 || step >= 20) break; step++; }
    P = pts;
    size = Math.max(1, Math.round(step * 0.72));
    ready = P.length > 0;
    if (!ready) return;
    if (dust) dust.classList.add("gone"); // the CSS dots hand over to the canvas
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  const draw = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = fade;
    // all the dots of one colour are one shape, drawn on whole pixels: it was a separate little rectangle and a transparency
    // change for each of them, every frame (2026-12-18)
    for (let ci = 0; ci < 2; ci++) {
      ctx.fillStyle = ci ? colB : colA;
      ctx.beginPath();
      for (const p of P) if (p.c === ci) ctx.rect(p.x | 0, p.y | 0, size, size);
      ctx.fill();
    }
    if (glow > 0.01) { // the finished name lights up
      ctx.globalAlpha = fade * glow * 0.5;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (const p of P) ctx.rect(p.x | 0, p.y | 0, size, size);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now; t += dt;
    for (let i = 0; i < SWIRL; i++) { sx[i] = Math.sin(t * 0.8 + i * 0.262); sy[i] = Math.cos(t * 0.7 + i * 0.198); }
    const df = Math.exp(-0.91 * dt); // the drift's damping on real time, so a slow device isn't slow motion
    const home = phase === "hold";
    const stiff = home ? 130 : 46, damp = home ? 20 : 9; // in the hold every dot snaps exactly onto its place
    if (home) { held += dt; breath = 1 + 0.016 * Math.sin(held * 5.2); glow = Math.min(1, glow + dt * 3); }
    if (phase === "blast") { fade = Math.max(0, fade - dt * 1.15); glow = Math.max(0, glow - dt * 2.5); }
    for (const p of P) {
      if (phase === "blast") p.vy += 60 * dt;
      else if (home || prog >= p.th) { // a spring pulls it to its place in the name
        const tx = home ? CX + (p.tx - CX) * breath : p.tx, ty = home ? CY + (p.ty - CY) * breath : p.ty;
        p.vx += ((tx - p.x) * stiff - p.vx * damp) * dt;
        p.vy += ((ty - p.y) * stiff - p.vy * damp) * dt;
      } else { // not loaded yet: it drifts
        p.vx = (p.vx + sx[p.ph] * 40 * dt) * df;
        p.vy = (p.vy + sy[p.ph] * 40 * dt) * df;
      }
      if (mouseOn && phase !== "blast") {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 4900) { const d = Math.sqrt(d2) || 1, f = (1 - d2 / 4900) * 1600 * dt; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (phase !== "blast") { if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
    }
    draw();
    if (phase === "blast" && fade <= 0) { stop(); return; } // the dots stop with the blast, not during the fade that follows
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

  // the name is traced from its own font, so wait for it, but not for long (it is served by the site itself)
  const fontP = document.fonts
    ? Promise.race([document.fonts.load('700 40px "Space Grotesk"'), new Promise((r) => setTimeout(r, 700))])
    : Promise.resolve(null);
  fontP.then(trace, trace);

  const api: Particles = {
    progress(p) { prog = p; },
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
  live.set(el, api);
  return api;
}
