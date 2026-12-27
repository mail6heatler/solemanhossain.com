"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { vlReplay } from "@/app/visitorActions";
import { dur, type VPlay } from "@/lib/visits";
import { Clock, Day, I } from "./parts";

// Plays a visit back over the real site (2026-12-27): the page itself in a frame, at the size of the visitor's own screen, scrolled to where
// they were, with a pointer (or a dot where a finger tapped) on top. It's the site as it is now, so something changed since then looks changed.
const GAP = 1500; // a pause longer than this is cut down to it
const SPEEDS = [1, 4, 12] as const;
/** the frame shows the page and nothing that comes by itself over it */
const QUIET = ".hb,.mz-layer,.lcr-layer,.lcr-pill,.shint,.pnw-layer,.cw-toast{display:none!important}html{scroll-behavior:auto!important}::-webkit-scrollbar{width:0;height:0}";

type Ev = { p: number; /** on the bar */ t: number; k: number; x: number; y: number; key: string };
type Line = { ev: Ev[]; len: number; starts: number[] };
/** every page's samples on one line of time, with the long pauses taken out */
function lineOf(v: VPlay): Line {
  const ev: Ev[] = [], starts: number[] = [];
  let t = 0;
  v.pages.forEach((pg, p) => {
    starts.push(t);
    let was = pg.ev[0]?.[0] ?? 0;
    for (const e of pg.ev) { t += Math.min(GAP, Math.max(0, e[0] - was)); was = e[0]; ev.push({ p, t, k: e[1], x: e[2] / 1000, y: e[1] === 2 ? e[3] / 10_000 : e[3] / 1000, key: e[4] === undefined ? "" : pg.keys[e[4]] ?? "" }); }
    t += 700;
  });
  return { ev, len: t, starts };
}

