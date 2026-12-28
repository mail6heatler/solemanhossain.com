"use client";
import { useEffect } from "react";

/**
 * The dashboard signs itself out when it's closed (2026-12-28, the owner asked: "if in all devices if the admin panel tab is closed it will be
 * automatically logged out also when a device turned off including default devices").
 *
 * While a dashboard tab is open it posts "I'm here" to `/api/admin/ping` every `EVERY` ms. A closed tab, a closed browser, a sleeping or
 * switched-off computer and a power cut all look the same to the server — the pings stop — so no beacon is needed for it to work; the server's
 * own clock (`lockWindowMs` in `lib/auth.ts`) is what ends the session.
 *
 * Closing the *last* tab also sends a goodbye with `sendBeacon`, which makes it quick instead of waiting out the clock. Tabs count themselves in
 * `localStorage` (`lc_adm_tabs`), because `pagehide` fires on an ordinary move to the next dashboard page too: the goodbye only goes when no other
 * tab has been alive in the last `STALE` ms, and the server gives it 35 seconds (`BYE_GRACE_MS`, longer than `EVERY` on purpose) in which any
 * ping — the next page's, or another tab's — takes it back.
 */
const EVERY = 30_000, TABS = "lc_adm_tabs", BEAT = 5000, STALE = 15_000;

type Tabs = Record<string, number>;
const read = (): Tabs => { try { return JSON.parse(localStorage.getItem(TABS) || "{}") as Tabs; } catch { return {}; } };
const write = (t: Tabs) => { try { localStorage.setItem(TABS, JSON.stringify(t)); } catch { /* a full or blocked store only costs us the quick goodbye */ } };
const fresh = (t: Tabs, not: string) => Object.entries(t).some(([k, at]) => k !== not && Date.now() - at < STALE);

export default function AdminLock({ on }: { on: boolean }) {
  useEffect(() => {
    if (!on || window.top !== window) return;
    const me = Math.random().toString(36).slice(2, 10);
    let stop = false;

    const here = () => { const t = read(); t[me] = Date.now(); for (const [k, at] of Object.entries(t)) if (k !== me && Date.now() - at > STALE * 4) delete t[k]; write(t); };
    const gone = () => {
      // the site's own scripts stop treating this browser as the owner's as well
      document.cookie = `lc_owner=; path=/; max-age=0; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
      location.href = "/admin/login?gone=1";
    };
    const ping = async () => {
      if (stop) return;
      here();
      try {
        const r = await fetch("/api/admin/ping", { method: "POST", cache: "no-store", keepalive: true });
        if (!stop && r.ok && ((await r.json()) as { gone?: boolean }).gone) gone();
      } catch { /* offline: the server's clock decides, and the next ping finds out */ }
    };

    here();
    void ping();
    const beat = setInterval(here, BEAT), beats = setInterval(ping, EVERY);
    const wake = () => { if (document.visibilityState === "visible") void ping(); };
    const leave = () => {
      const t = read();
      delete t[me];
      write(t);
      // the last one out says goodbye; another tab still alive means this was only a move or one tab of several
      if (!fresh(t, me)) navigator.sendBeacon?.("/api/admin/ping", "bye");
    };
    document.addEventListener("visibilitychange", wake);
    addEventListener("pagehide", leave);
    // no goodbye here: unmounting is React's business (the switch changing), while a real close fires pagehide
    return () => { stop = true; clearInterval(beat); clearInterval(beats); document.removeEventListener("visibilitychange", wake); removeEventListener("pagehide", leave); const t = read(); delete t[me]; write(t); };
  }, [on]);
  return null;
}
