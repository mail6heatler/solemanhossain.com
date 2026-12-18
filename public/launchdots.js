/* The dots of the "Name from particles" launch screen (lib/launch.ts, components/site/LaunchScreen.tsx,
   components/site/launchParticles.ts, app/launch.css).

   It runs in a worker, with the page's canvas handed over to it (OffscreenCanvas), so it keeps moving at full speed
   while the site loads, hydrates and wakes up behind it. On the main thread the dots froze every time React or
   anything else held the page, which is what the owner saw (2026-12-18: "smooth like butter, from launch screen load
   to particle floating to particle movement").

   It is a plain file of its own, not part of the bundle, so a few lines in the page can start it in its very first
   moments, before React and before GSAP. The page's progress arrives as messages and is eased here, so a busy main
   thread can never jerk the gathering.

   In:  init {canvas, w, h, dpr, word, font, colA, colB, cap}, progress {p}, hold, blast, mouse {x, y, on}, stop
   Out: on (the name has been traced and the dots are running), done (the blast has faded out) */
"use strict";

var ctx = null, W = 0, H = 0, CX = 0, CY = 0;
var haloCol = "#7ee8a2", coreA = "#d6ffe6", coreB = "#d8f4fb";
var P = [], size = 3, word = "", fontUrl = "";
var want = 0, prog = 0, phase = "drift", t = 0, held = 0, glow = 0, fade = 1, breath = 1, intro = 0;
var mx = -1e5, my = -1e5, mouseOn = false;
var timer = 0, last = 0, running = false;

function rnd(a, b) { return a + Math.random() * (b - a); }

/** a brighter version of a colour, so a dot has a hot middle inside its soft halo */
function lighten(hex, k) {
  var m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return null;
  var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  var up = function (v) { return Math.round(v + (255 - v) * k); };
  return "rgb(" + up(r) + "," + up(g) + "," + up(b) + ")";
}

function makeDots(n) {
  var a = new Array(n);
  for (var i = 0; i < n; i++) a[i] = {
    x: rnd(0, W), y: rnd(0, H), vx: rnd(-26, 26), vy: rnd(-26, 26), tx: 0, ty: 0,
    // every dot is home by about four fifths of the loading, so the name is plainly finished before the blast
    th: rnd(0.02, 0.78), c: Math.random() < 0.84 ? 0 : 1, ph: rnd(0, 6.283)
  };
  return a;
}

/** the name, traced from the site's own font: the dots' places in it */
function trace() {
  var done = function () {
    var fs, probe, bw, bh, off, o, d, x0, y0, raw, i, j, s, n, idx, m;
    try {
      probe = new OffscreenCanvas(16, 16).getContext("2d");
      fs = Math.min(W * 0.24, H * 0.3);
      var setF = function (c) { c.font = '700 ' + fs + 'px "Space Grotesk", sans-serif'; };
      setF(probe);
      while (probe.measureText(word).width > W * 0.88 && fs > 8) { fs *= 0.95; setF(probe); }
      bw = Math.min(W, Math.ceil(probe.measureText(word).width) + 12);
      bh = Math.ceil(fs * 1.5);
      if (bw < 4 || bh < 4) return;
      off = new OffscreenCanvas(bw, bh);
      o = off.getContext("2d", { willReadFrequently: true });
      setF(o); o.textAlign = "center"; o.textBaseline = "middle"; o.fillStyle = "#fff";
      o.fillText(word, bw / 2, bh / 2);
      d = o.getImageData(0, 0, bw, bh).data;
    } catch (e) { return; }
    x0 = Math.round(CX - bw / 2); y0 = Math.round(CY - bh / 2);
    // only the box the lettering sits in is read: reading the whole screen and sweeping all of it again for every
    // spacing was one long freeze just as the dots appeared. One fine count gives the spacing for the real pass.
    var ink = 0;
    for (var y = 1; y < bh; y += 2) for (var x = 1; x < bw; x += 2) if (d[(y * bw + x) * 4 + 3] > 140) ink++;
    if (!ink) return;
    // the places are a grid over the lettering, each nudged a little, so the letters are filled solidly and evenly
    // with no rows showing through. The spacing leaves a few fewer places than there are dots, and the dots left
    // over double up, so every place is taken and no gaps are left (the owner, 2026-12-18: the name looked ragged).
    var gap = Math.max(2, Math.sqrt((ink * 4) / P.length) * 1.06), jit = gap * 0.34;
    raw = [];
    for (var gy = gap / 2; gy < bh; gy += gap) for (var gx = gap / 2; gx < bw; gx += gap) {
      var sx = Math.round(gx), sy = Math.round(gy);
      if (sx < 0 || sy < 0 || sx >= bw || sy >= bh) continue;
      if (d[(sy * bw + sx) * 4 + 3] < 140) continue;
      raw.push(x0 + gx + rnd(-jit, jit), y0 + gy + rnd(-jit, jit));
    }
    n = raw.length / 2;
    if (!n) return;
    idx = new Int32Array(n);
    for (i = 0; i < n; i++) idx[i] = i;
    for (i = n - 1; i > 0; i--) { j = (Math.random() * (i + 1)) | 0; s = idx[i]; idx[i] = idx[j]; idx[j] = s; }
    for (i = 0; i < P.length; i++) { m = idx[i % n] * 2; P[i].tx = raw[m]; P[i].ty = raw[m + 1]; }
    size = Math.max(1, Math.min(10, Math.round(gap * 0.86)));
    postMessage({ t: "on" });
  };
  // the font is the site's own; a worker can usually load it itself, and the lettering falls back if it cannot
  try {
    if (self.fonts && self.FontFace && fontUrl) {
      var f = new FontFace("Space Grotesk", 'url(' + fontUrl + ')', { weight: "300 700" });
      f.load().then(function () { try { self.fonts.add(f); } catch (e) { /* */ } done(); }, done);
      return;
    }
  } catch (e) { /* */ }
  done();
}

