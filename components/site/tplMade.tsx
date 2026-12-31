import type { MadeTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import { BOXES, CHIPS, FLOORS, IDLE, MARKS, boxNo, gaugeOf, readingOf } from "./tplParts";

/**
 * The six things of Made's template collection (lib/cardTemplates.ts), drawn at rest: a blueprint, an assembly line, a motorbike's speedometer, a shop's
 * shutter, a building site, a circuit board. app/tplMade.css styles them and tplEngine.ts moves them, by their `data-lf`. What's `tpc-o` is the thing itself:
 * it takes the owner's colour and material. A project without a picture gets the thing bigger, by itself (`alone`), never an empty frame.
 */
/** a label's longest word (--lw), so its lettering keeps words whole, and how wide it is written on two lines (--lh), so its box is no wider than that */
export const fit = (label: string) => {
  const words = label.split(/\s+/), len = (list: string[]) => [...list.join(" ")].length;
  return { "--lw": Math.max(6, ...words.map((w) => [...w].length)), "--lh": Math.min(...words.map((_, i) => Math.max(len(words.slice(0, i + 1)), len(words.slice(i + 1))))) } as React.CSSProperties;
};
const num = (n: number) => ({ "--lv": n }) as React.CSSProperties;
export const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/** what's drawn on each layer of the thing taken apart, in a square seen from above at a corner: a lid, a screen, a board, a battery, a base */
const LAYERS: React.ReactNode[] = [
  <><rect x="13" y="13" width="74" height="74" rx="10" /><circle cx="50" cy="50" r="22" /><circle cx="50" cy="50" r="9" /></>,
  <><rect x="11" y="11" width="78" height="78" rx="4" /><path d="M20 70l16-22 14 12 16-30 14 14M20 80h60" /></>,
  <><rect x="33" y="33" width="34" height="34" /><path d="M42 33V11M58 33V20h24M67 42h22M67 58h13v24M58 67v22M42 67v13H18M33 58H11M33 42H20V18" /></>,
  <><rect x="12" y="24" width="64" height="52" rx="7" /><path d="M76 41h10v18H76M26 50h14M33 43v14M54 50h12" /></>,
  <><circle cx="15" cy="15" r="5" /><circle cx="85" cy="15" r="5" /><circle cx="15" cy="85" r="5" /><circle cx="85" cy="85" r="5" /><rect x="28" y="28" width="44" height="44" rx="6" /></>,
];
const Layer = ({ i }: { i: number }) => (
  <svg viewBox="0 0 150 88" aria-hidden>
    <path className="s" d="M4 40l71 36v9L4 49zM146 40L75 76v9l71-36z" /><path className="f" d="M75 4l71 36-71 36L4 40z" /><g transform="matrix(.71 .36 -.71 .36 75 4)">{LAYERS[i % LAYERS.length]}</g>
  </svg>
);
const Pencil = () => (
  <span className="blp-pen" data-lf="pen" aria-hidden><svg viewBox="0 0 14 150">
    <path d="M4 5h12v125l-6 23z" fill="#0000002b" />
    <rect x="1" width="12" height="13" rx="3.5" fill="#dd7480" /><path d="M1 9h12v10H1z" fill="#c9cfd5" /><path d="M1 12.4h12M1 15.6h12" stroke="#7b848d" strokeWidth="1.2" />
    <path d="M1 19h12v106H1z" fill="var(--t)" /><path d="M1 19h3.7v106H1z" fill="#ffffff61" /><path d="M9.3 19H13v106H9.3z" fill="#0000003d" />
    <path d="M1 125h12l-4.2 17H5.2z" fill="#efd3a6" /><path d="M5.2 142h3.6L7 150z" fill="#26282b" />
  </svg></span>
);

/** a gear's outline round 0,0: `teeth` of them on a circle of `r` */
const cog = (teeth: number, r: number, deep = 8) => `M${times(teeth).flatMap((i) => ([[0.2, r - deep], [0.32, r], [0.68, r], [0.8, r - deep]] as const).map(([f, at]) => { const a = ((i + f) / teeth) * Math.PI * 2; return `${(Math.cos(a) * at).toFixed(2)} ${(Math.sin(a) * at).toFixed(2)}`; })).join("L")}Z`;
const Gears = ({ badge }: { badge: React.ReactNode }) => (
  <span className="blt-gears" aria-hidden>
    <svg className="blt-gear a" viewBox="-48 -48 96 96" data-lf="gear"><path d={cog(12, 46)} fill="#b9c2ca" /><circle r="30" fill="#8b959f" /><path d="M0-29V29M-29 0H29M-20.5-20.5l41 41M20.5-20.5l-41 41" stroke="#b9c2ca" strokeWidth="7" /><circle r="17" fill="#dfe5ea" /></svg>
    <svg className="blt-gear b" viewBox="-34 -34 68 68" data-lf="gear"><g transform="rotate(15)"><path d={cog(8, 32)} fill="var(--t)" /><circle r="17" fill="#0000003b" /><circle r="7" fill="#dfe5ea" /></g></svg>
    {badge}
  </span>
);

/** the crane's arm from its tower's top to beyond the card's edge, drawn at one size and held to the right */
const Jib = () => (
  <svg className="crn-jib" viewBox="0 0 700 48" preserveAspectRatio="xMaxYMin slice" aria-hidden>
    <path d="M665 3L380 20M665 3l35 16" strokeWidth="1.8" /><path d={`M0 34${times(53).map((i) => `L${(i + 1) * 13} ${i % 2 ? 34 : 21}`).join("")}`} strokeWidth="2.4" /><path d="M0 21h700M0 34h700M655 21l10-18 10 18" strokeWidth="3.6" />
  </svg>
);

/** copper lines on the board, behind everything on it */
const Traces = () => (
  <svg className="crc-tr" viewBox="0 0 314 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <path d="M0 60h26l22 22v24M0 92h14l14 14v78l-14 14v102M314 44h-30l-20 20v22M314 78h-16l-12 12v84l12 12v114M70 0v18l16 16h22M226 0v14l-18 18h-22M96 0v10M212 0v6" /><g>{[[48, 110], [264, 90], [112, 34], [182, 32]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" />)}</g>
  </svg>
);

