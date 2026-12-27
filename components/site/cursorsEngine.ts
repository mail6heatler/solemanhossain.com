// Live cursors (2026-11-30, the owner's ask): everyone on the same page sees everyone else's pointer, with their city, about 1.5 s behind
// and gliding. Loaded by LiveCursors.tsx once the page has settled. Talks to /api/cursors (see there for what's sent and kept).
//
// - A sample is where the pointer is on what it's over (a card by its link, a section by its id, the footer, else the page), so it lands
//   on the same thing on any screen. A mouse sends its pointer; a phone sends the middle of its screen (where it's reading); anyone holding
//   a load-shedding light (powerFx.ts, `window.__lcLight`) sends the light, with which light it is.
// - Sending: 10 samples a second are kept for 2.5 s; they go out every 0.8 s while someone else is on the page, every 5 s while alone,
//   never while the tab is hidden. Closing the page removes this visitor at once (sendBeacon).
// - Showing: each remote is played back on the server's clock less DELAY, interpolated between samples and eased (real time), placed from
//   measured boxes kept for 250 ms (measured outside animation frames) and moved by the page's scroll in between. Off screen, it waits at
//   the edge with an arrow. Phones show as a dot on the right edge. The other visitors holding lights go to powerFx (`window.__lcRemotes`),
//   which draws their real light in the dark in place of made-up wandering ones.
// - Everything is in one fixed layer inside `.site` (theme colours), pointer-events none except the "👀 N here · Hide mine" pill.
import type { CursorPt, CursorRemote, CursorView } from "@/lib/cursors";
import { lightOf } from "@/lib/power";
import { avTag } from "@/lib/avUrl";
import { pageY } from "./fx";

export type LiveRemote = { k: string; x: number; y: number; light: string; label: string; av?: string };
type W = { __lcLight?: { x: number; y: number; light: string; on: boolean }; __lcRemotes?: LiveRemote[] };