function draw() {
  var i, p, a;
  ctx.clearRect(0, 0, W, H);
  // the dots add their light together, so where they crowd into the letters the name burns bright
  ctx.globalCompositeOperation = "lighter";
  var hs = Math.max(3, size * 2.2), ho = (hs - size) / 2;
  ctx.globalAlpha = (0.1 + glow * 0.07) * fade * intro;
  ctx.fillStyle = haloCol;
  ctx.beginPath();
  for (i = 0; i < P.length; i++) { p = P[i]; ctx.rect((p.x - ho) | 0, (p.y - ho) | 0, hs, hs); }
  ctx.fill();
  a = (0.88 + glow * 0.12) * fade * intro;
  for (var c = 0; c < 2; c++) {
    ctx.globalAlpha = a;
    ctx.fillStyle = c ? coreB : coreA;
    ctx.beginPath();
    for (i = 0; i < P.length; i++) { p = P[i]; if (p.c === c) ctx.rect(p.x | 0, p.y | 0, size, size); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

function step(now) {
  timer = 0;
  if (!running) return;
  var dt = Math.min(0.05, (now - last) / 1000) || 0.016;
  last = now; t += dt;
  if (intro < 1) intro = Math.min(1, intro + dt * 1.7); // the dots come up out of the dark instead of appearing
  // what the page has loaded arrives in jumps whenever the main thread is busy; it is eased here, so the gathering
  // is never jerky however late or lumpy the messages are
  prog += (want - prog) * (1 - Math.exp(-dt * 3.6));
  var home = phase === "hold";
  if (home) { held += dt; breath = 1 + 0.015 * Math.sin(held * 5); glow = Math.min(1, glow + dt * 2.6); }
  if (phase === "blast") { fade = Math.max(0, fade - dt * 1.1); glow = Math.max(0, glow - dt * 2.2); }
  var df = Math.exp(-0.95 * dt), stiff = home ? 120 : 44, damp = home ? 19 : 9;
  for (var i = 0; i < P.length; i++) {
    var p = P[i];
    if (phase === "blast") p.vy += 60 * dt;
    else if (home || (p.tx && prog >= p.th)) { // a spring pulls it to its place in the name
      var tx = home ? CX + (p.tx - CX) * breath : p.tx, ty = home ? CY + (p.ty - CY) * breath : p.ty;
      p.vx += ((tx - p.x) * stiff - p.vx * damp) * dt;
      p.vy += ((ty - p.y) * stiff - p.vy * damp) * dt;
    } else { // not loaded yet: it floats, each dot on a turn of its own
      p.vx = (p.vx + Math.sin(t * 0.8 + p.ph) * 42 * dt) * df;
      p.vy = (p.vy + Math.cos(t * 0.63 + p.ph * 1.7) * 42 * dt) * df;
    }
    if (mouseOn && phase !== "blast") {
      var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < 4900) { var d = Math.sqrt(d2) || 1, f = (1 - d2 / 4900) * 1600 * dt; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (phase !== "blast") { if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
  }
  draw();
  if (phase === "blast" && fade <= 0) { running = false; postMessage({ t: "done" }); return; }
  if (t > 60) { running = false; self.close(); return; } // the page never came back for it: don't run on forever
  tick();
}

function tick() {
  if (self.requestAnimationFrame) timer = self.requestAnimationFrame(step);
  else timer = setTimeout(function () { step(Date.now()); }, 16);
}

self.onmessage = function (e) {
  var m = e.data;
  if (!m) return;
  if (m.t === "init") {
    if (running) return;
    W = m.w; H = m.h; CX = W / 2; CY = H * 0.44; word = m.word || ""; fontUrl = m.font || "";
    haloCol = m.colA || haloCol;
    coreA = lighten(m.colA, 0.3) || coreA;
    coreB = lighten(m.colB, 0.3) || coreB;
    var cv = m.canvas;
    cv.width = Math.round(W * m.dpr); cv.height = Math.round(H * m.dpr);
    ctx = cv.getContext("2d", { alpha: true });
    if (!ctx) return;
    ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
    P = makeDots(m.cap || 1500);
    running = true; last = (self.performance || Date).now();
    tick();      // the dots float from this moment
    trace();     // their places in the name follow
  } else if (m.t === "progress") want = m.p;
  else if (m.t === "hold") { if (phase === "drift") { phase = "hold"; held = 0; } }
  else if (m.t === "blast") {
    if (phase === "blast") return;
    phase = "blast";
    for (var i = 0; i < P.length; i++) {
      var p = P[i], dx = p.x - CX, dy = p.y - CY, d = Math.sqrt(dx * dx + dy * dy) || 1, s = rnd(260, 820);
      p.vx = (dx / d) * s; p.vy = (dy / d) * s - 80;
    }
  } else if (m.t === "mouse") { mx = m.x; my = m.y; mouseOn = m.on; }
  else if (m.t === "stop") { running = false; self.close(); }
};