export const MADE_STAGES: Record<MadeTemplate, (s: Stage) => React.ReactNode> = {
  blueprint: ({ shot, rows, n, words, label, badge, tab, alone, p }) => {
    // the numbers on the drawing: one per part, or one per picture when nothing's on the list
    const marks = rows.length ? rows.slice(0, MARKS) : times(alone ? MARKS : n > 1 ? Math.min(n, MARKS) : 0).map(() => null);
    return (
      <div className="tpc-st"><div className="blp">
        <div className="blp-sheet tpc-o" {...p("tp-obj")}>
          <i className="blp-grid" aria-hidden />
          <div className={`blp-mid${marks.length ? "" : " bare"}`}>
            {alone ? <span className="blp-exp" style={{ "--n": marks.length } as React.CSSProperties} aria-hidden>{marks.map((_, i) => <span key={i} className={`blp-piece${i ? "" : " on"}`} data-lf="piece"><Layer i={marks.length === 1 ? 2 : i} /></span>)}</span> : shot}
            {marks.length > 0 && <div className="blp-marks">
              {marks.map((r, i) => (r
                ? <button key={i} type="button" className={`blp-mk pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{i + 1}</span></button>
                : <i key={i} className={`blp-mk${i ? "" : " on"}`} data-lf="pick" aria-hidden><span>{i + 1}</span></i>))}
            </div>}
          </div>
          <div className="blp-foot">{words("blp-say", alone ? "Not to scale" : "")}<span className="blp-block">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span></div>
        </div>
        <i className="blp-tape a" aria-hidden /><i className="blp-tape b" aria-hidden /><Pencil />
      </div></div>
    );
  },

  belt: ({ shot, rows, n, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className="blt">
      <div className="blt-mach tpc-o" {...p("tp-obj")}>
        <div className="blt-top">{!alone && badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}<span className="blt-lamps" aria-hidden><i /><i /><i /></span></div>
        <div className="blt-mid">
          <div className="blt-win">{alone ? <Gears badge={badge} /> : shot}</div>
          {words("blt-say", alone ? "Ready to run" : "")}
        </div>
        <i className="blt-stripe" aria-hidden />
      </div>
      <div className="blt-line" aria-hidden>
        <span className="blt-run" data-lf="run">
          {times(BOXES).map((j) => <span key={j} className={`blt-box${j < 2 ? " done" : j === 2 ? " on" : ""}`} data-lf="box"><b>{boxNo(0, j, rows.length || n)}</b><i data-lf={j === 2 ? "stamp" : undefined} /></span>)}
          <i className="blt-strip" />
        </span>
        <span className="blt-head" data-lf="head" />
        <span className="blt-wheels">{times(6).map((i) => <i key={i} data-lf="wheel" />)}</span>
      </div>
    </div></div>
  ),

  dials: ({ shot, rows, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className="dls">
      {!alone && <div className="dls-phone">{shot}</div>}
      <i className="dls-bar" aria-hidden />
      <div className="dls-pod tpc-o" data-lf="pod" {...p("tp-obj")}>
        <span className="dls-dial" data-lf="dial" style={num(rows[0] ? gaugeOf(rows[0].s) : IDLE)} aria-hidden>
          <i className="dls-ticks" />{[0, 50, 100].map((n) => <b key={n} className={`dls-n n${n}`}>{n}</b>)}
          <span className="dls-no" data-lf="reading">{rows[0] ? readingOf(rows[0].s) : ""}</span>
          <i className="dls-needle" /><i className="dls-hub" />
        </span>
        <div className="dls-side">
          <span className="dls-top">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
          {words("dls-say", alone ? "Ready to ride" : "")}
          <span className="dls-lamps" data-lf="lamps" aria-hidden><i>N</i><i /><i /><i /></span>
        </div>
      </div>
    </div></div>
  ),

  shutter: ({ shot, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className="sht" data-lf="shop">
      <div className="sht-sign">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</div>
      <div className="sht-front tpc-o" {...p("tp-obj")}>
        <i className="sht-drum" aria-hidden />
        <div className="sht-bay">
          <i className="sht-bulb" data-lf="bulb" aria-hidden />
          {alone ? <div className="sht-wall">{words("sht-say", "Open")}</div> : shot}
          <i className="sht-roll" data-lf="roll" aria-hidden />
        </div>
      </div>
      <i className="sht-step" aria-hidden />
      {!alone && words("sht-say")}
    </div></div>
  ),

  crane: ({ shot, rows, words, label, badge, tab, alone, p }) => {
    const floors = rows.length ? rows.slice(0, FLOORS) : times(FLOORS).map(() => null);
    return (
      <div className="tpc-st"><div className="crn">
        <div className="crn-top" {...p("tp-obj")}>
          <Jib /><span className="crn-cab tpc-o" aria-hidden><i /></span>
          <span className="crn-sign">{!alone && badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
        </div>
        <i className="crn-mast" aria-hidden />
        <div className="crn-load">{alone ? <span className="crn-crate" data-lf="crate" aria-hidden>{badge}</span> : shot}</div>
        <div className="crn-house">
          {floors.map((r, i) => (r
            ? <button key={i} type="button" className={`crn-fl pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{r.t || i + 1}</span></button>
            : <i key={i} className={`crn-fl${i ? "" : " on"}`} data-lf="pick" aria-hidden><span /></i>))}
        </div>
        {words("crn-say", alone ? "Work in progress" : "")}
        <i className="crn-ground" aria-hidden />
      </div></div>
    );
  },

  circuit: ({ shot, rows, words, label, badge, tab, alone, p }) => {
    const chips = rows.length ? rows.slice(0, CHIPS) : times(CHIPS).map(() => null);
    return (
      <div className="tpc-st"><div className="crc">
        <div className="crc-board tpc-o" {...p("tp-obj")}>
          <Traces />{["tl", "tr", "bl", "br"].map((c) => <i key={c} className={`crc-hole ${c}`} aria-hidden />)}
          {alone ? <span className="crc-cpu" aria-hidden><span>{badge}</span></span> : shot}
          <div className="crc-silk">{!alone && badge}{words("crc-say", alone ? "Power on" : "")}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</div>
          <i className="crc-bus" aria-hidden><i data-lf="spark" /></i>
          <div className="crc-chips" style={{ "--cc": chips.length < 4 ? chips.length : chips.length === 4 ? 2 : 3 } as React.CSSProperties}>
            {chips.map((r, i) => (r
              ? <button key={i} type="button" className={`crc-chip pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{r.t || i + 1}</span></button>
              : <i key={i} className={`crc-chip${i ? "" : " on"}`} data-lf="pick" aria-hidden><span /></i>))}
          </div>
        </div>
      </div></div>
    );
  },
};
