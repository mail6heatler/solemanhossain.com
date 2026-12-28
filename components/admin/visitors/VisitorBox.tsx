"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { vlBox } from "@/app/visitorActions";
import { dur, shortId, type VBox, type VlogSettings } from "@/lib/visits";
import VisitorLog from "./VisitorLog";
import { Avatar, Clock, Day, HereNow, I, Name, Town, useEvery, You } from "./parts";

/**
 * The visitor log's box on the Overview (2026-12-27; the owner: "a box that opens in a full view", not a page in the menu): who is here now and
 * the latest five. Pressing it, or a name, grows it to the whole screen (VisitorLog). The address follows (`/admin?visitors`,
 * `/admin?visitors=<who>`), so the phone's Back button goes back one view at a time and then closes it, and Settings can link straight in.
 * With the box switched off in Settings only the full view is left, for that link.
 */
const NAMES = /^[a-z0-9]{2,32}$/;
const read = () => { const p = new URLSearchParams(location.search); if (!p.has("visitors")) return null; const v = p.get("visitors") ?? ""; return NAMES.test(v) ? v : "list"; };

export default function VisitorBox({ first, cfg, tz, host, bin }: { first: VBox; cfg: VlogSettings; tz: string; host: string; bin: number }) {
  const [box, setBox] = useState(first), [view, setView] = useState<string | null>(null), [open, setOpen] = useState(false);
  const card = useRef<HTMLElement>(null), sheet = useRef<HTMLDivElement>(null), back = useRef<HTMLElement | null>(null);
  const load = useCallback(() => { void vlBox().then(setBox).catch(() => {}); }, []);
  useEvery(20_000, !open && cfg.box, load);

  // the address decides what's open
  useEffect(() => {
    const sync = () => { const v = read(); if (v) { setView(v); setOpen(true); } else setOpen(false); };
    sync();
    addEventListener("popstate", sync);
    return () => removeEventListener("popstate", sync);
  }, []);
  const go = useCallback((v: string, replace = false) => {
    const depth = Number(history.state?.vlg ?? 0), url = `/admin?visitors${v === "list" ? "" : `=${v}`}`;
    if (replace) history.replaceState({ vlg: depth }, "", url); else history.pushState({ vlg: depth + 1 }, "", url);
    setView(v); setOpen(true);
  }, []);
  const close = useCallback(() => {
    const depth = Number(history.state?.vlg ?? 0);
    if (depth > 0) history.go(-depth); // back past everything opened in here, so Back on the Overview works as before
    else { history.replaceState({}, "", "/admin"); setOpen(false); }
  }, []);

  // it grows out of the box and goes back into it
  const grow = (dir: "in" | "out") => {
    const el = sheet.current, r = card.current?.getBoundingClientRect();
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const small = r && r.bottom > 0 && r.top < innerHeight
      ? `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 18px)` : "inset(12% 12% 12% 12% round 18px)";
    const k = [{ clipPath: small, opacity: 0.35 }, { clipPath: small, opacity: 1, offset: 0.12 }, { clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }];
    return el.animate(k, { duration: dir === "in" ? 420 : 300, easing: "cubic-bezier(.2,.8,.2,1)", direction: dir === "in" ? "normal" : "reverse", fill: "both" });
  };
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    const html = document.documentElement, shell = document.querySelector<HTMLElement>(".adm-shell");
    if (open) {
      back.current = document.activeElement as HTMLElement | null;
      html.classList.add("vlg-open");
      if (shell) shell.inert = true;
      const a = grow("in");
      if (a) a.onfinish = () => a.cancel();
      sheet.current?.querySelector<HTMLElement>(".vlg-x")?.focus({ preventScroll: true });
      return;
    }
    html.classList.remove("vlg-open");
    if (shell) shell.inert = false;
    load();
    const end = () => { if (!wasOpen.current) setView(null); back.current?.focus?.({ preventScroll: true }); };
    const a = grow("out");
    if (a) a.onfinish = end; else end();
  }, [open, load]);
  useEffect(() => () => { document.documentElement.classList.remove("vlg-open"); const s = document.querySelector<HTMLElement>(".adm-shell"); if (s) s.inert = false; }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]")) close(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, close]);

  return (<>
    {cfg.box && (
      <section ref={card} className="c vlg-box" onClick={(e) => { if (!(e.target as Element).closest("button,a")) go("list"); }}>
        <div className="vlg-bh">
          <I n="users" /><h2>Visitors</h2>
          <span className={`vlg-pill${box.now ? " on" : ""}`}><i className="vlg-dot" />{box.now} here now</span>
          <button type="button" className="b-mint b-sm" onClick={() => go("list")}><I n="arrows-maximize" />Open</button>
        </div>
        {!cfg.on && <p className="vlg-off"><I n="player-pause" />The visitor log is off, so nothing new is recorded. <a href="/admin/settings?tab=visitors">Turn it on in Settings</a></p>}
        {box.rows.length ? (
          <ul className="vlg-mini">{box.rows.map((v) => (
            <li key={v.id} className={v.me ? "vlg-mine" : ""}>
              <div className="m-who">{cfg.names && <Avatar v={v} />}<div><button type="button" onClick={() => go(v.id)}><Name v={v} cfg={cfg} /></button><You v={v} />{cfg.names && v.star && <span className="vlg-star" title="Starred"><I n="star-filled" /></span>}<small>{cfg.names && v.name ? shortId(v.id) : `${v.n} visit${v.n === 1 ? "" : "s"}`}</small></div></div>
              <div className="m-dev">{cfg.device ? <><b>{v.device.model || "Unknown device"}</b><small>{v.device.br}</small></> : null}</div>
              <div className="m-ip">{cfg.ip ? <Town v={v} /> : null}</div>
              <div>{v.now ? <HereNow v={v} /> : <><b><Day at={v.last} tz={tz} /></b><small><Clock at={v.last} tz={tz} /></small></>}</div>
              <div className="m-time"><b>{dur(v.secs)}</b><small>in total</small></div>
            </li>
          ))}</ul>
        ) : cfg.on && <p className="vlg-empty">Nobody yet. The next visitor shows up here by themselves.</p>}
        {box.total > box.rows.length && <button type="button" className="vlg-all" onClick={() => go("list")}>See all {box.total} visitors<I n="arrow-right" /></button>}
      </section>
    )}
    {view !== null && createPortal(
      <div ref={sheet} className="vlg" role="dialog" aria-modal="true" aria-label="Visitors">
        <VisitorLog view={view} cfg={cfg} tz={tz} host={host} bin={bin} go={go} close={close} />
      </div>, document.querySelector(".adm") ?? document.body)}
  </>);
}