export default function ReplayBox({ visit, who, tz, done }: { visit: string; who: string; tz: string; done: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), dot = useRef<HTMLDivElement>(null), bar = useRef<HTMLInputElement>(null), clock = useRef<HTMLSpanElement>(null), cap = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState<VPlay | null>(null), [bad, setBad] = useState(""), [play, setPlay] = useState(true), [speed, setSpeed] = useState<number>(4), [page, setPage] = useState(0), [ready, setReady] = useState(false), [box, setBox] = useState({ w: 0, h: 0 });
  const line = useRef<Line>({ ev: [], len: 0, starts: [] }), S = useRef({ t: 0, play: true, speed: 4, page: 0, ready: false, last: -1 });
  S.current.play = play; S.current.speed = speed; S.current.ready = ready; S.current.page = page;
  useEffect(() => { dlg.current?.showModal(); }, []);
  useEffect(() => { vlReplay(visit).then((x) => { if (!x?.pages.length) { setBad("There's nothing to play for this visit."); return; } line.current = lineOf(x); setV(x); }).catch(() => setBad("The replay couldn't be loaded. Close it and try again.")); }, [visit]);
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pg = v?.pages[page], zoom = pg ? Math.min(box.w / pg.w, box.h / pg.h) || 0 : 0;
  // a page that never finishes loading still plays
  useEffect(() => { if (!pg) return; setReady(false); const t = setTimeout(() => setReady(true), 9000); return () => clearTimeout(t); }, [pg]);
  const loaded = () => {
    try { const d = frame.current?.contentDocument; if (d && !d.getElementById("vlg-quiet")) { const s = d.createElement("style"); s.id = "vlg-quiet"; s.textContent = QUIET; d.head.append(s); } } catch { /* it plays anyway */ }
    S.current.last = -1;
    setTimeout(() => setReady(true), 350);
  };

  /** draws the moment `t`: the page's place, the pointer, and what was tapped */
  const draw = useCallback((t: number, forward: boolean) => {
    const { ev } = line.current, p = S.current.page, f = frame.current, d = dot.current;
    if (!d) return;
    let lo = 0, hi = ev.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ev[m].t <= t) lo = m + 1; else hi = m; }
    const i = lo - 1;
    const pair = (ks: number[]) => {
      let a: Ev | null = null, b: Ev | null = null;
      for (let j = i; j >= 0 && ev[j].p === p; j--) if (ks.includes(ev[j].k)) { a = ev[j]; break; }
      for (let j = Math.max(0, i + 1); j < ev.length && ev[j].p === p && ev[j].t - t < 600; j++) if (ks.includes(ev[j].k)) { b = ev[j]; break; }
      return { a: a ?? b, b: b ?? a, s: a && b && b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0 };
    };
    // where on the page
    const win = f?.contentWindow, doc = f?.contentDocument;
    if (win && doc) {
      const top = (e: Ev) => {
        const mid = e.key.startsWith("s:") ? doc.getElementById(e.key.slice(2)) : null;
        if (mid) { const r = mid.getBoundingClientRect(); return r.top + win.scrollY + r.height * e.y - win.innerHeight / 2; }
        return doc.documentElement.scrollHeight * e.y - win.innerHeight / 2;
      };
      const { a, b, s } = pair([2]);
      if (a && b) { const y = top(a) + (b === a ? 0 : (top(b) - top(a)) * s); if (Math.abs(win.scrollY - y) > 0.5) win.scrollTo({ top: y, behavior: "instant" }); }
    }
    // the pointer, or the last tap of a finger
    const { a, b, s } = pair([0, 1]);
    d.hidden = !a;
    if (a && b) { d.style.left = `${(a.x + (b.x - a.x) * s) * 100}%`; d.style.top = `${(a.y + (b.y - a.y) * s) * 100}%`; }
    // a tap: a ring, and the card's own title
    if (i !== S.current.last) {
      const from = S.current.last; S.current.last = i;
      const hit = forward && i > from && from >= 0 ? ev.slice(from + 1, i + 1).reverse().find((e) => e.k === 1 && e.p === p) : undefined;
      if (hit) { d.classList.remove("hit"); void d.offsetWidth; d.classList.add("hit"); }
      const near = ev.slice(Math.max(0, i - 40), i + 1).reverse().find((e) => e.k === 1 && e.p === p && t - e.t < 1600);
      let say = "";
      if (near) { const card = near.key.startsWith("c:") ? doc?.querySelector(`a.card-link[href="${near.key.slice(2)}"]`) : null; const name = (card?.getAttribute("aria-label") || card?.textContent || "").trim().slice(0, 70); say = name ? `Tapped “${name}”` : "Tapped here"; }
      if (cap.current) cap.current.textContent = say;
    }
  }, []);

  useEffect(() => {
    if (!v) return;
    let raf = 0, was = performance.now();
    const tick = (now: number) => {
      const st = S.current, L = line.current, dt = Math.min(100, now - was); was = now;
      if (st.ready && st.play) {
        st.t = Math.min(L.len, st.t + dt * st.speed);
        if (st.t >= L.len) setPlay(false);
      }
      let p = L.starts.length - 1; while (p > 0 && L.starts[p] > st.t) p--;
      if (p !== st.page) { st.page = p; st.last = -1; st.ready = false; setPage(p); }
      else if (st.ready) draw(st.t, st.play);
      if (bar.current && document.activeElement !== bar.current) bar.current.value = String(st.t); else if (bar.current && st.play) bar.current.value = String(st.t);
      if (clock.current) clock.current.textContent = `${dur(st.t / 1000)} of ${dur(L.len / 1000)}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [v, draw]);
  const toggle = () => { if (!play && S.current.t >= line.current.len) { S.current.t = 0; S.current.last = -1; } setPlay(!play); };

  return (
    <dialog ref={dlg} className="info-dlg vlg-rep" aria-label="Replay of a visit" onClose={done} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}>
      <div className="vlg-rin">
        <div className="vlg-rh"><b>{who}{v && <>, <Day mid at={v.at} tz={tz} /> at <Clock at={v.at} tz={tz} /></>}</b><button type="button" className="b-out b-sm" onClick={() => dlg.current?.close()}><I n="x" />Close</button></div>
        <div className="vlg-stage" ref={stage}>
          {bad ? <p className="vlg-none">{bad}</p> : !pg ? <p className="vlg-none">Loading…</p> : (
            <div className={`vlg-scr${v?.touch ? " touch" : ""}`} style={{ width: pg.w * zoom, height: pg.h * zoom }}>
              <iframe key={`${page}:${pg.page}`} ref={frame} src={pg.page} title="The page they were on" tabIndex={-1} inert onLoad={loaded} style={{ width: pg.w, height: pg.h, transform: `scale(${zoom})` }} />
              <div className="vlg-ptr" ref={dot} hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 11-7 1-4 7z" fill="#fff" stroke="#111" strokeWidth="1.5" /></svg><u /></div>
              {!ready && <span className="vlg-wait">Opening the page…</span>}
              <span className="vlg-cap" ref={cap} />
            </div>
          )}
        </div>
        <input ref={bar} type="range" min={0} max={Math.max(1, line.current.len)} step={10} defaultValue={0} aria-label="Place in the visit" disabled={!v} onInput={(e) => { S.current.t = Number(e.currentTarget.value); S.current.last = -1; }} />
        <div className="vlg-row">
          <button type="button" className="b-mint b-sm" disabled={!v} onClick={toggle}><I n={play ? "player-pause" : "player-play"} />{play ? "Pause" : "Play"}</button>
          <span className="t" ref={clock}>0s</span>
          <div className="vlg-chips" role="group" aria-label="Speed">{SPEEDS.map((n) => <button key={n} type="button" className={speed === n ? "on" : ""} aria-pressed={speed === n} onClick={() => setSpeed(n)}>{n}×</button>)}</div>
        </div>
        <p><small>Your site as it is now, at the size of their screen. Pauses are cut short, and cards that glide by themselves can stand elsewhere. Typed words are never recorded.</small></p>
      </div>
    </dialog>
  );
}
