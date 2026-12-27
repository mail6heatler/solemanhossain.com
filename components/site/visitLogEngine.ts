// The visitor log's recorder (2026-12-27), loaded by VisitLog.tsx. It keeps a list of steps (which section is in the middle of the screen, or
// which entry is open, and for how many seconds) and sends what changed to /api/visit: at the start, on a new section, every 20 seconds while
// the page is used, and once more as it's hidden or closed. What's typed is never read.
//
// - A visit goes across pages and tabs (`lc_vs` in localStorage) and ends after 30 minutes away, as in visit.ts.
// - Time only counts while the tab is showing and something moved in the last 2 minutes.
// - A press on a link that leaves the site, a file or the résumé is a step of its own; the server works out what it was.
// - Nothing here runs per frame or listens in a way that could hold scrolling back.
import { startReplay } from "./visitReplay";

type Step = { n: number; k: "s" | "o" | "l"; ref: string; at: number; secs: number; dirty: boolean };
type Hints = { getHighEntropyValues?: (k: string[]) => Promise<{ model?: string; platform?: string; platformVersion?: string }> };

const AWAY = 30 * 60_000, IDLE = 120_000, BEAT = 20_000, SETTLE = 1200;
const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
const get = (k: string) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: this page only */ } };

/** `fresh`: they agreed to be recorded just now (the Terms box), so nothing from before this moment counts */
export function startVisitLog(link = "", replay = false, fresh = false) {
  let id = get("lc_vid"), visit = "", pl = hex(4), dead = false;
  if (!/^[a-f0-9]{16,32}$/.test(id)) { id = hex(12); put("lc_vid", id); }
  const touch = () => put("lc_vs", JSON.stringify({ id: visit, t: Date.now() }));
  const pick = () => {
    try { const v = JSON.parse(get("lc_vs")) as { id?: string; t?: number }; if (/^[a-f0-9]{16}$/.test(v.id ?? "") && Date.now() - Number(v.t) < AWAY) { visit = v.id!; touch(); return; } } catch { /* a first visit */ }
    visit = hex(8); touch();
  };
  pick();

  // ----- the steps -----
  let steps: Step[] = [], cur: Step | null = null, count = 0;
  const entry = /^\/s\/([\w-]+)\/(\d+)\/?$/.exec(location.pathname), list = /^\/s\/([\w-]+)\/?$/.exec(location.pathname);
  if (!entry && !list && location.pathname !== "/") return () => {};
  let began = fresh ? Date.now() : Math.max(Date.now() - performance.now(), Date.now() - 8000); // this page's own start, unless it was prepared long ago
  let film = replay ? startReplay(began) : null;
  const step = (k: Step["k"], ref: string, at = Date.now()) => {
    if (cur && cur.k === k && cur.ref === ref) return;
    if (count > 500) return;
    cur = { n: count++, k, ref, at, secs: 0, dirty: true };
    steps.push(cur);
  };
  /** something done, not somewhere they are: it has no time of its own */
  const did = (k: "l", ref: string) => { if (count <= 500) steps.push({ n: count++, k, ref, at: Date.now(), secs: 0, dirty: true }); };
  const first = () => { if (entry) step("o", entry[2], began); else step("s", list ? list[1] : place || top, began); };

  // on the homepage: the section across the middle of the screen, once it has stayed there a moment
  let place = "", soonPlace = 0;
  const top = document.getElementById("hero") ? "hero" : document.querySelector("section.chap[id]")?.id || "hero";
  const io = !entry && !list ? new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      place = (e.target as HTMLElement).id;
      clearTimeout(soonPlace);
      soonPlace = window.setTimeout(() => { if (!document.hidden) { tick(); step("s", place); soon(); } }, SETTLE);
    }
  }, { rootMargin: "-50% 0px -49% 0px" }) : null;
  document.querySelectorAll("#hero, section.chap[id]").forEach((s) => io?.observe(s));

  // ----- time -----
  let lastInput = Date.now(), lastTick = Date.now();
  const tick = () => {
    const now = Date.now(), gap = Math.min(now - lastTick, 1600);
    lastTick = now;
    if (document.hidden || now - lastInput > IDLE || !cur || gap <= 0) return;
    cur.secs += gap / 1000; cur.dirty = true;
  };
  const clock = window.setInterval(tick, 1000);
  const moved = () => {
    const now = Date.now();
    // back after half an hour: a new visit begins here
    if (now - lastInput > AWAY) again();
    lastInput = now;
  };
  const again = () => { visit = ""; pick(); pl = hex(4); steps = []; cur = null; count = 0; if (entry) step("o", entry[2]); else step("s", list ? list[1] : place || top); told = false; link = ""; if (film) { film.stop(); began = Date.now(); film = startReplay(began); } soon(); };
  const press = (e: MouseEvent) => {
    if (e.type === "auxclick" && e.button !== 1) return;
    const u = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]")?.href ?? "";
    if (!/^(https?|mailto|tel):/i.test(u) || u.length > 600) return;
    if (/^http/i.test(u)) { const x = new URL(u); if (x.origin === location.origin && !/^\/media\/|\.pdf$|^\/(?!s$|admin$)[a-z0-9-]{1,30}$/i.test(x.pathname)) return; }
    did("l", u); soon();
  };
  for (const e of ["click", "auxclick"] as const) addEventListener(e, press, { passive: true, capture: true });
  const EV = ["pointermove", "pointerdown", "scroll", "keydown", "touchstart"] as const;
  for (const e of EV) addEventListener(e, moved, { passive: true, capture: true });

  // ----- telling the server -----
  let told = false, shown = !document.hidden, dev: Record<string, unknown> | null = null, lastSent = 0, timer = 0, sending = false;
  const body = (end: boolean) => {
    const now = Date.now(), out = steps.filter((s) => s.dirty), clips = film?.take() ?? [];
    return {
      out, clips, text: JSON.stringify({
        id, visit, pl, end, here: cur ? `${cur.k}:${cur.ref}` : "", steps: out.map((s) => [s.n, s.k, s.ref, now - s.at, Math.round(s.secs * 10) / 10]),
        ...(told ? {} : { ref: document.referrer, q: location.search, dev, link }), ...(clips.length ? { page: location.pathname, age: now - began, rep: clips } : {}),
      }),
    };
  };
  async function send() {
    if (dead || sending) return;
    sending = true; lastSent = Date.now();
    tick();
    const { out, clips, text } = body(false), reel = film, was = out.map((s) => s.secs);
    try {
      const r = await fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: text, keepalive: true });
      const v = (await r.json()) as { on?: boolean; id?: string; need?: boolean; again?: boolean };
      // the owner deleted them since: nothing more is sent, and the Terms box comes back (TermsBox.tsx). Not for someone who agreed on this very
      // page: a browser that keeps nothing at all would be asked over and over
      if (v.on === false) { stop(); if (v.again && !fresh) dispatchEvent(new Event("lc-terms-again")); return; }
      if (v.id && v.id !== id) { id = v.id; put("lc_vid", id); }
      if (r.ok) { out.forEach((s, i) => { if (s.secs === was[i]) s.dirty = false; }); told = !v.need; reel?.got(clips); steps = steps.filter((s) => s.dirty || s === cur); }
    } catch { /* offline: it goes with the next one */ }
    sending = false;
  }
  /** a change worth telling now, but not more than every 4 seconds */
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(loop, Math.max(600, 4000 - (Date.now() - lastSent))); };
  const loop = async () => {
    clearTimeout(timer);
    if (dead) return;
    if (!document.hidden && Date.now() - lastInput < IDLE) { touch(); await send(); }
    if (!dead) { clearTimeout(timer); timer = window.setTimeout(loop, BEAT); }
  };
  const bye = () => {
    if (dead || !shown) return; // a tab opened in the background and closed unseen isn't a visit
    tick(); touch();
    const { out, clips, text } = body(true);
    try { if (navigator.sendBeacon("/api/visit", text)) { out.forEach((s) => { s.dirty = false; }); film?.got(clips); } } catch { /* */ }
  };
  const seen = () => {
    if (document.hidden) { bye(); return; }
    lastTick = Date.now(); shown = true;
    if (Date.now() - lastInput > AWAY) again(); else soon();
    lastInput = Date.now();
  };
  document.addEventListener("visibilitychange", seen);
  addEventListener("pagehide", bye);

  function stop() {
    dead = true; film?.stop();
    clearInterval(clock); clearTimeout(timer); clearTimeout(soonPlace); io?.disconnect();
    for (const e of EV) removeEventListener(e, moved, { capture: true });
    for (const e of ["click", "auxclick"] as const) removeEventListener(e, press, { capture: true });
    document.removeEventListener("visibilitychange", seen); removeEventListener("pagehide", bye);
  }

  first();
  // what device it is: Chrome and Edge tell the phone's model when asked, others only what's in their usual description
  const base = { w: screen.width, h: screen.height, langs: (navigator.languages ?? [navigator.language]).slice(0, 5), touch: navigator.maxTouchPoints || 0 };
  dev = base;
  const hints = (navigator as Navigator & { userAgentData?: Hints }).userAgentData;
  const ask = hints?.getHighEntropyValues?.(["model", "platformVersion"]).then((v) => { dev = { ...base, model: v.model ?? "", plat: v.platform ?? "", platver: v.platformVersion ?? "" }; }).catch(() => {});
  void Promise.race([ask ?? Promise.resolve(), new Promise((r) => setTimeout(r, 700))]).then(() => { if (!dead) void loop(); });
  return stop;
}
