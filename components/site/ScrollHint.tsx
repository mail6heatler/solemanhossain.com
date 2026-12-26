"use client";
import { useEffect, useState } from "react";

/** The moving part of every scroll hint: a mouse whose wheel rolls, or on touch screens arrows running down (app/scrollhint.css). */
export const ScrollIcon = () => <i className="sh-ic lc-rest" aria-hidden><i /><i /><i /></i>;

type Stop = { slug: string; label: string; emoji: string };
type View = { on: boolean; mini: boolean; to: string; word: string; text: string; up: number; x: number };

/** What can already be sitting at the bottom of the screen; the hint goes above it. */
const FLOOR = ".bbar, .pm-sheet, .iab-bar";

/**
 * "There's more down there" (the owner's request, 2026-12-26). Every homepage section fills the screen, so nothing showed that the page
 * goes on. Whenever the page rests, a small button at the bottom says what's next and goes there; the hero has its own (`.scrollcue` in
 * HeroView, whose words are edited with the hero). It leaves while the page moves, while someone types, and at the end of the page.
 *
 * It never sits on content: with something under it (the page stopped between two sections) it's only a small arrow that lets clicks
 * through and goes after a moment. Everything is measured once per rest, never while scrolling.
 */
export default function ScrollHint({ onHome, stops }: { onHome: boolean; stops: Stop[] }) {
  const [v, setV] = useState<View>({ on: false, mini: false, to: "", word: "", text: "", up: 8, x: 0 });

  useEffect(() => {
    let rest = 0, fade = 0, shown = false, twice = false;
    const off = () => { clearTimeout(fade); if (shown) { shown = false; setV((p) => ({ ...p, on: false })); } };
    const look = () => {
      const html = document.documentElement, busy = document.activeElement?.matches("input, textarea, select, [contenteditable=true]");
      if (document.hidden || busy || html.classList.contains("launching") || document.querySelector("dialog[open]")) return off();
      if (document.querySelector(".site-toast.on")) { off(); return wait(900); } // a message has the same spot for a moment
      const vh = window.innerHeight, left = html.scrollHeight - window.scrollY - vh;
      if (left < 80) return off();

      let to = "", word = "", text = "More below";
      if (onHome) {
        const secs = Array.from(document.querySelectorAll<HTMLElement>("section.chap"));
        const at = secs.reduce((n, el, i) => (el.getBoundingClientRect().top <= vh / 2 ? i : n), -1);
        if (at < 0 && document.querySelector<HTMLElement>("#hero .scrollcue")?.offsetHeight) return off(); // the hero says it itself
        const next = secs[at + 1], stop = next && stops.find((s) => s.slug === next.id);
        if (next) { to = `#${next.id}`; word = "Next"; text = stop ? `${stop.emoji} ${stop.label}`.trim() : next.id; }
        else text = "One last thing";
      } else if (window.scrollY > 80) return off(); // on a page that reads down, one hint at the top is enough

      const mid = window.innerWidth / 2;
      let up = 8, x = 0;
      document.querySelectorAll<HTMLElement>(FLOOR).forEach((el) => { const r = el.getBoundingClientRect(); if (r.height && r.top < vh) up = Math.max(up, vh - r.top + 8); });
      // "2 others here" (live cursors) has the same spot: beside it on a wide screen, above it on a phone
      const crowd = document.querySelector<HTMLElement>(".lcr-pill:not([hidden])")?.getBoundingClientRect();
      if (crowd?.height) { if (window.innerWidth > 760) x = -Math.round(crowd.width / 2 + 120); else up = Math.max(up, vh - crowd.top + 8); }
      const under = [-80, -40, 0, 40, 80].flatMap((dx) => [6, 24].flatMap((dy) => document.elementsFromPoint(mid + x + dx, vh - up - dy)));
      const mini = under.some((el) => {
        if (el.closest(".shint, .mz-layer")) return false;
        if (!onHome) return el.matches("img, video, input, textarea, svg, a, button") || Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.nodeValue?.trim()); // a picture, or anything with words of its own
        const box = el.closest(".chap-inner, .ft2-stage"); return !!box && box !== el;
      });

      clearTimeout(fade);
      if (mini) fade = window.setTimeout(off, onHome ? 2600 : 6000);
      shown = true;
      setV({ on: true, mini, to, word, text, up, x });
      if (!twice && !mini) { twice = true; rest = window.setTimeout(look, 1600); } // once more, in case a late picture or font moved things
    };
    const wait = (ms: number) => { clearTimeout(rest); rest = window.setTimeout(look, ms); };
    const again = () => { twice = false; wait(420); };
    const moved = () => { off(); again(); };

    wait(1800);
    window.addEventListener("scroll", moved, { passive: true });
    window.addEventListener("lc-toast", moved);
    const more = ["resize", "lc-fit", "lc-launch-done", "focusin", "focusout"];
    more.forEach((e) => window.addEventListener(e, again));
    document.addEventListener("visibilitychange", again);
    return () => {
      clearTimeout(rest); clearTimeout(fade);
      window.removeEventListener("scroll", moved); window.removeEventListener("lc-toast", moved); more.forEach((e) => window.removeEventListener(e, again)); document.removeEventListener("visibilitychange", again);
    };
  }, [onHome, stops]);

  const go = (e: React.MouseEvent) => {
    if (v.to) return; // a section: the link itself
    e.preventDefault();
    window.scrollTo({ top: onHome ? document.documentElement.scrollHeight : window.scrollY + window.innerHeight * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return (
    <a className={`shint${v.on ? " on" : ""}${v.mini ? " mini" : ""}`} href={v.to || "#"} onClick={go} aria-label={v.word ? `Next: ${v.text}` : v.text}
      style={{ "--sh-up": `${v.up}px`, "--sh-x": `${v.x}px` } as React.CSSProperties}>
      <span className="sh-in"><ScrollIcon /><span className="sh-t">{v.word && <small>{v.word}</small>}{v.text}</span></span>
    </a>
  );
}
