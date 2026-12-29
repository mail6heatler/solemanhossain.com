"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toonVars } from "@/components/site/AwardToon";
import type { MascotSettings } from "@/lib/mascot";
import type { OpsSettings } from "@/lib/ops";
import { CAMERA, deskArt, GRIP, guardArt, LAMP, layer, LENS, TABLE, torchArt, TORCH_ABOVE, TORCH_BESIDE, turn, type GuardLevel, type P } from "./loginArt";

/**
 * Mini Shourobh on guard at the sign-in page (2026-12-29, the owner's pick; `settings.ops.guard`, styles in app/loginGuard.css). **He gets more serious
 * with every wrong try** (the owner, the same day): he peeks over the card (1), comes with his torch (2), stands there with his arms crossed while the
 * page goes darker (3), leans in close in shades under a slow red light, because one try is left (4), and then the lights go out and the page is an
 * interrogation room: a lamp swinging over the form, him behind a table with a case file (5), and the door shut while the place is locked out (`left`).
 * LoginBox.tsx decides which. **It's for fun:** the limits are the server's (`tryPin`, `loginBlocked`), he never says which part was wrong, the words
 * beside him are decoration (the form says what happened), and the form can be read and used in every scene.
 *
 * His drawings are loginArt.ts. He's above the card where there's room, beside it (`by`) on a wide but short screen, and in the room beside it
 * wherever there's width; on a small phone the card moves down for him (`--lgg-room`). The room itself goes behind the card, in the page's stage.
 *
 * **He arrives once per scene** (2026-12-29, the owner: in the interrogation room he popped away and came back on every wrong try). The drawing is
 * built again only when the scene changes (`level`, or which side he's on), never on another try at the same one; then he answers where he stands
 * instead: `lgg-again` on the stage for a second shakes his head and jolts the lamp, and his bubble pops with the new line.
 */
export type { GuardLevel } from "./loginArt";
type Lines = Pick<OpsSettings["guard"], "first" | "caught" | "stern" | "last" | "sit" | "locked">;
/** above the card: where his drawing is cut by its edge, and how much bigger he is (he leans in); beside it he's drawn whole */
const CUT = [0, 113, 206, 226, 184, TABLE], ZOOM = [0, 1, 1, 1, 1.45, 1];
/** how much of him stands above the card; leaning in, his head hangs lower */
const tall = (l: GuardLevel) => (CUT[l] - (l === 4 ? 58 : 14)) * ZOOM[l];
const versions = (t: string) => t.split("|").map((x) => x.trim()).filter(Boolean);
export const pickLine = (t: string, i = Math.floor(Math.random() * 99)) => { const v = versions(t); return v[i % (v.length || 1)] ?? ""; };
const SAYS = ["first", "first", "caught", "stern", "last", "sit"] as const;
/** a layer of the drawing; `about` is the point it turns round, in the drawing's units */
const L = ({ svg, c = "", about }: { svg: string; c?: string; about?: P }) => <div className={`lgg-y ${c}`} style={about && { transformOrigin: `calc(${about[0].toFixed(1)} * var(--u)) calc(${about[1].toFixed(1)} * var(--u))` }} dangerouslySetInnerHTML={{ __html: svg }} />;
const Y = ({ c, about, children }: { c: string; about: P; children: React.ReactNode }) => <div className={`lgg-y ${c}`} style={{ transformOrigin: `calc(${about[0].toFixed(1)} * var(--u)) calc(${about[1].toFixed(1)} * var(--u))` }}>{children}</div>;

