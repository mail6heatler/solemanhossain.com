import type { IdeaTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import { fit, times } from "./tplMade";
import { CLUES, SPINES, TILES, leanOf, stationAt } from "./tplParts";

/**
 * The six things of Influences' template collection (lib/cardTemplates.ts), drawn at rest: a bookshelf, a wanted poster, a film clapperboard, an old radio, a
 * detective's case board, a row of dominoes. app/tplIdeas.css styles them and tplEngine.ts moves them, by their `data-lf`. What's `tpc-o` is the thing itself:
 * it takes the owner's colour and material. Without a picture the thing stands alone and bigger (`alone`), as Me's and Made's do.
 */
/** somebody nobody has a picture of: a hat, a moustache, a scarf */
const Stranger = () => (
  <svg viewBox="0 0 120 112" aria-hidden>
    <path d="M10 112c2-23 15-31 34-34l16 9 16-9c19 3 32 11 34 34z" fill="var(--oi)" /><path d="M44 71h32l-3 15-13 11-13-11z" fill="var(--t)" />
    <path d="M40 42h40v17c0 14-9 23-20 23s-20-9-20-23z" fill="color-mix(in srgb, var(--oi) 58%, var(--of))" /><path d="M46 54.5h9M65 54.5h9" stroke="var(--of)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M60 65c-4-4-10-4-14 0-2 2-5 3-9 1 3 7 10 9 15 7 4-1 6-3 8-5 2 2 4 4 8 5 5 2 12 0 15-7-4 2-7 1-9-1-4-4-10-4-14 0z" fill="var(--oi)" />
    <path d="M36 39c0-17 4-28 11-28 5 0 7 4 13 4s8-4 13-4c7 0 11 11 11 28z" fill="var(--oi)" /><path d="M36 32c15 4 33 4 48 0v8H36z" fill="var(--t)" />
    <path d="M9 41c4-6 12-5 21-4 20 3 40 3 60 0 9-1 17-2 21 4-13 9-31 12-51 12S22 50 9 41z" fill="var(--oi)" />
  </svg>
);

/** what's on each note of the case board, one after another: a fingerprint, an eye, a clock, a map, a link */
const CLUE_ICONS = ["fingerprint", "eye", "clock", "map", "link"];
/** the red string over the notes: in from the photo, round every pin, sagging a little between them, and out to the card */
const stringPath = (n: number) => {
  const pin = (i: number) => [((i + 0.5) / n) * 100, i % 2 ? 13 : 4], to = (a: number[], b: number[], sag: number) => `Q${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 + sag).toFixed(1)} ${b[0].toFixed(1)} ${b[1]}`;
  const ends = [[-1, -16], ...times(n).map(pin), [101, -13]];
  return `M${ends[0].join(" ")}${ends.slice(1).map((b, i) => to(ends[i], b, i && i < n ? 6 : 1)).join("")}`;
};

/** a domino's dots, in a field 20 by 30 */
const DOTS: [number, number][][] = [[[10, 15]], [[10, 8], [10, 22]], [[10, 5], [10, 15], [10, 25]], [[5, 8], [15, 8], [5, 22], [15, 22]], [[5, 7], [15, 7], [10, 15], [5, 23], [15, 23]], [[5, 5], [15, 5], [5, 15], [15, 15], [5, 25], [15, 25]]];
const Dots = ({ i }: { i: number }) => <svg viewBox="0 0 20 30" aria-hidden>{DOTS[i % 6].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.9" />)}</svg>;

export const IDEA_STAGES: Record<IdeaTemplate, (s: Stage) => React.ReactNode> = {
  library: ({ shot, rows, words, label, badge, tab, alone, p }) => {
    const books = rows.length ? rows.slice(0, SPINES) : times(SPINES).map(() => null);
    return (
      <div className="tpc-st"><div className="bsh tpc-o" {...p("tp-obj")}>
        <span className="bsh-head">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
        <div className="bsh-top">{alone ? <span className={`bsh-open${rows.length ? "" : " blank"}`}>{words("bsh-say", "Chapter one")}<i className="bsh-leaf" data-lf="leaf" aria-hidden /></span> : shot}</div>
        {!alone && words("bsh-say")}
        <div className="bsh-row">
          {books.map((r, i) => (r
            ? <button key={i} type="button" className={`bsh-sp s${i} pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{r.t || i + 1}</span></button>
            : <i key={i} className={`bsh-sp s${i}${i ? "" : " on"}`} data-lf="pick" aria-hidden><span /></i>))}
        </div>
      </div></div>
    );
  },

  wanted: ({ shot, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className="wnt">
      <i className="wnt-old a" aria-hidden /><i className="wnt-old b" aria-hidden /><i className="wnt-old c" aria-hidden />
      <div className="wnt-sheet tpc-o" data-lf="sheet" {...p("tp-obj")}>
        <span className="wnt-head">{label && <em {...p("tp-label", { "--lw": Math.max(6, [...label].length) } as React.CSSProperties)}>{label}</em>}</span>
        <div className="wnt-mid">{alone ? <span className="wnt-who"><Stranger /></span> : shot}</div>
        <div className="wnt-foot">{words("wnt-say", alone ? "For questioning" : "")}<span className="wnt-stamp">{badge}</span></div>
      </div>
      <i className="wnt-nail a" data-lf="nail" aria-hidden /><i className="wnt-nail b" data-lf="nail" aria-hidden />
    </div></div>
  ),

  clapper: ({ shot, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className="clp">
      <div className="clp-slate tpc-o" data-lf="slate" {...p("tp-obj")}>
        <i className="clp-bar" aria-hidden />
        <div className="clp-grid">
          <span className="clp-prod">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
          <span className="clp-no" aria-hidden><i>Scene</i><b data-lf="scene">1</b></span><span className="clp-no" aria-hidden><i>Take</i><b data-lf="take">1</b></span>
        </div>
        {!alone && <div className="clp-mid">{shot}</div>}
        {words("clp-say", alone ? "Quiet on set" : "")}
      </div>
      <i className="clp-arm" data-lf="arm" aria-hidden />
      <svg className="clp-snap" data-lf="snap" viewBox="0 0 40 40" aria-hidden><path d="M27 20h11M24 12l8-8M24 28l8 8M16 9V1M16 31v8" /></svg>
    </div></div>
  ),

  tuner: ({ shot, rows, n, words, label, badge, alone, p }) => {
    // where each station stands: one per thing on the list, or one per picture when there's no list
    const stops = rows.length ? rows.map((r, i) => stationAt(`${r.t} ${r.s}`, i, rows.length)) : times(n > 1 ? n : 0).map((i) => stationAt("", i, n));
    return (
      <div className="tpc-st"><div className="tnr">
        <i className="tnr-grip" aria-hidden />
        <div className="tnr-box tpc-o" {...p("tp-obj")}>
          <span className="tnr-name">{!alone && badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
          <div className="tnr-cloth">{alone ? <span className="tnr-cone" data-lf="cone" aria-hidden>{badge}</span> : shot}</div>
          {words("tnr-say", alone ? "On the air" : "")}
          <div className="tnr-tune" aria-hidden><i className="tnr-knob" /><div className="tnr-dial" data-lf="glow">
            <span className="tnr-scale">
              {times(6).map((i) => <b key={i} style={{ left: `${i * 20}%` }}>{88 + i * 4}</b>)}
              {stops.slice(0, 14).map((at, i) => <i key={i} style={{ left: `${at}%` }} />)}
              <span className="tnr-needle" data-lf="needle" style={{ "--at": stops[0] ?? 42 } as React.CSSProperties} />
            </span>
          </div><i className="tnr-knob" data-lf="knob" /></div>
        </div>
      </div></div>
    );
  },

  clues: ({ shot, rows, words, label, badge, tab, alone, p }) => {
    const notes = rows.length ? rows.slice(0, CLUES) : times(CLUES).map(() => null);
    return (
      <div className="tpc-st"><div className="clu">
        <div className="clu-board tpc-o" {...p("tp-obj")}>
          <div className="clu-top">
            {!alone && shot}
            <div className="clu-card"><span className="clu-head">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>{words("clu-say", alone ? "Follow the string" : "")}</div>
          </div>
          <div className="clu-notes" style={{ "--n": notes.length } as React.CSSProperties}>
            {notes.map((r, i) => (r
              ? <button key={i} type="button" className={`clu-note pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{i + 1}</span><i className={`ti ti-${CLUE_ICONS[i]}`} aria-hidden /></button>
              : <i key={i} className={`clu-note${i ? "" : " on"}`} data-lf="pick" aria-hidden><span>{i + 1}</span><i className={`ti ti-${CLUE_ICONS[i]}`} /></i>))}
            <svg className="clu-string" data-lf="string" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden><path d={stringPath(notes.length)} /></svg>
            <span className="clu-glass" data-lf="glass" aria-hidden />
          </div>
        </div>
      </div></div>
    );
  },

  domino: ({ shot, rows, words, label, badge, tab, alone, p }) => {
    const set = rows.length ? rows.slice(0, TILES) : times(TILES).map(() => null);
    const lean = (i: number) => ({ "--a": `${leanOf(i, 0, set.length)}deg` }) as React.CSSProperties;
    return (
      <div className="tpc-st"><div className="dmn">
        <div className="dmn-back">{alone ? words("dmn-say", "It starts with one") : shot}</div>
        <div className="dmn-row" {...p("tp-obj", { "--n": set.length } as React.CSSProperties)}>
          {set.map((r, i) => (r
            ? <button key={i} type="button" className={`dmn-tile tpc-o pj-hot${i ? "" : " on"}`} style={lean(i)} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{i + 1}</span><Dots i={i} /></button>
            : <i key={i} className={`dmn-tile tpc-o${i ? "" : " on"}`} style={lean(i)} data-lf="pick" aria-hidden><span>{i + 1}</span><Dots i={i} /></i>))}
        </div>
        <i className="dmn-top" aria-hidden />
        <div className="dmn-edge">{!alone && words("dmn-say")}<span className="dmn-name">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span></div>
      </div></div>
    );
  },
};
