"use client";
import { useEffect } from "react";
import { onceAgreed, whenSettled } from "./fx";

/**
 * Live cursors (Settings → Visitors → Live cursors, `settings.ops.cursors`): wakes cursorsEngine.ts once the page has settled. Never in the
 * dashboard's frames, previews (`?demo`, `?theme`…) or behind maintenance or private mode (except for the owner, who sees past it).
 */
export default function LiveCursors({ on, nick }: { on: boolean; nick: string }) {
  useEffect(() => {
    if (!on || window.self !== window.top) return;
    const qs = new URLSearchParams(location.search);
    if (["demo", "theme", "mz", "bar", "launch", "pop", "power"].some((k) => qs.has(k))) return;
    const h = document.documentElement.classList;
    if ((h.contains("gate-m") || h.contains("gate-p")) && !h.contains("gate-own")) return;
    let id = "";
    try {
      id = localStorage.getItem("lc_vid") || "";
      if (!/^[a-f0-9]{16,32}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem("lc_vid", id); }
    } catch { return; }
    let stop: (() => void) | null = null, dead = false;
    let settle = () => {};
    // nobody's pointer is shown to others before they've agreed (the Terms box)
    const agreed = onceAgreed(() => { settle = whenSettled(() => { void import("./cursorsEngine").then((m) => { if (!dead) stop = m.startCursors({ id, nick }); }).catch(() => {}); }, 6); });
    return () => { dead = true; agreed(); settle(); stop?.(); };
  }, [on, nick]);
  return null;
}
