/**
 * Load-shedding mode's dark (lib/power.ts), downloaded only when a cut or a surge reaches this page (PowerCut.tsx loads it).
 * One fixed canvas paints the darkness over the cut parts of the screen (the whole screen, or only the cut sections, with the IPS section
 * left lit) and wipes it away around every light: the visitor's own (candle, hurricane lantern, kupi bati, phone torch, charger light,
 * matchbox, firefly jar), the candles they left on cards, other visitors in the dark, fireflies, and Mini Shourobh's lantern.
 * Everything lives in <body>, outside React. Lights are materials (flame, glass, brass, the tray's wood), the same in every theme.
 * It sleeps (no frames) once the lights are back. Slow devices (html.lite) and reduced motion get no flicker, soot, swing or fireflies.
 */
import { lightOf, linesOf, POWER_REACTS, type LightKey, type PowerCfg } from "@/lib/power";
import { avTag } from "@/lib/avUrl";

export type FxState = {
  dark: boolean; global: boolean; secs: string[]; ips: string; gen: boolean; surgeAt: number;
  cfg: PowerCfg; own: boolean; others: { city: string; light: string; name?: string; av?: string }[]; battery: number | null; onHome: boolean;
};
export type FxHooks = {
  say: (text: string, dark?: boolean) => void;
  onLight: (k: LightKey) => void;
  onIps: () => void;
  onBack: () => void;
  onReact: (e: string) => void;
  onStat: (k: "cuts" | "matches" | "flies" | "candle") => void;
};

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const SVGS: Record<LightKey, [number, number, string]> = {
  candle: [15, 16, `<svg width="30" height="80" viewBox="0 0 30 80"><g class="pwr-flame"><path d="M15 2 C22 12 22 19 15 27 C8 19 8 12 15 2Z" fill="#ffc14d"/><path d="M15 11 C18 16 18 20 15 24 C12 20 12 16 15 11Z" fill="#fff5c9"/></g><line x1="15" y1="25" x2="15" y2="31" stroke="#2a2a2a" stroke-width="1.6"/><rect class="pwr-wax" x="8" y="30" width="14" height="46" rx="2" fill="#f3ead3" stroke="#cbbf9c"/></svg>`],
  lantern: [25, 4, `<svg width="50" height="80" viewBox="0 0 50 80"><g class="pwr-swing"><path d="M15 14 Q25 -6 35 14" fill="none" stroke="#2b2b2b" stroke-width="2.5"/><rect x="12" y="12" width="26" height="6" rx="2" fill="#7a2f22"/><rect x="14" y="18" width="22" height="34" rx="9" fill="rgba(255,214,120,.6)" stroke="#5c4a2a" stroke-width="2"/><ellipse class="pwr-wick" cx="25" cy="36" rx="4" ry="7" fill="#ffe08a"/><line x1="16" y1="20" x2="16" y2="50" stroke="#5c4a2a" stroke-width="2"/><line x1="34" y1="20" x2="34" y2="50" stroke="#5c4a2a" stroke-width="2"/><rect x="11" y="52" width="28" height="10" rx="3" fill="#7a2f22"/><circle cx="36" cy="57" r="2.5" fill="#c8a04a"/></g></svg>`],
  kupi: [18, 12, `<svg width="36" height="46" viewBox="0 0 36 46"><g class="pwr-flame"><path d="M18 2 C24 10 24 16 18 21 C12 16 12 10 18 2Z" fill="#ff9f3d"/><path d="M18 9 C20 13 20 16 18 18 C16 16 16 13 18 9Z" fill="#ffe3a3"/></g><rect x="16.5" y="20" width="3" height="5" fill="#3a3a3a"/><rect x="6" y="23" width="24" height="3" rx="1.5" fill="#6d7278"/><path d="M8 26 H28 L26 41 Q18 45 10 41Z" fill="#8a8f96" stroke="#55595e"/></svg>`],
  torch: [-20, -26, `<svg width="34" height="60" viewBox="0 0 34 60"><rect x="2" y="2" width="30" height="56" rx="6" fill="#20262b" stroke="#596068" stroke-width="2"/><circle cx="10" cy="10" r="3.5" fill="#fffbe0"/><rect x="6" y="20" width="22" height="30" rx="2" fill="#2e3a44"/><rect class="pwr-bt" x="9" y="44" width="16" height="3" fill="#7be495"/></svg>`],
  charger: [55, 15, `<svg width="110" height="30" viewBox="0 0 110 30"><rect x="2" y="6" width="106" height="18" rx="9" fill="#e9eef2" stroke="#9aa3ab" stroke-width="2"/><rect class="pwr-tube" x="10" y="10" width="90" height="10" rx="5" fill="#f7fbff"/><circle class="pwr-led" cx="98" cy="15" r="2.5" fill="#4ade80"/></svg>`],
  match: [10, 11, `<svg width="20" height="72" viewBox="0 0 20 72"><g class="pwr-flame"><path d="M10 2 C16 9 16 15 10 19 C4 15 4 9 10 2Z" fill="#ffcf5a"/><path d="M10 8 C12 11 12 14 10 16 C8 14 8 11 10 8Z" fill="#fff5c9"/></g><circle cx="10" cy="20" r="3.6" fill="#b3261e"/><rect x="8.5" y="22" width="3" height="48" fill="#e7c48a"/></svg>`],
  jar: [22, 32, `<svg width="44" height="58" viewBox="0 0 44 58"><rect x="10" y="2" width="24" height="7" rx="2" fill="#8a6b3a"/><path d="M8 10 H36 Q40 12 40 18 V48 Q40 55 34 55 H10 Q4 55 4 48 V18 Q4 12 8 10Z" fill="rgba(190,230,210,.16)" stroke="rgba(220,255,235,.75)" stroke-width="2"/><g class="pwr-dots"></g></svg>`],
};
const PIN_SVG = `<svg width="22" height="54" viewBox="0 0 30 74"><g class="pwr-flame"><path d="M15 2 C22 12 22 19 15 27 C8 19 8 12 15 2Z" fill="#ffc14d"/><path d="M15 11 C18 16 18 20 15 24 C12 20 12 16 15 11Z" fill="#fff5c9"/></g><line x1="15" y1="25" x2="15" y2="31" stroke="#2a2a2a" stroke-width="1.6"/><rect class="pwr-wax" x="8" y="30" width="14" height="42" rx="2" fill="#f3ead3" stroke="#cbbf9c"/></svg>`;
const LINES: Record<LightKey, string> = {
  candle: "A candle? Classic. Don't run with it! 🕯️", lantern: "Hurricane lantern! Fancy 🏮", kupi: "Kupi bati? Old school! 🪔",
  torch: "Torch on. Watch your battery! 🔦", charger: "The charger light! Every home has one 💡", match: "Careful with those matches 🔥", jar: "Catch the fireflies! Jonaki ✨",
};

