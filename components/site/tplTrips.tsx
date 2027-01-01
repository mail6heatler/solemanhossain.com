import type { TripTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import { fit, times } from "./tplMade";
import { HOOKS, PACKED, STAMPS, initials, kmOf, roomOf } from "./tplParts";

/**
 * The six things of Adventures' template collection (lib/cardTemplates.ts), drawn at rest: an open suitcase, a plane's window, a river launch, a passport, a
 * milestone by the road, a hotel's rack of keys. app/tplTrips.css styles them and tplEngine.ts moves them, by their `data-lf`. What's `tpc-o` is the thing
 * itself: it takes the owner's colour and material. Without a picture the thing stands alone and bigger (`alone`), as in the other sections. No stamp, launch or
 * hotel here is a real one's.
 */
const INK = "#1d1712", S = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round", strokeLinecap: "round" } as const;
/** a label's lettering: its longest word, so none splits, and how much there is of it (it's often the Place) */
const sign = (t: string) => ({ ...fit(t), "--ll": Math.max(4, [...t].length) }) as React.CSSProperties;

/** six packed things: a folded shirt, a pair of shoes, a book, a bottle, a camera, a rolled towel */
const THINGS: React.ReactNode[] = [
  <><path d="M6 14L16 7H32L42 14V39H6Z" fill="#3b6ea5" {...S} /><path d="M17 7L24 15L31 7" fill="#f4efe2" {...S} /><path d="M24 15V39" stroke={INK} strokeWidth="1.600" /><path d="M24 21h.1M24 28h.1" stroke="#f4efe2" strokeWidth="3" strokeLinecap="round" /></>,
  <><path d="M4 30Q4 19 12 20L20 25Q25 27 25 33V37H4Z" fill="#f4efe2" {...S} /><path d="M4 33H25V38H4Z" fill="#c8402a" {...S} /><path d="M22 23Q22 11 30 12L38 17Q44 19 44 26V31H24Z" fill="#f4efe2" {...S} /><path d="M24 27H44V32H24Z" fill="#c8402a" {...S} /></>,
  <><path d="M9 6H36Q40 6 40 10V39H13Q9 39 9 35Z" fill="#c8402a" {...S} /><path d="M9 35Q9 31 13 31H40V39H13Q9 39 9 35Z" fill="#f4efe2" {...S} /><path d="M17 14H32M17 20H27" stroke="#f7dca0" strokeWidth="2.600" strokeLinecap="round" /></>,
  <><path d="M19 4H29V10L33 16V39Q33 41 31 41H17Q15 41 15 39V16L19 10Z" fill="#3f8a5f" {...S} /><path d="M18 3H30V8H18Z" fill="#24303a" {...S} /><path d="M15 21H33V32H15Z" fill="#f4efe2" {...S} /></>,
  <><path d="M4 14H14L17 8H31L34 14H44V38H4Z" fill="#2b333b" {...S} /><circle cx="24" cy="25" r="9" fill="#9fc3da" {...S} /><circle cx="24" cy="25" r="4" fill="#1b2a36" /><path d="M8 19H13" stroke="#e7b43c" strokeWidth="3" strokeLinecap="round" /></>,
  <><path d="M10 12H36Q44 12 44 24T36 37H10Z" fill="#e7b43c" {...S} /><ellipse cx="11" cy="24.500" rx="7.500" ry="12.500" fill="#f2cf6e" {...S} /><path d="M11 18Q15 24 11 31Q7 27 9 22" fill="none" stroke={INK} strokeWidth="1.800" strokeLinecap="round" /><path d="M25 12.500V36.500M31 12.500V36.500" stroke="#fff3cf" strokeWidth="2.400" /></>,
];
const Wing = () => <svg className="plw-wing" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden><path d="M200 90L40 34L22 8L12 6L24 42L96 90Z" fill="#dfe6ec" stroke="#6d7b88" strokeWidth="1.500" vectorEffect="non-scaling-stroke" /><path d="M22 8L12 6L24 42L36 46L40 34Z" fill="var(--t)" /><path d="M70 52L128 90M104 59L162 90" stroke="#9aa8b4" strokeWidth="1.500" vectorEffect="non-scaling-stroke" /></svg>;
/** the far bank, drawn twice so it can slide by without an end */
const Bank = () => (
  <svg className="lnc-bank" data-lf="bank" viewBox="0 0 640 40" preserveAspectRatio="none" aria-hidden>
    {[0, 320].map((x) => <g key={x} transform={`translate(${x} 0)`}>
      <path d="M0 28Q40 20 90 25T180 22T270 26T320 28V40H0Z" fill="#3d7d52" /><path d="M0 33Q80 27 160 32T320 33V40H0Z" fill="#2c5f3f" />
      {[18, 62, 140, 152, 236, 300].map((c, i) => <g key={c}><path d={`M${c} 30V${14 - (i % 2) * 4}`} stroke="#5b432b" strokeWidth="2" /><path d={`M${c} ${14 - (i % 2) * 4}q-10 -5 -13 2M${c} ${14 - (i % 2) * 4}q10 -5 13 2M${c} ${14 - (i % 2) * 4}q-5 -9 -12 -8M${c} ${14 - (i % 2) * 4}q5 -9 12 -8`} fill="none" stroke="#2f7a4b" strokeWidth="3" strokeLinecap="round" /></g>)}
      <path d="M92 29V21L103 15L114 21V29Z" fill="#c98b56" stroke={INK} strokeWidth="1.200" /><path d="M89 22L103 13L117 22Z" fill="#9aa5ad" stroke={INK} strokeWidth="1.200" /><path d="M196 30V22L210 17L224 22V30Z" fill="#b5664a" stroke={INK} strokeWidth="1.200" /><path d="M193 23L210 14L227 23Z" fill="#8f9aa3" stroke={INK} strokeWidth="1.200" />
    </g>)}
  </svg>
);
const Launch = () => (
  <svg className="lnc-hull" viewBox="0 0 320 118" aria-hidden>
    <path d="M96 20V6H116V20Z" fill="var(--t)" {...S} /><path d="M96 10H116V14H96Z" fill="#fff6dc" stroke={INK} strokeWidth="1.400" />
    <path d="M286 62L262 18M262 18L70 20L34 62" fill="none" stroke={INK} strokeWidth="1.200" />{[84, 108, 132, 156, 180, 204, 228].map((x, i) => <path key={x} d={`M${x} 19.500L${x + 7} 28L${x + 13} 19Z`} fill={["#e7b43c", "#3f8a5f", "var(--t)"][i % 3]} stroke={INK} strokeWidth="1" />)}
    <path d="M212 40V24H252L262 40Z" fill="var(--of)" {...S} /><path d="M232 29H249L254 36H232ZM217 29H227V36H217Z" fill="#2b4a5c" stroke={INK} strokeWidth="1.400" />
    <path d="M58 40H272V58H58Z" fill="var(--of)" {...S} /><path d="M36 58H286V77H36Z" fill="var(--of)" {...S} />
    <path d="M50 38H278V42H50ZM28 56H292V60H28Z" fill="var(--t)" stroke={INK} strokeWidth="1.400" />
    {times(9).map((i) => <path key={i} d={`M${68 + i * 22} 46H${82 + i * 22}V54H${68 + i * 22}Z`} fill={i % 4 === 2 ? "#f6d06b" : "#2b4a5c"} stroke={INK} strokeWidth="1.300" />)}
    {times(11).map((i) => <path key={i} d={`M${45 + i * 21.5} 64H${59 + i * 21.5}V77H${45 + i * 21.5}Z`} fill={i % 5 === 1 ? "#f6d06b" : "#2b4a5c"} stroke={INK} strokeWidth="1.300" />)}
    <path d="M6 76H316L296 112H30Q14 108 6 76Z" fill="var(--t)" {...S} /><path d="M6 76H316L313.500 82H8Z" fill="#fff6dc" stroke={INK} strokeWidth="1.400" /><path d="M22 105H300L296 112H30Q25 110 22 105Z" fill="#000" opacity=".3" />
  </svg>
);
const Wave = ({ k }: { k: string }) => <svg className={`lnc-wave ${k}`} data-lf="wave" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden><path d={`M0 9${times(10).map((i) => `q10 ${i % 2 ? 7 : -7} 20 0t20 0`).join("")}V20H0Z`} /></svg>;
const Stamper = () => <svg className="psp-hand" data-lf="hand" viewBox="0 0 70 84" aria-hidden><path d="M26 22Q20 4 35 4T44 22Q40 34 42 48H28Q30 34 26 22Z" fill="#a9662f" {...S} /><path d="M30 10Q28 18 31 26" fill="none" stroke="#e5b27a" strokeWidth="3" strokeLinecap="round" /><path d="M12 48H58Q62 48 62 52V68H8V52Q8 48 12 48Z" fill="#8a4f22" {...S} /><path d="M8 68H62V78H8Z" fill="#2b2420" {...S} /></svg>;
const KeyArt = ({ className }: { className?: string }) => <svg className={className} viewBox="0 0 34 70" aria-hidden><path d="M17 30V64M17 50H27V57H17M17 60H24V66H17" fill="none" stroke={INK} strokeWidth="9" strokeLinejoin="round" /><path d="M17 30V64M17 51H25V56H17M17 60H23V64H17" fill="none" stroke="#e2b747" strokeWidth="5" strokeLinejoin="round" /><circle cx="17" cy="18" r="12" fill="none" stroke={INK} strokeWidth="9" /><circle cx="17" cy="18" r="12" fill="none" stroke="#e2b747" strokeWidth="5" /><path d="M8.500 12Q12 6.500 18 7" fill="none" stroke="#fff3c0" strokeWidth="2" strokeLinecap="round" /></svg>;
const Bell = () => <svg className="krk-bell" data-lf="bell" viewBox="0 0 60 44" aria-hidden><path d="M8 33Q8 12 30 12T52 33Z" fill="#e2b747" {...S} /><path d="M16 28Q18 18 28 17" fill="none" stroke="#fff3c0" strokeWidth="3.600" strokeLinecap="round" /><path d="M30 12V6M25 5H35" stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d="M4 33H56V40H4Z" fill="#2b2420" {...S} /></svg>;

export const TRIP_STAGES: Record<TripTemplate, (s: Stage) => React.ReactNode> = {
  packcase: ({ shot, rows, words, label, badge, alone, tab, p }) => (
    <div className="tpc-st"><div className={`pck${alone ? "" : " has"}`}>
      <div className="pck-lid tpc-o" {...p("tp-obj")}>
        <i className="pck-lining" aria-hidden />
        {!alone && <div className="pck-pic">{shot}</div>}
        <div className="pck-tag" data-lf="tag"><span className="pck-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>{words("pck-say", "Nearly packed")}</div>
      </div>
      <i className="pck-hinge" aria-hidden />
      <div className="pck-base tpc-o" data-lf="base">
        <div className="pck-row">
          {(rows.length ? rows.slice(0, PACKED) : times(PACKED).map(() => ({ t: "", s: "" }))).map((r, i) => (
            <button key={i} type="button" className={`pck-i pj-hot${i ? "" : " on"}`} data-lf="pick" aria-label={r.t || `Thing ${i + 1}`} {...tab}><span>{i + 1}</span><svg viewBox="0 0 48 44" aria-hidden>{THINGS[i]}</svg></button>
          ))}
        </div>
        <i className="pck-lip" aria-hidden /><i className="pck-lock a" aria-hidden /><i className="pck-lock b" aria-hidden /><i className="pck-hold" aria-hidden />
      </div>
    </div></div>
  ),

  planewin: ({ shot, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className={`plw${alone ? "" : " has"}`}>
      <div className="plw-wall tpc-o" data-lf="wall" {...p("tp-obj")}>
        <div className="plw-hole">
          <span className="plw-sky" data-lf="sky" aria-hidden><i className="plw-c a" /><i className="plw-c b" /><i className="plw-c c" /><Wing /></span>
          {!alone && <div className="plw-pic">{shot}</div>}
          <i className="plw-shade" data-lf="shade" aria-hidden />
        </div>
      </div>
      <div className="plw-bar"><span className="plw-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>{words("plw-say", "Window seat")}</div>
    </div></div>
  ),

  ferry: ({ shot, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className={`lnc${alone ? "" : " has"}`}>
      {!alone && <div className="lnc-pic">{shot}</div>}
      <div className="lnc-river">
        <Bank />
        <span className="lnc-boat" data-lf="boat" {...p("tp-obj")}>
          {["a", "b", "c"].map((k) => <i key={k} className={`lnc-puff ${k}`} data-lf="puff" aria-hidden />)}
          <Launch />{label && <em {...p("tp-label", sign(label))}>{label}</em>}
        </span>
        <Wave k="a" /><Wave k="b" />
      </div>
      <div className="lnc-board" data-lf="board"><i className="lnc-leg a" aria-hidden /><i className="lnc-leg b" aria-hidden />{badge}{words("lnc-say", "Next ghat")}</div>
    </div></div>
  ),

  stampbook: ({ shot, rows, words, label, badge, alone, tab, p }) => (
    <div className="tpc-st"><div className={`psp${alone ? "" : " has"}`}>
      {!alone && <div className="psp-page a tpc-o">{shot}</div>}
      <div className="psp-page b tpc-o" {...p("tp-obj")}>
        <span className="psp-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
        <div className="psp-mid">
          <div className="psp-big k0" data-lf="big">{words("psp-say", "First stop")}</div>
          <Stamper />
        </div>
        {rows.length > 1 && <div className="psp-row">{rows.slice(0, STAMPS).map((r, i) => <button key={i} type="button" className={`psp-s pj-hot k${i}${i ? "" : " on"}`} data-lf="pick" aria-label={r.t} {...tab}><span>{initials(r.t)}</span></button>)}</div>}
      </div>
    </div></div>
  ),

  milepost: ({ shot, rows, words, label, badge, alone, p }) => {
    const km = rows.map((r) => kmOf(r.s)[0]), most = Math.max(3, ...km.map((x) => x.length));
    return (
      <div className="tpc-st"><div className={`mlp${alone ? "" : " has"}`} style={{ "--nn": most } as React.CSSProperties}>
        <svg className="mlp-hills" viewBox="0 0 320 60" preserveAspectRatio="none" aria-hidden><path d="M0 44L46 14L82 36L130 6L186 40L232 18L276 38L320 22V60H0Z" fill="#6f9f8c" /><path d="M0 52Q60 30 130 46T250 40T320 48V60H0Z" fill="#4f8a62" /></svg>
        <div className="mlp-land" aria-hidden><span className="mlp-road"><i data-lf="lane" /></span></div>
        {!alone ? <div className="mlp-pic"><i className="mlp-leg a" aria-hidden /><i className="mlp-leg b" aria-hidden />{shot}</div> : null}
        {label && <span className="mlp-sign"><i aria-hidden />{badge}<em {...p("tp-label", sign(label))}>{label}</em></span>}
        <div className="mlp-stone" data-lf="stone">
          <div className="mlp-face tpc-o" {...p("tp-obj")}><span className="mlp-cap"><b data-lf="num">{km[0] ?? ""}</b><small>km</small>{badge}</span>{words("mlp-say", "Keep going")}</div>
          <i className="mlp-grass" aria-hidden />
        </div>
      </div></div>
    );
  },

  keyrack: ({ shot, rows, words, label, badge, alone, tab, p }) => (
    <div className="tpc-st"><div className={`krk${alone ? "" : " has"}`}>
      {!alone && <div className="krk-pic">{shot}</div>}
      <div className="krk-board tpc-o" {...p("tp-obj")}>
        <span className="krk-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
        <div className="krk-hooks">
          {(rows.length ? rows.slice(0, HOOKS) : times(HOOKS).map(() => ({ t: "", s: "" }))).map((r, i) => (
            <button key={i} type="button" className={`krk-k pj-hot${i ? "" : " on"}`} data-lf="pick" aria-label={r.t || `Room ${101 + i}`} {...tab}><span>{roomOf(r.s, i)}</span><KeyArt className="krk-key" /></button>
          ))}
        </div>
      </div>
      <div className="krk-desk">
        <div className="krk-fob" data-lf="fob"><KeyArt className="krk-big" />{words("krk-say", "Checked in")}</div>
        <Bell />
      </div>
    </div></div>
  ),
};
