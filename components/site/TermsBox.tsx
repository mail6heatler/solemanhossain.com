"use client";
import { useEffect, useRef, useState } from "react";
import type { TermsData, TermsLine, TermsSettings } from "@/lib/terms";
import { onceWithout } from "./fx";

/** What the dashboard's Terms box page sends its screens (`/?terms=studio`): the unsaved settings, a counter for ▶, and what to show. */
export type TermsStudioMsg = { type: "lc-terms-draft"; t: TermsSettings; lines: TermsLine[]; nick: string; play: number; at: "box" | "end" | "reject" };

/**
 * The Terms box (lib/terms.ts), between the launch screen and the site. skinScript decides before the first paint who gets it (html.terms-wait covers
 * the page, html.terms-no means nothing is recorded yet); while the launch screen plays, this fetches the box (TermsView.tsx, a separate download) and
 * a few funny names, and opens it once that's gone. If any of it can't be loaded the site simply opens: the visitor stays unagreed and unrecorded,
 * and is asked on the next page. Everything else on the page is `inert` while the box is up.
 */
export default function TermsBox() {
  const layer = useRef<HTMLDivElement>(null);
  const [View, setView] = useState<typeof import("./TermsView").default | null>(null);
  const [data, setData] = useState<TermsData | null>(null), [run, setRun] = useState({ n: 0, at: "box" as TermsStudioMsg["at"] });
  const [mode, setMode] = useState<"" | "real" | "show" | "studio">("");

  useEffect(() => {
    const h = document.documentElement.classList, framed = window.self !== window.top, studio = framed && new URLSearchParams(location.search).get("terms") === "studio";
    if (!studio && !h.contains("terms-wait")) return;
    (window as Window & { __lcTerms?: number }).__lcTerms = 1; // the page's first script stops watching over it
    let dead = false, cancel = () => {};
    const lift = () => h.remove("terms-wait");
    const got = Promise.race([
      Promise.all([import("./TermsView"), fetch("/api/terms").then((r) => r.json() as Promise<{ data: TermsData | null }>)]),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 15_000)),
    ]);
    if (studio) {
      let last = 0;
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
    got.then(([m, r]) => {
      if (dead) return;
      if (!r.data) { h.remove("terms-no"); lift(); return; } // it was switched off since this page was made
      cancel = onceWithout(["launching", "gate-p"], () => { setView(() => m.default); setData(r.data); setMode(h.contains("terms-no") ? "real" : "show"); });
    }).catch(lift);
    // agreed in another tab: this one opens too
    const other = (e: StorageEvent) => { if (e.key === "lc_terms" && e.newValue) { h.remove("terms-no"); lift(); setMode(""); } };
    addEventListener("storage", other);
    return () => { dead = true; cancel(); removeEventListener("storage", other); };
  }, []);

  // nothing behind the box can be reached with the keyboard or read out
  const up = mode === "real" || mode === "show";
  useEffect(() => {
    const me = layer.current;
    if (!up || !me) return;
    const rest = [...(me.parentElement?.children ?? [])].filter((e): e is HTMLElement => e instanceof HTMLElement && e !== me && !e.inert && !/^(STYLE|SCRIPT)$/.test(e.tagName));
    const free = onceWithout(["terms-wait"], () => rest.forEach((e) => { e.inert = false; }));
    rest.forEach((e) => { if (document.documentElement.classList.contains("terms-wait")) e.inert = true; });
    // a key pressed in here is for the box, not for the page's own shortcuts
    const mine = (e: Event) => { if (document.documentElement.classList.contains("terms-wait")) e.stopPropagation(); };
    me.addEventListener("keydown", mine);
    return () => { free(); rest.forEach((e) => { e.inert = false; }); me.removeEventListener("keydown", mine); };
  }, [up]);

  return <div ref={layer} className={`tmx${mode ? " on" : ""}`}>{View && data && mode && <View key={run.n} d={data} mode={mode} at={run.at} />}</div>;
}