type Light = { x: number; y: number; r: number; s: number; c: string; sx?: number; hard?: boolean; fly?: boolean };
type Rect = { x: number; y: number; w: number; h: number };

export function mountPower(hooks: FxHooks) {
  const html = document.documentElement, body = document.body;
  const calm = () => html.classList.contains("lite") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement = body) => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };

  const cv = el("canvas", "pwr-dark"), ctx = cv.getContext("2d")!;
  const held = el("div", "pwr-held"); held.hidden = true;
  const ghostBox = el("div", "pwr-ghosts");
  const pins = el("div", "pwr-pins");
  const mosq = el("div", "pwr-mosq"); mosq.textContent = "🦟"; mosq.hidden = true;
  const tray = el("div", "pwr-tray"); tray.hidden = true; tray.setAttribute("role", "group"); tray.setAttribute("aria-label", "Pick a light");
  tray.innerHTML = `<div class="pwr-tray-h"><b>Load shedding</b><span class="pwr-cause"></span><button type="button" class="pwr-min" aria-expanded="true">Hide ▾</button></div><div class="pwr-row pwr-lights"></div><div class="pwr-info"></div><div class="pwr-row pwr-reacts"></div><div class="pwr-row pwr-acts"><button type="button" class="pwr-b pwr-ips">I have IPS 🔋</button><button type="button" class="pwr-b pwr-back" hidden>⚡ Current eshe gese</button><button type="button" class="pwr-b pwr-hum" hidden>🔈 Generator sound</button></div>`;
  if (document.querySelector(".site.has-bbar")) tray.classList.add("bb");
  // the visitor can tuck the tray away (their light stays in hand) and bring it back; remembered for the visit
  let small = false;
  try { small = sessionStorage.getItem("lc_pw_tray") === "min"; } catch { /* */ }
  const setSmall = (v: boolean) => {
    small = v; tray.classList.toggle("min", v);
    const b = tray.querySelector(".pwr-min") as HTMLButtonElement;
    b.textContent = v ? "💡 Show lights ▴" : "Hide ▾"; b.setAttribute("aria-expanded", String(!v));
    try { sessionStorage.setItem("lc_pw_tray", v ? "min" : "open"); } catch { /* */ }
  }; // the phone's bottom bar: sit above it
  const $ = (s: string) => tray.querySelector(s) as HTMLElement;
  setSmall(small);

  let S: FxState | null = null, light: LightKey = "candle", heldSvg: SVGSVGElement | null = null;
  const parts: Record<string, SVGElement | null> = {};
  // the visitor's own lights, kept for the visit
  let candleLife = 1, candleOut = false, fastT = 0, lanternK = 1, charge = 1, matches = 10, matchUntil = 0, jar = 0, placing = false;
  let lAng = 0, lVel = 0;
  try { const m = Number(sessionStorage.getItem("lc_pw_matches")); if (m >= 0 && sessionStorage.getItem("lc_pw_matches") !== null) matches = m; } catch { /* */ }
  const P = { x: innerWidth / 2, y: innerHeight * .55, px: -1, py: -1, vx: 0, sp: 0 };
  const placed: { el: HTMLElement; life: number; flame: SVGElement | null; wax: SVGElement | null; seed: number }[] = [];
  const flies: { x: number; y: number; tx: number; ty: number; t: number }[] = [];
  const soot: { x: number; y: number; vx: number; vy: number; a: number }[] = [];
  const ghosts: { el: HTMLElement; x: number; y: number; tx: number; ty: number; t: number; c: string; key: string }[] = [];
  const mz = { x: 0, y: 0, tx: 0, ty: 0, t: 0 };
  let A = 0, flick: { s: number; e: number; on: boolean } | null = null, wasDark = false, raf = 0, last = performance.now(), infoKey = "", lastHeld = "";
  let audio: AudioContext | null = null, hum: OscillatorNode | null = null, humOn = false;

  // ----- the tray -----
  function setLight(k: LightKey, quiet = false) {
    if (!S || !S.cfg.tray.includes(k)) return;
    light = k; placing = false;
    const [ax, ay, svg] = SVGS[k];
    held.innerHTML = svg; heldSvg = held.firstElementChild as SVGSVGElement; heldSvg.style.transform = `translate(${-ax}px,${-ay}px)`;
    for (const n of ["flame", "wax", "swing", "dots", "tube", "led", "bt", "wick"]) parts[n] = heldSvg.querySelector(".pwr-" + n);
    if (k === "match") matchUntil = 0;
    if (k === "jar") dots();
    renderTray();
    if (!quiet) { hooks.onLight(k); hooks.say(LINES[k], true); }
    try { sessionStorage.setItem("lc_pw_light", k); } catch { /* */ }
  }
  function renderTray() {
    if (!S) return;
    $(".pwr-lights").innerHTML = S.cfg.tray.map((k) => { const [, e, n] = lightOf(k); return `<button type="button" class="pwr-b${k === light ? " on" : ""}" data-k="${k}" aria-pressed="${k === light}">${e} ${n}</button>`; }).join("");
    $(".pwr-reacts").innerHTML = S.cfg.react ? POWER_REACTS.map((e) => `<button type="button" class="pwr-r" data-r="${e}" aria-label="React ${e}">${e}</button>`).join("") : "";
    $(".pwr-reacts").hidden = !S.cfg.react;
    ($(".pwr-back") as HTMLButtonElement).hidden = !S.own;
    ($(".pwr-hum") as HTMLButtonElement).hidden = !S.gen;
    $(".pwr-hum").textContent = humOn ? "🔊 Generator sound" : "🔈 Generator sound";
    infoKey = "";
  }
  function info() {
    let s = "";
    if (light === "candle") s = candleOut || candleLife <= 0 ? `Out! <button type="button" class="pwr-b" data-a="relight">Light a new candle</button>`
      : `Burns ${Math.max(1, Math.ceil(candleLife * (S?.cfg.candleMin ?? 30)))} more min · <button type="button" class="pwr-b${placing ? " on" : ""}" data-a="place">📍 ${placing ? "Click where it goes" : "Leave one on a card"}</button> ${placed.length}/5`;
    else if (light === "lantern") s = `Brightness <button type="button" class="pwr-b" data-a="dim">−</button> ${Math.round(lanternK * 100)}% <button type="button" class="pwr-b" data-a="bright">+</button>`;
    else if (light === "kupi") s = "Smoky! Move it around and watch the soot.";
    else if (light === "torch") s = S?.battery == null ? "Torch on." : `Battery ${Math.round(S.battery * 100)}%${S.battery < .15 ? " · Battery low!" : ""}`;
    else if (light === "charger") s = `Charge <span class="pwr-meter"><i style="width:${Math.round(charge * 100)}%"></i></span> ${Math.round(charge * 100)}%`;
    else if (light === "match") s = performance.now() < matchUntil ? `Burning… ${matches} left` : matches > 0 ? `<button type="button" class="pwr-b" data-a="strike">🔥 Strike a match</button> ${matches} left` : "The box is empty. Pick another light.";
    else if (light === "jar") s = `${jar} firefl${jar === 1 ? "y" : "ies"} in the jar · tap a firefly to catch it`;
    if (s !== infoKey) { infoKey = s; $(".pwr-info").innerHTML = s; }
  }
  tray.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement).closest("button"); if (!t) return;
    if (t.dataset.k) setLight(t.dataset.k as LightKey);
    else if (t.dataset.r) { hooks.onReact(t.dataset.r); floatUp(t.dataset.r, t); }
    else if (t.dataset.a === "relight") { candleOut = false; candleLife = 1; fastT = 0; hooks.say("Lit again 🕯️", true); }
    else if (t.dataset.a === "place") { placing = !placing; }
    else if (t.dataset.a === "dim") lanternK = clamp(lanternK - .15, .55, 1.6);
    else if (t.dataset.a === "bright") lanternK = clamp(lanternK + .15, .55, 1.6);
    else if (t.dataset.a === "strike") strike();
    else if (t.classList.contains("pwr-ips")) hooks.onIps();
    else if (t.classList.contains("pwr-back")) hooks.onBack();
    else if (t.classList.contains("pwr-hum")) { humOn = !humOn; renderTray(); }
    else if (t.classList.contains("pwr-min")) setSmall(!small);
    infoKey = "";
  });
  function strike() {
    if (matches <= 0 || performance.now() < matchUntil) return;
    matches--; matchUntil = performance.now() + 10000; hooks.onStat("matches");
    try { sessionStorage.setItem("lc_pw_matches", String(matches)); } catch { /* */ }
  }
  function floatUp(text: string, from: HTMLElement) {
    if (calm()) return;
    const r = from.getBoundingClientRect(), f = el("div", "pwr-float"); f.textContent = text;
    f.style.left = r.left + r.width / 2 + "px"; f.style.top = r.top + "px";
    f.addEventListener("animationend", () => f.remove());
  }
  function dots() {
    const g = parts.dots; if (!g) return; let h = "";
    for (let i = 0; i < jar; i++) h += `<circle cx="${10 + (i * 7.3) % 24}" cy="${22 + (i * 11.7) % 28}" r="2.6" fill="#e8ff8a" class="pwr-tw" style="animation-delay:${(i % 4) * .3}s"/>`;
    g.innerHTML = h;
  }
  function ouch() {
    const o = el("div", "pwr-ouch"); o.textContent = "Ouch! 🔥"; o.style.left = P.x + "px"; o.style.top = P.y - 30 + "px";
    o.addEventListener("animationend", () => o.remove()); setTimeout(() => o.remove(), 1600);
    hooks.say(matches ? "Deshlai ache? Strike another! 🔥" : "No matches left. Deshlai ache? 😅", true);
  }

  // ----- pointer: the light follows the mouse or the finger -----
  // A mouse moves it directly. A finger picks it up instead: a touch on the light (.pwr-grab, touch-action: none, so the page
  // doesn't scroll) drags it, gliding on real time to just above the finger so the finger doesn't cover it; a touch anywhere
  // else scrolls the page as usual and leaves the light where it is. A tap on the light without moving passes to what's under it.
  const T = { x: P.x, y: P.y };
  const move = (e: PointerEvent) => { if (e.pointerType === "touch") return; P.x = T.x = e.clientX; P.y = T.y = e.clientY; };
  document.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerdown", move, { passive: true });
  const touchy = matchMedia("(pointer: coarse)").matches;
  const grab = el("div", "pwr-grab"); grab.hidden = true; grab.setAttribute("aria-hidden", "true");
  let tipSeen = false; try { tipSeen = sessionStorage.getItem("lc_pw_grab") === "1"; } catch { /* */ }
  if (!tipSeen) grab.innerHTML = `<span class="pwr-grab-tip">✋ Hold &amp; drag the light</span>`;
  const LIFT = 58;
  let dragId = -1, sx = 0, sy = 0, moved = false;
  const fit = (x: number, y: number) => { T.x = clamp(x, 8, innerWidth - 8); T.y = clamp(y, 8, innerHeight - 8); };
  grab.addEventListener("pointerdown", (e) => {
    if (dragId !== -1) return;
    dragId = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    try { grab.setPointerCapture(e.pointerId); } catch { /* */ }
    grab.classList.add("on");
  });
  grab.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dragId) return;
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) {
      moved = true;
      if (!tipSeen) { tipSeen = true; grab.querySelector(".pwr-grab-tip")?.remove(); try { sessionStorage.setItem("lc_pw_grab", "1"); } catch { /* */ } }
    }
    if (moved) fit(e.clientX, e.clientY - LIFT);
  });
  const drop = (e: PointerEvent) => {
    if (e.pointerId !== dragId) return;
    dragId = -1; grab.classList.remove("on");
    if (moved || e.type !== "pointerup") return;
    // a plain tap: hand it to what's under the light
    grab.hidden = true;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    grab.hidden = false;
    under?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
  };
  grab.addEventListener("pointerup", drop);
  grab.addEventListener("pointercancel", drop);
  // a click that leaves a candle or catches a firefly doesn't also open what's under it
  const onClick = (e: MouseEvent) => {
    if (!S?.dark || tray.contains(e.target as Node)) return;
    if (light === "candle" && placing) {
      e.preventDefault(); e.stopPropagation(); placing = false;
      const d = el("div", "pwr-pin", pins); d.innerHTML = PIN_SVG;
      d.style.left = e.clientX + scrollX + "px"; d.style.top = e.clientY + scrollY + "px";
      placed.push({ el: d, life: 1, flame: d.querySelector(".pwr-flame"), wax: d.querySelector(".pwr-wax"), seed: Math.random() * 9 });
      if (placed.length > 5) placed.shift()!.el.remove();
      hooks.onStat("candle"); hooks.say(pick(["Nice, now that card can be read 🕯️", "A little candle on the card. Cosy."]), true);
      return;
    }
    if (light === "jar") {
      let best = -1, bd = 36;
      flies.forEach((f, i) => { const dd = Math.hypot(f.x - e.clientX, f.y - e.clientY); if (dd < bd) { bd = dd; best = i; } });
      if (best >= 0) { e.preventDefault(); e.stopPropagation(); flies.splice(best, 1); if (jar < 12) jar++; hooks.onStat("flies"); dots(); }
    }
  };
  document.addEventListener("click", onClick, true);

  // ----- darkness -----
  function flickA(p: number, on: boolean) {
    if (on) return p < .15 ? 1 : p < .28 ? .05 : p < .4 ? .9 : p < .52 ? 0 : p < .64 ? .7 : 0;
    return p < .2 ? .9 : p < .38 ? .1 : p < .55 ? 1 : p < .7 ? .25 : 1;
  }
  function regions(): Rect[] {
    if (!S) return [];
    const W = innerWidth, H = innerHeight;
    if (S.global || (performance.now() < surgeEnd && !S.dark)) return [{ x: 0, y: 0, w: W, h: H }];
    const out: Rect[] = [];
    for (const k of S.secs) {
      const e = document.getElementById(k); if (!e) continue;
      const b = e.getBoundingClientRect(); if (b.bottom < 0 || b.top > H) continue;
      out.push({ x: 0, y: b.top, w: W, h: b.height });
    }
    return out;
  }
  function ipsRect(): Rect | null {
    if (!S?.ips || !S.global || !S.onHome) return null;
    const e = document.getElementById(S.ips); if (!e) return null;
    const b = e.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return null;
    return { x: 0, y: b.top, w: innerWidth, h: b.height };
  }
  let surgeEnd = 0, surgeSeen = 0;
  function resize() { cv.width = innerWidth; cv.height = innerHeight; } // one pixel per CSS pixel is plenty for soft darkness
  addEventListener("resize", resize); resize();

  function frame(t: number) {
    raf = 0;
    if (!S) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const lite = calm(), dark = S.dark;
    if (dark !== wasDark) { if (!lite) flick = { s: t, e: t + (dark ? 380 : 760), on: !dark }; wasDark = dark; }
    let a: number;
    if (flick && t < flick.e) a = flickA((t - flick.s) / (flick.e - flick.s), flick.on);
    else { flick = null; A += ((dark ? 1 : 0) - A) * Math.min(1, dt * 10); a = A; }
    if (t < surgeEnd) { const n = Math.floor(t / 65), f = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; a = f > .55 ? .88 : f > .4 ? .3 : 0; }
    const rs = regions(), ips = ipsRect();

    // velocity
    if (P.px >= 0) { const vx = (P.x - P.px) / Math.max(dt, .001), vy = (P.y - P.py) / Math.max(dt, .001); P.vx += (vx - P.vx) * Math.min(1, dt * 12); P.sp += (Math.hypot(vx, vy) - P.sp) * Math.min(1, dt * 12); }
    P.px = P.x; P.py = P.y;

    const L: Light[] = [];
    const show = dark && S.cfg.tray.includes(light);
    held.hidden = !show;
    // live cursors (cursorsEngine.ts) send this light to the others on the page
    const me = (window as unknown as { __lcLight?: { x: number; y: number; light: string; on: boolean } });
    const ml = me.__lcLight ??= { x: 0, y: 0, light: "", on: false };
    ml.x = P.x; ml.y = P.y; ml.light = light; ml.on = show;
    grab.hidden = !show || !touchy;
    // glide toward where the finger wants it (real time, so it's the same on a slow phone)
    if (T.x !== P.x || T.y !== P.y) {
      const k = 1 - Math.exp(-dt * 26);
      P.x += (T.x - P.x) * k; P.y += (T.y - P.y) * k;
      if (Math.abs(T.x - P.x) < .3 && Math.abs(T.y - P.y) < .3) { P.x = T.x; P.y = T.y; }
    }
    tray.hidden = !dark || !S.cfg.trayOn;
    mosq.hidden = !dark || lite;
    const jit = lite ? 0 : (Math.sin(t / 47) + Math.sin(t / 23) * .6) * 3;
    if (show) {
      held.style.transform = `translate(${P.x}px,${P.y}px)`;
      if (touchy) grab.style.transform = `translate(${P.x}px,${P.y}px)`;
      const pp = parts;
      if (light === "candle") {
        const alive = !candleOut && candleLife > 0;
        if (alive) {
          candleLife -= dt / (S.cfg.candleMin * 60);
          if (!lite && P.sp > 2600) fastT += dt; else fastT = Math.max(0, fastT - dt);
          if (fastT > .25) { candleOut = true; hooks.say("Whoa, too fast! It blew out 💨", true); }
          if (candleLife <= 0) { candleLife = 0; hooks.say("Candle finished. Deshlai ache? 🕯️", true); }
          L.push({ x: P.x, y: P.y, r: (110 + jit * 2) * (.65 + .35 * candleLife), s: .97, c: "255,170,70" });
        }
        if (pp.flame) { (pp.flame as SVGElement).style.display = alive ? "" : "none"; pp.flame.setAttribute("transform", `rotate(${lite ? 0 : clamp(-P.vx * .03, -45, 45)} 15 27)`); }
        if (pp.wax) { const h = 46 * clamp(candleLife, .08, 1); pp.wax.setAttribute("height", String(h)); pp.wax.setAttribute("y", String(76 - h)); }
      } else if (light === "lantern") {
        const target = lite ? 0 : clamp(-P.vx * .02, -38, 38);
        lVel += ((target - lAng) * 40 - lVel * 3.2) * dt; lAng += lVel * dt;
        pp.swing?.setAttribute("transform", `rotate(${lAng} 25 4)`);
        pp.wick?.setAttribute("ry", String(5 + lanternK * 2.5));
        const th = lAng * Math.PI / 180;
        L.push({ x: P.x - 32 * Math.sin(th), y: P.y + 32 * Math.cos(th), r: 200 * lanternK + jit, s: .98, c: "255,200,110" });
      } else if (light === "kupi") {
        L.push({ x: P.x, y: P.y, r: 85 + jit * 2, s: .9, c: "255,140,50" });
        pp.flame?.setAttribute("transform", `rotate(${lite ? 0 : clamp(-P.vx * .025, -35, 35)} 18 21)`);
        if (!lite && P.sp > 30 && soot.length < 40 && Math.random() < dt * 18) soot.push({ x: P.x + rnd(-3, 3), y: P.y - 12, vx: rnd(-10, 10), vy: rnd(-40, -22), a: .55 });
      } else if (light === "torch") {
        const b = S.battery ?? 1, low = b < .15, fl = low && !lite && Math.sin(t / 37) > .3;
        L.push({ x: P.x, y: P.y, r: 60 + 150 * b, s: fl ? .55 : .99, c: "230,242,255", hard: true });
        if (pp.bt) { pp.bt.setAttribute("width", String(16 * b)); pp.bt.setAttribute("fill", low ? "#ff6b5b" : "#7be495"); }
      } else if (light === "charger") {
        charge = Math.max(0, charge - dt / (S.cfg.candleMin * 120));
        L.push({ x: P.x, y: P.y, r: 105 * (.35 + .65 * charge), s: .96 * (.35 + .65 * charge), c: "225,240,255", sx: 2.3 });
        pp.tube?.setAttribute("fill", `rgba(247,251,255,${.35 + .65 * charge})`);
        pp.led?.setAttribute("fill", charge < .2 ? "#ff6b5b" : "#4ade80");
      } else if (light === "match") {
        const lit = t < matchUntil;
        if (pp.flame) (pp.flame as SVGElement).style.display = lit ? "" : "none";
        if (lit) { const left = (matchUntil - t) / 10000; L.push({ x: P.x, y: P.y, r: 45 + 75 * left + jit * 2, s: .95, c: "255,180,80" }); pp.flame?.setAttribute("transform", `scale(${.7 + .3 * left})`); }
        else if (matchUntil) { matchUntil = 0; ouch(); }
      } else if (light === "jar") {
        L.push({ x: P.x, y: P.y, r: 30 + 15 * jar, s: .5 + .04 * jar, c: "200,255,120" });
      }
    }
    if (!dark && charge < 1) charge = Math.min(1, charge + dt / 30);

    // candles left on cards
    for (let i = placed.length - 1; i >= 0; i--) {
      const p = placed[i]; p.life -= dt / (S.cfg.candleMin * 60);
      if (p.life <= 0 || !dark) { if (!dark) { p.el.remove(); placed.splice(i, 1); continue; } p.el.remove(); placed.splice(i, 1); continue; }
      const b = p.el.getBoundingClientRect();
      L.push({ x: b.left + 11, y: b.top + 14, r: 90 * (.55 + .45 * p.life) + (lite ? 0 : Math.sin(t / 50 + p.seed) * 3), s: .92, c: "255,170,70" });
      const h = 42 * clamp(p.life, .1, 1); p.wax?.setAttribute("height", String(h)); p.wax?.setAttribute("y", String(72 - h));
    }

    // fireflies, while the jar is in hand
    if (dark && light === "jar" && !lite) {
      if (flies.length < 10 && Math.random() < dt * 2) flies.push({ x: rnd(20, innerWidth - 20), y: rnd(80, innerHeight - 80), tx: 0, ty: 0, t: 0 });
      for (const f of flies) {
        f.t -= dt; if (f.t <= 0) { f.tx = clamp(f.x + rnd(-90, 90), 10, innerWidth - 10); f.ty = clamp(f.y + rnd(-70, 70), 60, innerHeight - 40); f.t = rnd(1, 2.5); }
        f.x += (f.tx - f.x) * dt * 1.2; f.y += (f.ty - f.y) * dt * 1.2;
        L.push({ x: f.x, y: f.y, r: 20, s: .6 + .3 * Math.sin(t / 200 + f.x), c: "210,255,120", fly: true });
      }
    } else flies.length = 0;

    // other visitors in the dark. With live cursors running (cursorsEngine.ts, `window.__lcRemotes`) their lights are where they really are;
    // without, who they are is real (city and light) and where their light wanders is made up.
    const real = (window as unknown as { __lcRemotes?: { k: string; x: number; y: number; light: string; label: string; av?: string }[] }).__lcRemotes;
    const want: { key: string; light: string; label: string; av?: string; x?: number; y?: number }[] = !dark || !S.cfg.others ? []
      : real ? real.slice(0, 8).map((r) => ({ key: "r" + r.k, light: r.light, label: r.label, av: r.av, x: r.x, y: r.y }))
      : S.others.slice(0, 3).map((o, j) => ({ key: `${j}${o.city}${o.light}${o.name ?? ""}`, light: o.light, av: o.av, label: `${lightOf((S!.cfg.tray as string[]).includes(o.light) ? o.light : "candle")[1]} ${o.name || "Someone"} in ${o.city}` }));
    for (let i = ghosts.length - 1; i >= 0; i--) if (!want.some((o) => o.key === ghosts[i].key)) { ghosts[i].el.remove(); ghosts.splice(i, 1); }
    for (const o of want) {
      const lk = (S!.cfg.tray as string[]).includes(o.light) ? (o.light as LightKey) : "candle";
      const c = lk === "torch" || lk === "charger" ? "230,242,255" : "255,175,80";
      const known = ghosts.find((g) => g.key === o.key);
      if (known) { if (o.x !== undefined) { known.tx = o.x; known.ty = o.y!; known.t = 1e9; known.c = c; } continue; }
      const g = el("div", "pwr-ghost", ghostBox); g.innerHTML = avTag(o.av); g.append(o.label);
      if (o.x !== undefined) ghosts.push({ el: g, key: o.key, x: o.x, y: o.y!, tx: o.x, ty: o.y!, t: 1e9, c });
      else ghosts.push({ el: g, key: o.key, x: rnd(60, innerWidth - 60), y: rnd(120, innerHeight - 160), tx: 0, ty: 0, t: 0, c });
    }
    for (const g of ghosts) {
      g.t -= dt; if (g.t <= 0) { g.tx = rnd(40, innerWidth - 40); g.ty = rnd(100, innerHeight - 160); g.t = rnd(2.5, 5); }
      if (g.t > 1e8) { g.x = g.tx; g.y = g.ty; } // a real visitor's light: liveCursors already glides it
      else if (!lite) { g.x += (g.tx - g.x) * dt * .6; g.y += (g.ty - g.y) * dt * .6; }
      g.el.style.transform = `translate(${g.x}px,${g.y}px) translate(-50%,24px)`;
      L.push({ x: g.x, y: g.y, r: 80 + jit, s: .6, c: g.c });
    }

    // Mini Shourobh's lantern, and the mosquito
    if (dark) {
      const m = document.querySelector(".mz-layer .mz") as HTMLElement | null;
      if (m && m.offsetParent !== null) { const b = m.getBoundingClientRect(); if (b.width) L.push({ x: b.left + b.width * .3, y: b.top + b.height * .6, r: 95 + jit, s: .85, c: "255,200,110" }); }
      if (!lite) {
        mz.t -= dt; if (mz.t <= 0) { mz.tx = rnd(40, innerWidth - 40); mz.ty = rnd(90, innerHeight - 90); mz.t = rnd(.6, 1.6); }
        mz.x += (mz.tx - mz.x) * dt * 2.2; mz.y += (mz.ty - mz.y) * dt * 2.2;
        mosq.style.transform = `translate(${mz.x + Math.sin(t / 60) * 6}px,${mz.y + Math.cos(t / 47) * 5}px)`;
      }
    }
    for (let i = soot.length - 1; i >= 0; i--) { const s = soot[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.a -= dt * .35; if (s.a <= 0) soot.splice(i, 1); }

    // generator hum, only after the visitor asked for it
    if (S.gen && dark && humOn) humStart(); else humStop();

    // paint
    const W = cv.width, H = cv.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    if (a > .01 && rs.length) {
      ctx.fillStyle = S.gen ? `rgba(26,17,6,${a * .74})` : `rgba(3,5,9,${a * .955})`;
      for (const r of rs) ctx.fillRect(r.x, r.y, r.w, r.h);
      if (ips) ctx.clearRect(ips.x, ips.y, ips.w, ips.h);
      if (dark && L.length) {
        ctx.globalCompositeOperation = "destination-out";
        for (const l of L) {
          ctx.save(); ctx.translate(l.x, l.y); if (l.sx) ctx.scale(l.sx, 1);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, l.r);
          if (l.hard) { g.addColorStop(0, `rgba(0,0,0,${l.s})`); g.addColorStop(.78, `rgba(0,0,0,${l.s * .9})`); }
          else { g.addColorStop(0, `rgba(0,0,0,${l.s})`); g.addColorStop(.45, `rgba(0,0,0,${l.s * .8})`); }
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, l.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.save(); ctx.beginPath(); for (const r of rs) ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
        for (const l of L) {
          ctx.save(); ctx.translate(l.x, l.y); if (l.sx) ctx.scale(l.sx, 1);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, l.r);
          g.addColorStop(0, `rgba(${l.c},${l.fly ? .55 : .14})`); g.addColorStop(l.fly ? .25 : 1, `rgba(${l.c},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, l.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        for (const s of soot) { ctx.fillStyle = `rgba(40,36,32,${s.a})`; ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        if (ips) ctx.clearRect(ips.x, ips.y, ips.w, ips.h);
      }
    }
    if (dark) info();

    // keep going while dark, flickering, surging or fading; otherwise sleep
    if (dark || (flick && t < flick.e) || t < surgeEnd || A > .01) raf = requestAnimationFrame(frame);
    else { ctx.clearRect(0, 0, W, H); held.hidden = true; grab.hidden = true; const ml = (window as unknown as { __lcLight?: { on: boolean } }).__lcLight; if (ml) ml.on = false; tray.hidden = true; mosq.hidden = true; }
  }
  function humStart() {
    if (hum) return;
    try {
      audio = audio || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain();
      o.type = "sawtooth"; o.frequency.value = 52; f.type = "lowpass"; f.frequency.value = 170; g.gain.value = .05;
      o.connect(f).connect(g).connect(audio.destination); o.start(); hum = o;
    } catch { humOn = false; }
  }
  function humStop() { if (hum) { try { hum.stop(); } catch { /* */ } hum = null; } }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  return {
    update(s: FxState) {
      const first = !S;
      const was = S?.dark ?? false;
      S = s;
      if (first) {
        let k = s.cfg.tray[0];
        try { const v = sessionStorage.getItem("lc_pw_light") as LightKey | null; if (v && s.cfg.tray.includes(v)) k = v; } catch { /* */ }
        let fresh = true; try { fresh = sessionStorage.getItem("lc_pw_matches") === null; } catch { /* */ }
        if (fresh) matches = s.cfg.matches;
        setLight(k, true);
      } else if (!s.cfg.tray.includes(light)) setLight(s.cfg.tray[0], true);
      else renderTray();
      const cause = s.own ? "Your own power cut" : s.global ? "The whole site" : "Some sections";
      $(".pwr-cause").textContent = cause;
      if (s.dark && !was) { hooks.onStat("cuts"); hooks.say(pick(linesOf(s.cfg.cutLines).length ? linesOf(s.cfg.cutLines) : ["Uh oh… current gelo? 🕯️"]), true); }
      if (!s.dark && was) hooks.say(pick(linesOf(s.cfg.backLines).length ? linesOf(s.cfg.backLines) : ["Current eshe gese! 🎉"]), false);
      if (s.surgeAt && s.surgeAt !== surgeSeen && Date.now() - s.surgeAt < 15000) { surgeSeen = s.surgeAt; if (!calm()) surgeEnd = performance.now() + 2000; }
      wake();
    },
    active: () => !!raf,
    destroy() {
      cancelAnimationFrame(raf); humStop();
      document.removeEventListener("pointermove", move); document.removeEventListener("pointerdown", move); document.removeEventListener("click", onClick, true);
      removeEventListener("resize", resize);
      [cv, held, grab, ghostBox, pins, mosq, tray].forEach((e) => e.remove());
    },
  };
}
export type PowerFx = ReturnType<typeof mountPower>;
