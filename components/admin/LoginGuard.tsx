"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toonVars } from "@/components/site/AwardToon";
import type { MascotSettings } from "@/lib/mascot";
import type { OpsSettings } from "@/lib/ops";
import { CAMERA, CUT, deskArt, FIG_TALL, GRIP, guardArt, H, LAMP, layer, LENS, TABLE, turn, type GuardLevel, type P } from "./loginArt";

/**
 * Mini Shourobh on guard at the sign-in page (2026-12-29, the owner's pick; `settings.ops.guard`, styles in app/loginGuard.css). **He gets more serious
 * with every wrong try** (the owner, the same day): he peeks over the card (1), comes with his torch (2), stands there with his arms crossed while the
 * page goes darker (3), points a pistol at whoever is reading, in shades under a slow red light, because one try is left (4), and then the lights go out and the page is an
 * interrogation room: a lamp swinging over the form, him behind a table with a case file (5), and the door shut while the place is locked out (`left`).
 * LoginBox.tsx decides which. **It's for fun:** the limits are the server's (`tryPin`, `loginLimit`), he never says which part was wrong, the words
 * beside him are decoration (the form says what happened), and the form can be read and used in every scene.
 *
 * His drawings are loginArt.ts. **He has one spot and one size, whatever happens** (the owner, 2026-12-30: "it should be fixed and totally unmovable"; until
 * then each scene had a place and a scale of its own, and a longer message made the card taller and him ride up with it):
 *  - on a wide screen without much room above the card he stands beside it, head to shoes, on a floor measured from the middle of the page (`floor`), never
 *    from the card, so a card that changes height leaves him alone;
 *  - elsewhere he stands behind the card, cut by its top edge; on a small phone the card moves down for him once, at the first wrong try (`--lgg-room`).
 * From the first wrong try to the fourth he's the same element (`lgg-him`): he peeks, takes his place, and from then on only his arms, his face and his
 * head change. The room (5) is another place, and it comes with the lights going out.
 *
 * He's beside the card in `.lgn-wrap`, which keeps still, so the card's shake after a wrong try isn't his. On another try at the same scene only his
 * bubble changes, with the new line.
 */
