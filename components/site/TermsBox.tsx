"use client";
import { useEffect, useRef, useState } from "react";
import type { TermsData, TermsLine, TermsSettings } from "@/lib/terms";
import { onceWithout } from "./fx";

/** What the dashboard's Terms box page sends its screens (`/?terms=studio`): its unsaved words and which part to show. */
export type TermsStudioMsg = { type: "lc-terms-draft"; t: TermsSettings; lines: TermsLine[]; nick: string; play: number; at: "box" | "end" | "reject" };

/**
 * The Terms box (2026-12-27, lib/terms.ts): between the launch screen and the site, a visitor picks their pass, reads the rules and agrees. This
 * part is small and in every page: it covers the site while `html.terms-wait` is set (skinScript, before the first paint) with a blur (app/terms.css),
 * fetches the box itself (TermsView.tsx) and what's in it behind the launch screen, and shows it once that has gone. If it can't be fetched, the
 * site opens anyway and the visitor stays unrecorded (`terms-no` stays), so nobody is ever trapped.
 *
 * A visitor the owner deleted agrees again (2026-12-27): once per visit a browser that agreed before asks whether that still stands (`/api/terms?ok`),
 * and the visitor log's own check-ins say so too (`lc-terms-again`). `ver` is 0 while the box is switched off.
 */
