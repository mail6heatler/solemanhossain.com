"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { headParts } from "@/components/site/mascotPeek";
import { OFFICE, toonVars } from "@/components/site/AwardToon";
import type { MascotSettings } from "@/lib/mascot";
import type { OpsSettings } from "@/lib/ops";

/**
 * Mini Shourobh on guard at the sign-in page (2026-12-29, the owner's pick; `settings.ops.guard`, styles in app/loginGuard.css). A wrong password,
 * PIN or code brings him up from behind the card, eyes going left and right (1); the next ones with a torch he sweeps over it (2); and while the
 * place is locked out he stands there in cap and shades, saying how long is left (3). **It's for fun:** the lock itself is on the server
 * (`loginBlocked`), and he never says which part was wrong. The words beside him are decoration too; the form says what happened.
 *
 * He stands on the card's top edge where there's room above it, beside the card on a wide but short screen, and on a small phone the card
 * moves down a little for him (`--lgg-room`). One drawing in the rig's coordinates (22,16 to 218,186), cut by the box he looks out of.
 */
export type GuardLevel = 1 | 2 | 3;
type Lines = Pick<OpsSettings["guard"], "first" | "caught" | "locked">;
/** how much of him shows, in his drawing's units: up to his nose, his whole head, head and shoulders; and how far he leans out from the side */
const TALL = [0, 104, 136, 170], WIDE = [0, 130, 150, 196];
const versions = (t: string) => t.split("|").map((x) => x.trim()).filter(Boolean);
export const pickLine = (t: string, i = Math.floor(Math.random() * 99)) => { const v = versions(t); return v[i % (v.length || 1)] ?? ""; };

const brows = (l: string, r: string) => (s: string) => s.replace("M92,86 Q102,79 113,84", l).replace("M127,84 Q138,79 148,86", r);
const mouth = (d: string) => (s: string) => s.replace("M108,130 Q120,139 132,130", d);
/** his face for each: one brow up and a crooked mouth, both brows up, and nothing at all behind the shades */
const FACE: Record<GuardLevel, (s: string) => string> = {
  1: (s) => mouth("M110,132 Q121,132 131,127")(brows("M92,80 Q102,71 113,77", "M127,87 Q138,83 148,89")(s)),
  2: (s) => brows("M92,81 Q102,72 113,78", "M127,78 Q138,72 148,81")(s),
  3: (s) => mouth("M110,131 H130")(s).replaceAll("#c9412f", "#141d33"),
};
/** the earpiece every guard has, and his badge */
const KIT = `<path d="M74,108 q-6,5 0,10 q6,5 0,10 q-6,5 1,11 l10,16" fill="none" stroke="#dfe6ee" stroke-width="2" stroke-linecap="round"/><path class="zo" stroke-width="1.4" fill="#ffd34d" d="M72,172 l2.8,5.8 6.2,.8 -4.6,4.3 1.2,6.3 -5.6,-3.1 -5.6,3.1 1.2,-6.3 -4.6,-4.3 6.2,-.8 Z"/>`;
const FINGERS = <svg viewBox="0 0 34 17" aria-hidden="true"><g fill="var(--mz-skin)" stroke="var(--mz-ink)" strokeWidth="1.8">{[1.5, 9.2, 16.9, 24.6].map((x, i) => <rect key={x} x={x} y={i === 0 || i === 3 ? 2.6 : 1} width="7.6" height={i === 0 || i === 3 ? 12 : 14.6} rx="3.8" />)}</g></svg>;
const TORCH = (
  <svg viewBox="0 0 40 78" aria-hidden="true">
    <path d="M13 3 h14 a2 2 0 0 1 2 2 v42 h-18 V5 a2 2 0 0 1 2-2 Z" fill="#3a4350" stroke="var(--mz-ink)" strokeWidth="2" />
    <path d="M11 47 h18 l7 17 H4 Z" fill="#566273" stroke="var(--mz-ink)" strokeWidth="2" /><ellipse cx="20" cy="65" rx="16" ry="4.6" fill="#fff3b8" stroke="var(--mz-ink)" strokeWidth="2" />
    <g fill="var(--mz-skin)" stroke="var(--mz-ink)" strokeWidth="1.8">{[11, 18.4, 25.8, 33.2].map((y) => <rect key={y} x="7" y={y} width="26" height="7.8" rx="3.9" />)}</g>
  </svg>
);

export default function LoginGuard({ m, lines, level, turn, left = 0, still }: {
  m: MascotSettings; lines: Lines; level: GuardLevel; /** wrong tries so far: each one brings him up again */ turn: number; /** minutes left on the lock */ left?: number;
  /** a fixed size, for the preview in Settings */ still?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ side: boolean; s: number } | null>(still ? { side: false, s: still } : null);
  useLayoutEffect(() => {
    const box = ref.current?.offsetParent as HTMLElement | null, stage = box?.parentElement;
    if (still || !box || !stage) return;
    const look = () => {
      stage.style.removeProperty("--lgg-room");
      const s = Math.min(0.95, (box.offsetTop - 12) / 170);
      if (s >= 0.6) setFit({ side: false, s });
      else if (box.offsetLeft >= 330) setFit({ side: true, s: 0.95 });
      else { stage.style.setProperty("--lgg-room", `${Math.ceil(TALL[level] * 0.6) + 14}px`); setFit({ side: false, s: 0.6 }); }
    };
    look();
    // the card grows as the message comes; its place on the stage is asked again then, not while anything moves
    const ro = new ResizeObserver(look);
    ro.observe(box);
    window.addEventListener("resize", look);
    stage.dataset.lgg = String(level);
    return () => { ro.disconnect(); window.removeEventListener("resize", look); stage.style.removeProperty("--lgg-room"); delete stage.dataset.lgg; };
  }, [level, still]);

  const art = useMemo(() => {
    const h = headParts(level === 3 ? { ...m, hat: "cap", glasses: "shades" } : m, `lgg${level}`);
    return `<svg class="mz-svg" viewBox="22 16 196 170" aria-hidden="true" focusable="false"><defs>${h.defs}</defs>${OFFICE}${FACE[level](h.shapes)}${level === 3 ? KIT : ""}</svg>`;
  }, [m, level]);
  const say = level === 3 ? pickLine(lines.locked, 0).replaceAll("{min}", `${left} minute${left === 1 ? "" : "s"}`) : level === 2 ? pickLine(lines.caught, Math.max(0, turn - 2)) : pickLine(lines.first, turn - 1);
  const size = fit && ({ ...toonVars(m), "--s": fit.s, "--tall": `${(fit.side ? 170 : TALL[level]) * fit.s}px`, "--wide": `${(fit.side ? WIDE[level] : 196) * fit.s}px`, ...(level === 3 ? { "--mz-acc": "#243556" } : {}) } as React.CSSProperties);
  return (
    <div ref={ref} className={`lgg lgg-l${level}${fit?.side ? " lgg-by" : ""}`} style={size ?? undefined} aria-hidden="true">
      {fit && <div key={`${level}-${turn}-${fit.side}`}>
        <div className="lgg-cut"><div className="lgg-him" dangerouslySetInnerHTML={{ __html: art }} /></div>
        {level < 3 && <i className="lgg-hand lgg-hb">{FINGERS}</i>}
        {level === 1 && <i className="lgg-hand lgg-ha">{FINGERS}</i>}
        {level === 2 && <div className="lgg-torch"><i className="lgg-beam" />{TORCH}</div>}
        <p className="lgg-say">{say}</p>
      </div>}
    </div>
  );
}