export type { GuardLevel } from "./loginArt";
type Lines = Pick<OpsSettings["guard"], "first" | "caught" | "stern" | "last" | "sit" | "locked">;
/** how much of him stands above the card at most (behind it, or behind his table), in the drawing's units: one number for every scene, so his size never changes */
const TALL = 220;
/** half the card at its tallest step (username and password). On a wide page this decides where he stands, so another step doesn't put him elsewhere */
const HALF_CARD = 280;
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
  const [fit, setFit] = useState<{ by: boolean; s: number; /** beside the card: how far below the middle of the page he stands */ floor: number; /** the card's top, and whether there's room for the door beside it */ top: number; wide: boolean } | null>(null);
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const seated = level === 5;
  useLayoutEffect(() => {
    const st = ref.current?.offsetParent?.parentElement;
    if (!st) return;
    st.dataset.lgg = String(level);
    return () => { delete st.dataset.lgg; };
  }, [level]);
  useLayoutEffect(() => {
    const box = ref.current?.offsetParent as HTMLElement | null, st = box?.parentElement;
    if (!box || !st) return;
    setStage(st);
    if (still) { setFit({ by: false, s: still, floor: 0, top: box.offsetTop, wide: false }); return; }
    const look = () => {
      st.style.removeProperty("--lgg-room");
      const mid = st.clientHeight / 2, wide = box.offsetLeft >= 340, floor = Math.min(232, mid - 16);
      const s = Math.min(0.95, ((wide ? Math.min(box.offsetTop, mid - HALF_CARD) : box.offsetTop) - 10) / TALL);
      if (wide && (seated || s < 0.7)) setFit({ by: true, s: Math.min(0.95, (mid + floor - 70) / FIG_TALL), floor, top: box.offsetTop, wide }); // 70: his bubble, over his head
      else if (s >= 0.6) setFit({ by: false, s, floor, top: box.offsetTop, wide });
      else { st.style.setProperty("--lgg-room", `${Math.ceil(TALL * 0.6) + 12}px`); setFit({ by: false, s: 0.6, floor, top: box.offsetTop, wide }); }
    };
    look();
    const ro = new ResizeObserver(look);
    ro.observe(box);
    window.addEventListener("resize", look);
    return () => { ro.disconnect(); window.removeEventListener("resize", look); st.style.removeProperty("--lgg-room"); };
  }, [seated, still]);

  const by = !!fit?.by;
  const art = useMemo(() => guardArt(m, level, by), [m, level, by]);
  const lens = art.arm?.lens;
  // the light: from the whole width of the lens, on the same turn as the arm that holds the torch, so it can never leave it
  const beam = useMemo(() => {
    if (!lens) return "";
    const wide = by ? 165 : 240, go = (q: P) => turn(q, lens.aim, lens.o), [a, b, c, d] = ([[LENS, -17], [LENS, 17], [LENS + 560, wide], [LENS + 560, -wide]] as P[]).map((q) => go(q).map((n) => n.toFixed(1)).join(",")), [p, q] = [go([LENS, 0]), go([LENS + 480, 0])];
    return layer(`<defs><linearGradient id="lggBeam" gradientUnits="userSpaceOnUse" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"><stop offset="0" stop-color="#fff1b8" stop-opacity=".75"/><stop offset=".4" stop-color="#fff1b8" stop-opacity=".26"/><stop offset="1" stop-color="#fff1b8" stop-opacity="0"/></linearGradient></defs><path d="M${a} L${b} L${c} L${d} Z" fill="url(#lggBeam)"/>`, `0 0 240 ${FIG_TALL}`);
  }, [lens, by]);
  const mins = `${left} minute${left === 1 ? "" : "s"}`, key = left && level === 5 ? "locked" : SAYS[level];
  const say = pickLine(lines[key], level === 5 && left ? 0 : Math.max(0, nth - level)).replaceAll("{min}", mins);
  return (
    <div ref={ref} className={`lgg lgg-l${level}${by ? " lgg-by" : ""}`} style={fit ? ({ ...toonVars(m), "--u": `${fit.s.toFixed(3)}px`, "--floor": `${fit.floor}px`, "--fig": seated ? H : FIG_TALL, "--cut": seated ? 200 : by ? FIG_TALL : CUT, "--edge": seated ? TABLE : CUT } as React.CSSProperties) : undefined} aria-hidden="true">
      {fit && <div className="lgg-all" key={`${seated}-${by}`}>
        <div className="lgg-fig">
          <div className="lgg-cut"><div className="lgg-him">
            <L c="lgg-body" svg={art.body} />
            {art.arms && <L c="lgg-arms" key={`arms${level}`} svg={art.arms} />}
            <L c="lgg-head" key={`head${level}`} about={[120, 152]} svg={art.head} />
            {art.arm && <L c={lens ? "lgg-fore" : "lgg-gun"} key={`arm${level}`} about={art.arm.about} svg={art.arm.svg} />}
          </div></div>
          {art.arm && beam && <Y c="lgg-fore" about={art.arm.about}><L c="lgg-beam" svg={beam} /></Y>}
          {seated && <><i className="lgg-table" /><L c="lgg-desk" svg={deskArt()} /></>}
        </div>
        {/* his hands on the edge while he peeks: both over the top, or one round the card's side */}
        {level === 1 && <><i className="lgg-grip lgg-ga" dangerouslySetInnerHTML={{ __html: HAND }} />{!by && <i className="lgg-grip lgg-gb" dangerouslySetInnerHTML={{ __html: HAND }} />}</>}
        <p className="lgg-say" key={nth}>{say}</p>
      </div>}
      {fit && stage && level > 2 && createPortal(<Room level={level} left={left} top={fit.top} wide={fit.wide} by={by} small={still} />, stage)}
    </div>
  );
}
const HAND = `<svg class="mz-svg" viewBox="-24 -20 48 40" aria-hidden="true" focusable="false">${GRIP}</svg>`; // the edge is its middle line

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