export default function LoginGuard({ m, lines, level, turn: nth, left = 0, still }: {
  m: MascotSettings; lines: Lines; level: GuardLevel; /** wrong tries so far: each one brings him up again */ turn: number; /** minutes left on the lock */ left?: number;
  /** a fixed size, for the preview in Settings */ still?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ by: boolean; s: number; /** the card's top, and whether there's room for the door beside it */ top: number; wide: boolean } | null>(null);
  const [stage, setStage] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const box = ref.current?.offsetParent as HTMLElement | null, st = box?.parentElement;
    if (!box || !st) return;
    setStage(st);
    st.dataset.lgg = String(level);
    const done = () => { st.style.removeProperty("--lgg-room"); st.classList.remove("lgg-again"); delete st.dataset.lgg; };
    if (still) { setFit({ by: false, s: still, top: box.offsetTop, wide: false }); return done; }
    const look = () => {
      st.style.removeProperty("--lgg-room");
      const s = Math.min(0.95, (box.offsetTop - 10) / tall(level)), wide = box.offsetLeft >= 340;
      if (wide && (level === 5 || s < 0.7)) setFit({ by: true, s: 0.95, top: box.offsetTop, wide });
      else if (s >= 0.6) setFit({ by: false, s, top: box.offsetTop, wide });
      else { st.style.setProperty("--lgg-room", `${Math.ceil(tall(level) * 0.6) + 12}px`); setFit({ by: false, s: 0.6, top: box.offsetTop, wide }); }
    };
    look();
    // the card grows as the message comes; its place on the stage is asked again then, not while anything moves
    const ro = new ResizeObserver(look);
    ro.observe(box);
    window.addEventListener("resize", look);
    return () => { ro.disconnect(); window.removeEventListener("resize", look); done(); };
  }, [level, still]);

  // another wrong try at the same scene: he stays where he is and answers (app/loginGuard.css, .lgg-again)
  const was = useRef({ nth, level });
  useEffect(() => {
    const p = was.current;
    was.current = { nth, level };
    if (!stage || p.level !== level || p.nth === nth) return;
    stage.classList.remove("lgg-again");
    void stage.offsetWidth; // so it plays again when it's already on
    stage.classList.add("lgg-again");
    const t = setTimeout(() => stage.classList.remove("lgg-again"), 1000);
    return () => { clearTimeout(t); stage.classList.remove("lgg-again"); };
  }, [nth, level, stage]);

  const by = !!fit?.by;
  const art = useMemo(() => guardArt(m, level, by), [m, level, by]);
  const arm = by ? TORCH_BESIDE : TORCH_ABOVE, torch = useMemo(() => (level === 2 ? torchArt(arm) : null), [level, arm]);
  // the light: from the whole width of the lens, in the hand's own layers, so it can never leave the torch
  const beam = useMemo(() => {
    const [a, b, c, d] = ([[LENS, -29], [LENS, -5], [LENS + 560, 150], [LENS + 560, -184]] as P[]).map((q) => turn(q, arm.aim, arm.w).map((n) => n.toFixed(1)).join(","));
    const [p, q] = [turn([LENS, -17], arm.aim, arm.w), turn([LENS + 480, -17], arm.aim, arm.w)];
    return layer(`<defs><linearGradient id="lggBeam" gradientUnits="userSpaceOnUse" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"><stop offset="0" stop-color="#fff1b8" stop-opacity=".75"/><stop offset=".4" stop-color="#fff1b8" stop-opacity=".26"/><stop offset="1" stop-color="#fff1b8" stop-opacity="0"/></linearGradient></defs><path d="M${a} L${b} L${c} L${d} Z" fill="url(#lggBeam)"/>`);
  }, [arm]);
  const mins = `${left} minute${left === 1 ? "" : "s"}`, key = left && level === 5 ? "locked" : SAYS[level];
  const say = pickLine(lines[key], level === 5 && left ? 0 : Math.max(0, nth - level)).replaceAll("{min}", mins);
  const u = fit ? fit.s * (by && level === 4 ? 1.25 : ZOOM[level]) : 0;
  return (
    <div ref={ref} className={`lgg lgg-l${level}${by ? " lgg-by" : ""}`} style={fit ? ({ ...toonVars(m), "--u": `${u.toFixed(3)}px`, "--cut": by && level !== 5 ? 250 : CUT[level] === TABLE ? 200 : CUT[level], "--edge": CUT[level] } as React.CSSProperties) : undefined} aria-hidden="true">
      {fit && <div className="lgg-all" key={`${level}-${by}`}>
        <div className="lgg-fig">
          <div className="lgg-cut"><div className="lgg-him">
            <L c="lgg-body" svg={art.body} />{level !== 4 && <L c="lgg-head" about={[120, 152]} svg={art.head} />}
            {torch && <Y c="lgg-fore" about={arm.e}><L svg={torch.sleeve} /><L c="lgg-wrist" about={arm.w} svg={torch.hand} /></Y>}
          </div></div>
          {torch && <Y c="lgg-fore" about={arm.e}><Y c="lgg-wrist" about={arm.w}><L c="lgg-beam" svg={beam} /></Y></Y>}
          {level === 5 && <><i className="lgg-table" /><L c="lgg-desk" svg={deskArt()} /></>}
        </div>
        {/* a hand on the edge only where he peeks: his arms are behind the card there. Leaning in, his own forearms go down behind it instead */}
        {level === 1 && <><i className="lgg-grip lgg-ga" dangerouslySetInnerHTML={{ __html: HAND }} /><i className="lgg-grip lgg-gb" dangerouslySetInnerHTML={{ __html: HAND }} /></>}
        {level === 4 && <div className="lgg-fig lgg-loom"><L c="lgg-head" about={[120, 152]} svg={art.head} /></div>}
        <p className="lgg-say" key={nth}>{say}</p>
      </div>}
      {fit && stage && level > 2 && createPortal(<Room level={level} left={left} top={fit.top} wide={fit.wide} by={by} small={still} />, stage)}
    </div>
  );
}
const HAND = `<svg class="mz-svg" viewBox="-24 -38 48 53" aria-hidden="true" focusable="false">${GRIP}</svg>`; // room above the hand for its shirt cuff

/** what the page turns into behind the card: darker (3), a slow red light (4), the interrogation room (5) */
function Room({ level, left, top, wide, by, small }: { level: GuardLevel; left: number; top: number; wide: boolean; by: boolean; small?: number }) {
  const [out, setOut] = useState(true);
  useEffect(() => { const t = setTimeout(() => setOut(false), 1200); return () => clearTimeout(t); }, []);
  if (level < 5) return <div className="lgr" aria-hidden="true"><i className="lgr-dark" />{level === 4 && <i className="lgr-red" />}</div>;
  return (
    <div className={`lgr lgr-room${left ? " lgr-shut" : ""}${by ? "" : " lgr-up"}`} style={{ "--k": small ?? (by ? Math.min(1, Math.max(0.55, (top - 6) / 74)) : 1), "--cord": `${Math.max(4, (by ? Math.min(top - 80, 120) : 4))}px` } as React.CSSProperties} aria-hidden="true">
      <i className="lgr-wall" />
      {wide && <>
        <i className="lgr-glass" />
        <span className="lgr-cam" dangerouslySetInnerHTML={{ __html: CAMERA }} />
        <div className="lgr-door"><b className="lgr-sign">{left ? `LOCKED · ${left} MIN` : "EXIT"}</b><i className="lgr-hall" /><i className="lgr-leaf"><s /><u /></i></div>
      </>}
      <div className="lgr-lamp"><i className="lgr-cone" /><i className="lgr-cord" /><span dangerouslySetInnerHTML={{ __html: LAMP }} /></div>
      {out && <i className="lgr-out" />}
    </div>
  );
}