export default function TermsBox({ ver, size, blur }: { ver: number; size: number; blur: number }) {
  const layer = useRef<HTMLDivElement>(null);
  const [View, setView] = useState<typeof import("./TermsView").default | null>(null);
  const [data, setData] = useState<TermsData | null>(null), [run, setRun] = useState({ n: 0, at: "box" as TermsStudioMsg["at"] });
  const [mode, setMode] = useState<"" | "real" | "show" | "studio">("");

  useEffect(() => {
    const h = document.documentElement.classList, framed = window.self !== window.top, studio = framed && new URLSearchParams(location.search).get("terms") === "studio";
    let dead = false, cancel = () => {};
    const fetched = () => Promise.race([
      Promise.all([import("./TermsView"), fetch("/api/terms").then((r) => r.json() as Promise<{ data: TermsData | null }>)]),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 15_000)),
    ]);
    if (studio) {
      let last = 0;
      const got = fetched();
      const on = (e: MessageEvent) => {
        const d = e.data as TermsStudioMsg | undefined;
        if (e.origin !== location.origin || d?.type !== "lc-terms-draft") return;
        void got.then(([m, r]) => {
          if (dead || !r.data) return;
          setView(() => m.default); setMode("studio"); setData({ ...r.data, t: d.t, lines: d.lines, nick: d.nick, mine: null });
          if (d.play !== last) { last = d.play; setRun({ n: d.play, at: d.at }); }
        }).catch(() => {});
      };
      addEventListener("message", on);
      window.parent.postMessage({ type: "lc-terms-ready" }, location.origin);
      return () => { dead = true; removeEventListener("message", on); };
    }

    const lift = () => h.remove("terms-wait");
    const open = () => {
      (window as Window & { __lcTerms?: number }).__lcTerms = 1; // the page's first script stops watching over it
      fetched().then(([m, r]) => {
        if (dead) return;
        if (!r.data) { h.remove("terms-no"); lift(); return; } // it was switched off since this page was made
        cancel = onceWithout(["launching", "gate-p"], () => { setView(() => m.default); setData(r.data); setRun((x) => ({ n: x.n + 1, at: "box" })); setMode(h.contains("terms-no") ? "real" : "show"); });
      }).catch(lift);
    };
    // agreed in another tab: this one opens too
    const other = (e: StorageEvent) => { if (e.key === "lc_terms" && e.newValue) { h.remove("terms-no"); lift(); setMode(""); } };
    addEventListener("storage", other);
    // someone who agreed, and was deleted by the owner since: this browser forgets that it agreed, and the box is back
    const again = () => {
      if (dead || h.contains("terms-wait")) return;
      try { localStorage.removeItem("lc_terms"); sessionStorage.removeItem("lc_tok"); } catch { /* */ }
      document.cookie = "lc_ok=; path=/; max-age=0";
      h.add("terms-no", "terms-wait");
      open();
    };
    if (h.contains("terms-wait")) open();
    else if (ver && !framed && !navigator.webdriver && !h.contains("no-count") && !h.contains("terms-no") && !h.contains("gate-m")) {
      addEventListener("lc-terms-again", again);
      let id = "", seen = true;
      try { id = localStorage.getItem("lc_vid") || ""; seen = sessionStorage.getItem("lc_tok") === "1"; } catch { /* nothing is kept here, so nothing to ask about */ }
      if (!seen) void fetch(`/api/terms?ok=${encodeURIComponent(id)}`).then((r) => r.json() as Promise<{ ok?: boolean }>).then((r) => {
        if (r.ok === false) { if (!dead) dispatchEvent(new Event("lc-terms-again")); } else try { sessionStorage.setItem("lc_tok", "1"); } catch { /* */ }
      }).catch(() => {});
    }
    return () => { dead = true; cancel(); removeEventListener("storage", other); removeEventListener("lc-terms-again", again); };
  }, [ver]);

  // while it's up the site behind it holds still (`scrolling` is what everything decorative rests for), can't be reached with the keyboard, and isn't read out
  const up = mode === "real" || mode === "show";
  useEffect(() => {
    const me = layer.current, h = document.documentElement.classList;
    if (!up || !me) return;
    const rest = [...(me.parentElement?.children ?? [])].filter((e): e is HTMLElement => e instanceof HTMLElement && e !== me && !e.inert && !/^(STYLE|SCRIPT)$/.test(e.tagName));
    const waits = h.contains("terms-wait");
    if (waits) h.add("scrolling");
    const free = onceWithout(["terms-wait"], () => { if (waits) h.remove("scrolling"); rest.forEach((e) => { e.inert = false; }); });
    rest.forEach((e) => { if (h.contains("terms-wait")) e.inert = true; });
    // a key pressed in here is for the box, not for the page's own shortcuts
    const mine = (e: Event) => { if (h.contains("terms-wait")) e.stopPropagation(); };
    me.addEventListener("keydown", mine);
    return () => { free(); if (waits) h.remove("scrolling"); rest.forEach((e) => { e.inert = false; }); me.removeEventListener("keydown", mine); };
  }, [up]);

  // a device that can't keep up with the blur gets a plain cover instead: the frames are timed as the box arrives and as its rules are scrolled
  useEffect(() => {
    const me = layer.current;
    if (!mode || !me || !blur) return;
    if (document.documentElement.classList.contains("lite")) { me.classList.add("plain"); return; }
    let raf = 0, last = 0, n = 0, sum = 0, slow = 0, until = performance.now() + 2200;
    const tick = (t: number) => {
      raf = 0;
      const gap = last ? t - last : 0;
      last = t;
      // the first moment is the page's own start-up, and a long pause is a tab that was away
      if (gap > 0 && gap < 250 && t > until - 1700) { sum += gap; n++; }
      if (n >= 24) { if (sum / n > 34 && ++slow >= 2) { me.classList.add("plain"); return; } n = 0; sum = 0; }
      if (t < until) raf = requestAnimationFrame(tick); else last = 0;
    };
    const wake = () => { if (me.classList.contains("plain")) return; until = performance.now() + 400; if (!raf) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    me.addEventListener("scroll", wake, { passive: true, capture: true });
    return () => { cancelAnimationFrame(raf); me.removeEventListener("scroll", wake, true); };
  }, [mode, blur]);

  const look = data?.t ?? { size, blur };
  return <div ref={layer} className={`tmx${mode ? " on" : ""}${mode === "studio" ? " st" : ""}`} style={{ ["--sz" as string]: look.size / 100, ["--blur" as string]: `${look.blur}px` }}>{View && data && mode && <View key={run.n} d={data} mode={mode} at={run.at} />}</div>;
}
