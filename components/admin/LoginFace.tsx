"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Mini Shourobh in the sign-in page's tile, where the first letter of the owner's name was (2026-12-29, the owner: "add the mini me dp with animation to
 * make it more live"; `settings.ops.face`). **He has no tile of his own** (the owner, the same day: like a PNG, no green behind him): he stands cut out
 * on the page over a soft pool of light, and keeps that room whether he's here or out on guard, so the card is always one size.
 * His picture is made on the server (`faceArt` in loginArt.ts), so he's in the page from its first frame, and
 * app/login.css moves him (`lgf-`): he pops up and waves, breathes and blinks. His eyes follow the username as it's typed, and the mouse; he covers them
 * while the password or PIN is typed, and looks through his fingers when the password is shown.
 *
 * There's only one of him: on a wrong try he leaves (`out`) and stands guard (LoginGuard.tsx), and the words "on duty" rise where he stood, as lit
 * letters with no card behind them (the owner, 2026-12-29). With the guard off he only shakes his head.
 */
const SECRET = "[name=word], [name=pin], [name=pin2]";

export default function LoginFace({ art, vars, wait, out, no }: { art: string; vars: React.CSSProperties; /** the site is checking */ wait: boolean; out: boolean; /** changes with every wrong try nobody else reacts to */ no: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mood, setMood] = useState<"hi" | "look" | "hide" | "peek">("hi"), [nope, setNope] = useState(false);
  useEffect(() => {
    const tile = ref.current, box = tile?.parentElement;
    if (!tile || !box) return;
    const eyes = (x: number, y: number) => { tile.style.setProperty("--ex", `${x.toFixed(1)}px`); tile.style.setProperty("--ey", `${y.toFixed(1)}px`); };
    const born = performance.now();
    let raf = 0, t = 0;
    /** what's being typed in decides; asked a moment later, when the eye button has done its work */
    const settle = () => { window.clearTimeout(t); t = window.setTimeout(() => {
      const a = document.activeElement, sec = a?.matches(SECRET) ? a : a?.closest(".pw-in")?.querySelector(SECRET);
      if (sec) { setMood(sec.closest(".pnb") || sec.classList.contains("pw-mask") ? "hide" : "peek"); return; }
      setMood("look");
      if (a instanceof HTMLInputElement && a.name === "who") eyes((Math.min(a.value.length, 22) / 22 - 0.5) * 6.8, 3.4);
    }, 0); };
    // the page puts the cursor in a box by itself as it opens: that's no reason to stop waving
    const focus = () => { if (performance.now() - born > 2600) settle(); };
    const mouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const r = tile.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.max(60, Math.hypot(x, y)); eyes((x / d) * 3.4, (y / d) * 3.6); });
    };
    box.addEventListener("focusin", focus); box.addEventListener("focusout", focus); box.addEventListener("input", settle); box.addEventListener("click", focus);
    window.addEventListener("pointermove", mouse, { passive: true });
    return () => { window.clearTimeout(t); cancelAnimationFrame(raf); box.removeEventListener("focusin", focus); box.removeEventListener("focusout", focus); box.removeEventListener("input", settle); box.removeEventListener("click", focus); window.removeEventListener("pointermove", mouse); };
  }, []);
  useEffect(() => { if (!no) return; setNope(true); const t = setTimeout(() => setNope(false), 900); return () => clearTimeout(t); }, [no]);
  return (
    <div className={`lgn-key lgf${out ? " out" : ""}${wait ? " wait" : ""}${nope ? " nope" : ""}`} data-mood={wait ? "look" : mood} ref={ref} style={vars} aria-hidden="true">
      <span className="lgf-in"><b className="lgf-note">on<br />duty</b><span className="lgf-him" dangerouslySetInnerHTML={{ __html: art }} /></span>
    </div>
  );
}
