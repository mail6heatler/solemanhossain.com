"use client";
import { useEffect } from "react";
import { onceAgreed } from "./fx";

/**
 * The visitor log's recorder (Settings → Visitors → Visitor log, `settings.ops.vlog`): wakes visitLogEngine.ts shortly after the page starts, so
 * even a short visit counts. Never in the dashboard's frames and previews, behind maintenance or private mode, or in an automated browser.
 * While the Terms box is on (lib/terms.ts) it only starts once they've agreed.
 *
 * The owner's own browsers are recorded too (2026-12-28, they asked): a device signed in to the dashboard is marked "me" by the server
 * (recordVisit), so those visits show under the log's "me" filter and stay out of every count and chart.
 */
export default function VisitLog({ on, replay }: { on: boolean; replay: boolean }) {
  useEffect(() => {
    if (!on || window.self !== window.top || navigator.webdriver) return;
    const qs = new URLSearchParams(location.search), h = document.documentElement.classList;
    // a personal link's mark: read once, then taken off the address, so a copied address doesn't carry someone's name along
    const link = /^[a-z0-9-]{1,30}$/.test(qs.get("hi") ?? "") ? qs.get("hi")! : "";
    if (qs.has("hi")) { qs.delete("hi"); const rest = qs.toString(); history.replaceState(history.state, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`); }
    if (["demo", "theme", "mz", "bar", "launch", "pop", "power"].some((k) => qs.has(k))) return;
    if ((h.contains("gate-m") || h.contains("gate-p")) && !h.contains("gate-own")) return;
    let stop: (() => void) | null = null, dead = false, timer = 0;
    let cancel = () => {};
    let asked = h.contains("terms-no");
    const go = () => { cancel = onceAgreed(() => { timer = window.setTimeout(() => { void import("./visitLogEngine").then((m) => { if (!dead) stop = m.startVisitLog(link, replay, asked); }).catch(() => {}); }, 500); }); };
    // a page the browser prepares ahead (a link being pressed) isn't a visit until it's shown
    const doc = document as Document & { prerendering?: boolean };
    if (doc.prerendering) document.addEventListener("prerenderingchange", go, { once: true }); else go();
    // asked again on this page (the owner deleted them): recording starts over once they've agreed
    const again = () => { stop?.(); stop = null; cancel(); clearTimeout(timer); asked = true; setTimeout(() => { if (!dead) go(); }, 0); };
    addEventListener("lc-terms-again", again);
    return () => { dead = true; cancel(); clearTimeout(timer); removeEventListener("lc-terms-again", again); document.removeEventListener("prerenderingchange", go); stop?.(); };
  }, [on, replay]);
  return null;
}
