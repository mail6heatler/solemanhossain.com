"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { siteCut, type PowerCfg, type PowerView } from "@/lib/power";
import type { FxState, PowerFx } from "./powerFx";

/** What the Power Station's screens (`/?power=studio`) are sent: the switchboard as the page holds it, and a counter for "Try it on the screens only". */
export type PowerStudioMsg = { type: "lc-power-draft"; cfg: PowerCfg; test: number };

type Ask = "charger" | "wifi" | null;
const OWN_KEY = "lc_pw_own", OWN_MAX = 2 * 3600e3;

/**
 * Load-shedding mode on every public page (lib/power.ts). This small part checks in with the switchboard (/api/power: every 8 seconds, 5 in
 * the dark, never while the tab is hidden), works out what's dark for this visitor (the whole site, the cut sections, or this section's pages),
 * notices their own power cut (the charger stopping, the Wi-Fi dropping: it asks "Did the power go out?"; the "Current gese" pill), and shows
 * the "Current ase?" pill. The darkness, lights and tray are powerFx.ts, downloaded only when a cut or a surge reaches this page.
 * Nothing runs in the dashboard's frames except `?power=studio`, which never counts as a visitor.
 */
export default function PowerCut({ onHome }: { onHome: boolean }) {
  const [view, setView] = useState<PowerView | null>(null);
  const [own, setOwn] = useState(false);
  const [ask, setAsk] = useState<Ask>(null);
  const [toast, setToast] = useState("");
  const [pillOff, setPillOff] = useState(true);
  const [darkNow, setDarkNow] = useState(false);
  const [studioCfg, setStudioCfg] = useState<PowerCfg | null>(null);
  const st = useRef({
    id: "", dark: false, light: "candle", ips: false, own: false, offset: 0, test: 0, testSeen: 0,
    draft: null as PowerCfg | null, battery: null as number | null, fx: null as PowerFx | null, loading: false,
    view: null as PowerView | null, framed: false, on: false, rawWas: false,
  });
  const toastT = useRef(0);
  const say = useCallback((t: string, ms = 3600) => { setToast(t); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToast(""), ms); }, []);

  const cfgNow = () => st.current.draft ?? st.current.view?.cfg ?? null;
  const send = useCallback(async (extra: Record<string, unknown> = {}) => {
    const s = st.current;
    const body = { id: s.id, dark: s.dark, light: s.light, phone: matchMedia("(max-width: 760px)").matches, count: !s.framed && !/no-count|terms-no/.test(document.documentElement.className), ...extra };
    try {
      const r = await fetch("/api/power", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: !!extra.own });
      const v = (await r.json()) as PowerView;
      if (typeof v.now !== "number") return;
      s.offset = v.now - Date.now(); s.view = v; setView(v);
      evaluate();
    } catch { /* offline: the page keeps what it knew */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** works out what's dark right now and hands it to the dark (loading it the first time it's needed) */
  const evaluate = useCallback(() => {
    const s = st.current, v = s.view, c = cfgNow();
    if (!v || !c || !c.on) { s.dark = false; setDarkNow(false); if (s.fx && v && c) s.fx.update(fxState(c, v, false, false, [])); return; }
    const now = Date.now() + s.offset, dev = matchMedia("(max-width: 760px)").matches ? "phone" : "desk";
    const test = Date.now() < s.test;
    const siteWide = siteCut(c, now, v.city, dev) || test;
    let global = siteWide || s.own;
    const slug = location.pathname.match(/^\/s\/([^/]+)/)?.[1] || "";
    let secs: string[] = [];
    if (!global) {
      if (onHome) secs = c.secOff.filter((k) => k !== c.ips && document.getElementById(k));
      else if (slug && c.secOff.includes(slug) && c.ips !== slug) global = true;
    } else if (siteWide && !s.own && !onHome && slug && c.ips === slug) global = false; // the IPS keeps its own section's pages lit
    const raw = global || secs.length > 0;
    if (!raw) s.ips = false;
    const dark = raw && !s.ips;
    s.dark = dark && !document.hidden;
    if (raw !== s.rawWas) { s.rawWas = raw; setTimeout(() => send(), 50); } // tell the switchboard at once, so its gauges move
    setDarkNow(dark);
    const surge = !!c.surgeAt && now - c.surgeAt < 15000;
    if (!s.fx && (dark || surge)) {
      if (s.loading) return;
      s.loading = true;
      import("./powerFx").then((m) => {
        s.fx = m.mountPower({
          say: (text, d) => { const cc = cfgNow(); if (cc?.mz) window.dispatchEvent(new CustomEvent("lc-power-say", { detail: { text, dark: d } })); },
          onLight: (k) => { st.current.light = k; },
          onIps: () => { st.current.ips = true; say("IPS on 🔋 The lights are back just for you."); evaluate(); },
          onBack: () => endOwn(),
          onReact: (e) => { void send({ react: e }); },
          onStat: (k) => window.dispatchEvent(new CustomEvent("lc-power-stat", { detail: k })),
        });
        s.loading = false; evaluate();
      }).catch(() => { s.loading = false; });
      return;
    }
    s.fx?.update(fxState(c, v, dark, global, secs));
    function fxState(cc: PowerCfg | null, vv: PowerView, d: boolean, g: boolean, sc: string[]): FxState {
      return { dark: d, global: g, secs: sc, ips: s.own ? "" : cc?.ips ?? "", gen: !!cc?.gen && !s.own, surgeAt: cc?.surgeAt ?? 0, cfg: cc!, own: s.own, others: vv.others, battery: s.battery, onHome };
    }
  }, [onHome]); // eslint-disable-line react-hooks/exhaustive-deps

  const startOwn = useCallback((src: "charger" | "wifi" | "gese") => {
    const s = st.current; s.own = true; s.ips = false; setOwn(true);
    try { sessionStorage.setItem(OWN_KEY, String(Date.now())); } catch { /* */ }
    void send({ own: src }); evaluate();
  }, [send, evaluate]);
  const endOwn = useCallback(() => {
    const s = st.current; if (!s.own) return;
    s.own = false; setOwn(false);
    try { sessionStorage.removeItem(OWN_KEY); } catch { /* */ }
    void send({ own: "back" }); evaluate();
  }, [send, evaluate]);

  useEffect(() => {
    const s = st.current, qs = new URLSearchParams(location.search);
    s.framed = window.self !== window.top;
    const studio = s.framed && qs.get("power") === "studio";
    if (s.framed && !studio) return; // other dashboard previews stay as they are
    s.on = true;
    try {
      let id = localStorage.getItem("lc_vid") || "";
      if (!/^[a-f0-9]{24}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem("lc_vid", id); }
      s.id = id;
    } catch { s.id = ""; }
    try { const t = Number(sessionStorage.getItem(OWN_KEY)); if (t && Date.now() - t < OWN_MAX) { s.own = true; setOwn(true); } } catch { /* */ }
    try { setPillOff(sessionStorage.getItem("lc_pw_pill") === "x"); } catch { setPillOff(false); }

    let timer = 0, dead = false;
    const loop = async () => {
      if (dead) return;
      if (!document.hidden) await send();
      const v = st.current.view;
      timer = window.setTimeout(loop, !v?.on ? 30000 : st.current.dark ? 5000 : 8000);
    };
    const start = window.setTimeout(loop, 600);
    const tick = window.setInterval(() => { if (st.current.view) evaluate(); }, 1000);
    const vis = () => { if (!document.hidden) { clearTimeout(timer); void loop(); } else evaluate(); };
    document.addEventListener("visibilitychange", vis);

    // the visitor's own power: the charger stopping, the Wi-Fi dropping (each asks first), a low battery
    const lowCheck = (level: number, charging: boolean) => {
      if (level >= .2 || charging || !cfgNow()?.on) return;
      try { if (sessionStorage.getItem("lc_pw_low")) return; sessionStorage.setItem("lc_pw_low", "1"); } catch { /* */ }
      say("Charge your phone, load shedding might hit! 🔋", 4200);
    };
    type Batt = { level: number; charging: boolean; addEventListener: (t: string, f: () => void) => void };
    const nav = navigator as Navigator & { getBattery?: () => Promise<Batt> };
    nav.getBattery?.().then((b) => {
      if (dead) return;
      let was = b.charging; s.battery = b.level;
      const upd = () => {
        s.battery = b.level;
        const c = cfgNow();
        if (was && !b.charging && c?.on && c.charger && !s.own && !studio) setAsk("charger");
        if (!was && b.charging && s.own) { endOwn(); say("Charging again ⚡ Lights back on."); }
        was = b.charging; lowCheck(b.level, b.charging);
      };
      b.addEventListener("chargingchange", upd); b.addEventListener("levelchange", upd);
      setTimeout(() => lowCheck(b.level, b.charging), 9000);
    }).catch(() => { /* this browser doesn't share its battery */ });
    const offline = () => {
      const c = cfgNow(); if (!c?.on || !c.wifi || s.own) return;
      say("Power cut? Your Wi-Fi just went dark. Everything on screen still works.", 4200);
      setTimeout(() => setAsk("wifi"), 900);
    };
    const online = () => { if (s.own) void send({ own: "wifi" }); else void send(); };
    addEventListener("offline", offline); addEventListener("online", online);

    // the dashboard's screens
    const msg = (e: MessageEvent) => {
      const d = e.data as PowerStudioMsg | undefined;
      if (!studio || e.origin !== location.origin || d?.type !== "lc-power-draft") return;
      s.draft = d.cfg; setStudioCfg(d.cfg);
      if (d.test > s.testSeen) { s.testSeen = d.test; s.test = Date.now() + 20000; }
      evaluate();
    };
    if (studio) { addEventListener("message", msg); window.parent.postMessage({ type: "lc-power-ready" }, location.origin); }

    return () => {
      dead = true; clearTimeout(start); clearTimeout(timer); clearInterval(tick);
      document.removeEventListener("visibilitychange", vis); removeEventListener("offline", offline); removeEventListener("online", online); removeEventListener("message", msg);
      s.fx?.destroy(); s.fx = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const c = studioCfg ?? view?.cfg;
  if (!view?.on || !c) return null;
  const n = view.reports[view.city] || 0;
  const showPill = c.ase !== "off" && !pillOff && !darkNow && (c.ase === "always" || n > 0 || own);
  return (
    <>
      {showPill && (
        <div className="pwr-pill">
          <span>⚡ {n > 0 ? `${n} in ${view.city} without power` : own ? "Your power's out" : "Current ase?"}</span>
          {own ? <button type="button" onClick={endOwn}>Power&apos;s back</button> : <button type="button" onClick={() => startOwn("gese")}>Current gese</button>}
          <button type="button" className="x" aria-label="Hide this for now" onClick={() => { setPillOff(true); try { sessionStorage.setItem("lc_pw_pill", "x"); } catch { /* */ } }}>✕</button>
        </div>
      )}
      {ask && (
        <div className="pwr-ask" role="dialog" aria-modal="false" aria-label="Did the power go out?">
          <div className="pwr-ask-card">
            <b>{ask === "charger" ? "Your charger just stopped. Did the power go out?" : "Did the power go out?"}</b>
            <div>
              <button type="button" className="y" onClick={() => { const a = ask; setAsk(null); startOwn(a); }}>Yes, it&apos;s gone</button>
              <button type="button" className="n" onClick={() => { const a = ask; setAsk(null); say(a === "charger" ? "Phew, just unplugged 😅" : "Just the Wi-Fi then 📶"); }}>{ask === "charger" ? "No, I unplugged" : "No"}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="pwr-toast" role="status">{toast}</div>}
    </>
  );
}