const DELAY = 1500, FAST = 800, SLOW = 5000, KEEP = 2500, EASE = 14;
const COLORS = ["var(--mint)", "var(--pop2)", "var(--pop3)", "var(--m, var(--mint))"];
const KEY_OK = /^(c:\/[^\s"'<>\\]{1,180}|s:[\w-]{1,80}|f|d)$/;
const ARROW = `<svg viewBox="0 0 22 26" width="20" height="24" aria-hidden="true"><path d="M2 2 L2 21 L7.4 16.3 L11 24.5 L14.6 22.9 L11.1 14.9 L18.6 14.6 Z" fill="var(--c)" stroke="var(--fg)" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

type Remote = {
  k: string; el: HTMLElement; tag: HTMLElement; pts: CursorPt[]; info: CursorRemote; c: number;
  x: number; y: number; has: boolean; edge: string; said: string;
};

const flag = (cc: string) => (/^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((ch) => 0x1f1a5 + ch.charCodeAt(0))) : "🌍");
let regionNames: Intl.DisplayNames | null = null;
const country = (cc: string) => { try { regionNames ??= new Intl.DisplayNames(["en"], { type: "region" }); return regionNames.of(cc) || "Abroad"; } catch { return "Abroad"; } };

export function startCursors({ id, nick }: { id: string; nick: string }) {
  const W = window as unknown as W;
  const phone = matchMedia("(pointer: coarse)").matches;
  const page = location.pathname;
  const site = document.querySelector(".site") as HTMLElement | null;
  if (!site || !id) return () => {};

  let hide = false;
  try { hide = localStorage.getItem("lc_cur_hide") === "1"; } catch { /* */ }

  // ----- the layer -----
  const layer = document.createElement("div"); layer.className = "lcr-layer"; layer.setAttribute("aria-hidden", "true");
  const pill = document.createElement("div"); pill.className = "lcr-pill"; pill.hidden = true;
  pill.innerHTML = `<span class="lcr-n"></span><button type="button" class="lcr-hide"></button>`;
  if (site.classList.contains("has-bbar")) pill.classList.add("bb");
  site.append(layer, pill);
  const pillN = pill.querySelector(".lcr-n") as HTMLElement, pillB = pill.querySelector(".lcr-hide") as HTMLButtonElement;
  const paintPill = (n: number) => {
    pill.hidden = n === 0;
    pillN.textContent = `👀 ${n} other${n === 1 ? "" : "s"} here`;
    pillB.textContent = hide ? "Show mine" : "Hide mine";
    pillB.title = hide ? "Let others see your pointer again" : "Others can see your pointer, name and city. Hide it";
  };
  pillB.addEventListener("click", () => {
    hide = !hide;
    try { localStorage.setItem("lc_cur_hide", hide ? "1" : "0"); } catch { /* */ }
    paintPill(remotes.size); void send();
  });

  // ----- my samples -----
  const mine: CursorPt[] = [];
  let px = -1, py = -1, pt: Element | null = null, moved = false, lastSy = -1, lastLight = "";
  const onMove = (e: PointerEvent) => { if (e.pointerType === "touch") return; px = e.clientX; py = e.clientY; pt = e.target as Element; moved = true; };
  document.addEventListener("pointermove", onMove, { passive: true });

  function anchorOf(x: number, y: number, t: Element | null): [string, number, number] {
    const el = t && t.isConnected && !layer.contains(t) ? t : document.elementFromPoint(x, y);
    if (el) {
      const card = el.closest(".scroll-wrap, .card-foot")?.parentElement;
      const href = card?.querySelector(":scope > .scroll-wrap a.card-link")?.getAttribute("href") ?? "";
      if (card && KEY_OK.test("c:" + href)) { const r = card.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return ["c:" + href, (x - r.left) / r.width, (y - r.top) / r.height]; }
      const sec = el.closest("section[id], #hero, footer") as HTMLElement | null;
      if (sec) {
        const key = sec.tagName === "FOOTER" ? "f" : "s:" + sec.id;
        const r = sec.getBoundingClientRect();
        if (KEY_OK.test(key) && r.width > 0 && r.height > 0) return [key, (x - r.left) / r.width, (y - r.top) / r.height];
      }
    }
    return ["d", x / innerWidth, (y + pageY()) / Math.max(1, document.documentElement.scrollHeight)];
  }
  const sample = () => {
    if (document.hidden || hide) return;
    const L = W.__lcLight;
    let x: number, y: number, t: Element | null = null;
    const sy = pageY();
    if (L?.on) { x = L.x; y = L.y; }
    else if (phone) { if (sy === lastSy && mine.length) return; x = innerWidth / 2; y = innerHeight * .45; }
    else {
      if (px < 0) return;
      if (!moved && sy === lastSy && mine.length && !lastLight) return;
      x = px; y = py; if (moved && sy === lastSy) t = pt;
    }
    moved = false; lastSy = sy; lastLight = L?.on ? L.light : "";
    const [k, rx, ry] = anchorOf(x, y, t);
    const now = Date.now();
    mine.push([now, k, rx, ry]);
    while (mine.length > 1 && now - mine[0][0] > KEEP) mine.shift();
  };
  const sampler = window.setInterval(sample, 100);

  // ----- talking to the server -----
  const remotes = new Map<string, Remote>();
  let serverOff = 0, timer = 0, dead = false, off = false, nextColor = 0;
  async function send() {
    if (off) return;
    const now = Date.now();
    // a pointer that hasn't moved is re-stamped, so the others keep it where it is
    if (mine.length) { const last = mine[mine.length - 1]; if (now - last[0] > KEEP - 400) { mine.length = 0; mine.push([now, last[1], last[2], last[3]]); } }
    const L = W.__lcLight;
    const body = { id, page, kind: phone ? "phone" : "mouse", now, pts: mine, light: L?.on ? L.light : "", hide };
    try {
      const r = await fetch("/api/cursors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const v = (await r.json()) as CursorView;
      if (dead || typeof v.now !== "number") return;
      if (!v.on) { off = true; clear(); return; }
      serverOff = v.now - Date.now();
      take(v.others);
    } catch { /* offline: keep what we had */ }
  }
  const loop = async () => {
    if (dead || off) return;
    if (!document.hidden) await send();
    timer = window.setTimeout(loop, remotes.size ? FAST : SLOW);
  };
  timer = window.setTimeout(loop, 300);
  const bye = () => { try { navigator.sendBeacon("/api/cursors", JSON.stringify({ id, gone: true })); } catch { /* */ } };
  addEventListener("pagehide", bye);

  function labelOf(i: CursorRemote) {
    const lt = i.light ? lightOf(i.light)[1] + " " : "";
    if (i.owner) return `${lt}${nick} 👑`;
    const who = i.name ? `${i.name} · ` : "";
    if (i.city === "Abroad") return `${lt}${who}${flag(i.cc)} ${i.cc ? country(i.cc) : "Abroad"}`;
    if (who) return `${lt}${who}${i.city}`;
    return `${lt}${i.kind === "phone" && !i.light ? "📱 " : ""}${i.city}`;
  }
  function take(list: CursorRemote[]) {
    const seen = new Set<string>();
    const cut = Date.now() + serverOff - 7000;
    for (const i of list) {
      seen.add(i.k);
      let r = remotes.get(i.k);
      if (!r) {
        const el = document.createElement("div"); el.className = "lcr";
        const c = nextColor++ % COLORS.length;
        el.style.setProperty("--c", COLORS[c]);
        el.innerHTML = `${ARROW}<span class="lcr-tag"></span>`;
        layer.append(el);
        r = { k: i.k, el, tag: el.querySelector(".lcr-tag") as HTMLElement, pts: [], info: i, c, x: 0, y: 0, has: false, edge: "", said: "" };
        remotes.set(i.k, r);
      }
      r.info = i;
      const last = r.pts.length ? r.pts[r.pts.length - 1][0] : -1;
      // a sample sent twice lands a few ms apart in the server's clock (the trip differs): keep it once
      for (const p of i.pts) {
        if (p[0] <= last) continue;
        if (r.pts.some((q) => q[1] === p[1] && q[2] === p[2] && q[3] === p[3] && Math.abs(q[0] - p[0]) < 600)) continue;
        r.pts.push(p);
      }
      while (r.pts.length > 2 && r.pts[1][0] < cut) r.pts.shift();
      // the avatar from their pass (the Terms box), then their name and city
      const lab = labelOf(i), face = avTag(i.av);
      if (r.said !== face + lab) { r.said = face + lab; r.tag.innerHTML = face; r.tag.append(lab); }
      r.el.classList.toggle("ph", i.kind === "phone" && !i.light);
      r.el.classList.toggle("own", i.owner);
      r.el.classList.toggle("lit", !!i.light);
    }
    for (const [k, r] of remotes) if (!seen.has(k)) { r.el.remove(); remotes.delete(k); }
    paintPill(remotes.size);
    if (remotes.size) { wake(); remeasure(); }
  }
  function clear() { for (const r of remotes.values()) r.el.remove(); remotes.clear(); W.__lcRemotes = undefined; paintPill(0); }

  // ----- where things are: boxes measured outside frames, every 250 ms -----
  type Box = { l: number; t: number; w: number; h: number; sy: number };
  const boxes = new Map<string, Box | null>();
  const find = (key: string): HTMLElement | null => {
    if (key === "f") return document.querySelector("footer");
    if (key.startsWith("s:")) return document.getElementById(key.slice(2));
    if (key.startsWith("c:")) {
      const href = key.slice(2);
      for (const a of document.querySelectorAll<HTMLAnchorElement>("a.card-link")) if (a.getAttribute("href") === href) return a.closest(".scroll-wrap")?.parentElement ?? null;
    }
    return null;
  };
  const measure = (key: string): Box | null => {
    if (key === "d") return { l: 0, t: -pageY(), w: innerWidth, h: document.documentElement.scrollHeight, sy: pageY() };
    const e = find(key); if (!e) return null;
    const b = e.getBoundingClientRect();
    return b.width || b.height ? { l: b.left, t: b.top, w: b.width, h: b.height, sy: pageY() } : null;
  };
  let mTimer = 0;
  function remeasure() {
    if (mTimer) return;
    mTimer = window.setTimeout(() => {
      mTimer = 0;
      const keys = new Set<string>();
      for (const r of remotes.values()) for (const p of r.pts) keys.add(p[1]);
      for (const k of [...boxes.keys()]) if (!keys.has(k)) boxes.delete(k);
      for (const k of keys) boxes.set(k, measure(k));
      if (remotes.size) remeasure();
    }, 250);
  }
  const at = (p: CursorPt): [number, number] | null => {
    let b = boxes.get(p[1]);
    if (b === undefined) { b = measure(p[1]); boxes.set(p[1], b); }
    if (!b) return null;
    const dy = pageY() - b.sy;
    return [b.l + p[2] * b.w, b.t - dy + p[3] * b.h];
  };

  // ----- drawing -----
  let raf = 0, lastT = performance.now();
  const out: LiveRemote[] = [];
  function frame(t: number) {
    raf = 0;
    const dt = Math.min(.1, (t - lastT) / 1000); lastT = t;
    const ts = Date.now() + serverOff - DELAY;
    const k = 1 - Math.exp(-dt * EASE);
    const W2 = innerWidth, H2 = innerHeight;
    out.length = 0;
    for (const r of remotes.values()) {
      const ps = r.pts; let target: [number, number] | null = null;
      if (ps.length) {
        let i = ps.length - 1; while (i > 0 && ps[i][0] > ts) i--;
        const a = ps[i], b = ps[i + 1];
        const pa = at(a);
        if (b && b[0] > a[0] && ts > a[0]) {
          const pb = at(b), f = Math.min(1, (ts - a[0]) / (b[0] - a[0]));
          target = pa && pb ? [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f] : pa ?? pb;
        } else target = pa;
      }
      if (!target) { r.el.hidden = true; r.has = false; continue; }
      let [x, y] = target;
      if (r.el.classList.contains("ph")) x = W2 - 16;
      if (!r.has) { r.x = x; r.y = y; r.has = true; } else { r.x += (x - r.x) * k; r.y += (y - r.y) * k; }
      const cx = Math.min(W2 - 14, Math.max(6, r.x)), cy = Math.min(H2 - 14, Math.max(6, r.y));
      const edge = r.y < 0 ? "up" : r.y > H2 ? "down" : "";
      if (edge !== r.edge) { r.edge = edge; r.el.classList.toggle("up", edge === "up"); r.el.classList.toggle("down", edge === "down"); }
      r.el.hidden = false;
      r.el.style.transform = `translate(${cx}px,${cy}px)`;
      if (r.info.light && !edge) out.push({ k: r.k, x: cx, y: cy, light: r.info.light, label: r.tag.textContent || "", av: r.info.av });
    }
    W.__lcRemotes = out;
    if (remotes.size && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  const onVis = () => { if (!document.hidden && remotes.size) wake(); };
  document.addEventListener("visibilitychange", onVis);

  paintPill(0);
  return () => {
    dead = true; bye();
    clearTimeout(timer); clearTimeout(mTimer); clearInterval(sampler); cancelAnimationFrame(raf);
    document.removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", onVis); removeEventListener("pagehide", bye);
    layer.remove(); pill.remove(); W.__lcRemotes = undefined;
  };
}
