import type { GrowthTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import { fit, times } from "./tplMade";
import { MEDALS, PATCHES, SUBJECTS, TRAIL, campAt, hitsOf, initials, markOf, medalOf, readingOf, tallOf } from "./tplParts";

/**
 * The six things of Growth's template collection (lib/cardTemplates.ts), drawn at rest: a rack of medals, a strongman game, a flight jacket, a report card, a
 * door frame with height marks, a mountain with camps. The same wood, gold, parchment and red ink as the rest of the wall. app/tplGrowth.css styles them and
 * tplEngine.ts moves them, by their `data-lf`. What's `tpc-o` is the thing itself: it takes the owner's colour and material. Without a picture the thing stands
 * alone and bigger (`alone`), as in the other sections. No badge, medal or patch here is a real one's.
 */
const INK = "#24160f", S = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round", strokeLinecap: "round" } as const;
/** a label's lettering: its longest word, so none splits, and how much there is of it (it's often the Subsection) */
const sign = (t: string) => ({ ...fit(t), "--ll": Math.max(4, [...t].length) }) as React.CSSProperties;
/** with nothing on its list yet, a report card still has lines to look at */
const BLANK = [{ t: "Effort", s: "✓" }, { t: "Patience", s: "✓" }, { t: "Progress", s: "✓" }];

/** two bands of ribbon that cross into the medal's ring, a stripe down each */
const Ribbon = () => (
  <svg className="mdr-rib" viewBox="0 0 40 60" preserveAspectRatio="none" aria-hidden>
    <path d="M40 0H25L14 60H23Z" fill="var(--t)" /><path d="M35 0H30L17 60H20Z" fill="#fff" opacity=".85" /><path d="M40 0H25L14 60H23Z" fill="#000" opacity=".22" />
    <path d="M0 0H15L26 60H17Z" fill="var(--t)" /><path d="M5 0H10L23 60H20Z" fill="#fff" opacity=".9" />
  </svg>
);
const Bell = () => <svg viewBox="0 0 80 50" aria-hidden><path d="M8 40Q8 6 40 6T72 40Z" fill="#f2c447" {...S} /><path d="M20 33Q22 15 36 13" stroke="#fff3c0" strokeWidth="5" strokeLinecap="round" fill="none" /><path d="M3 39H77V45H3Z" fill="#d49e22" {...S} /><circle cx="40" cy="5" r="3.600" fill="#8a949d" {...S} /></svg>;
const Hammer = () => (
  <svg className="stk-ham" data-lf="hammer" viewBox="0 0 150 54" aria-hidden>
    <path d="M4 27H112" stroke={INK} strokeWidth="11" strokeLinecap="round" /><path d="M4 27H112" stroke="#d6a25a" strokeWidth="6.400" strokeLinecap="round" /><path d="M7 25.500H60" stroke="#fff" strokeOpacity=".4" strokeWidth="1.800" strokeLinecap="round" />
    <path d="M104 6H140Q145 6 145 11V43Q145 48 140 48H104Q99 48 99 43V11Q99 6 104 6Z" fill="#8a5527" {...S} /><path d="M99 14H145M99 40H145" stroke="#c9d2d9" strokeWidth="5" /><path d="M99 11.500H145M99 16.500H145M99 37.500H145M99 42.500H145" stroke={INK} strokeWidth="1.400" />
  </svg>
);
const Needle = () => <svg className="jkt-needle" data-lf="needle" viewBox="0 0 44 44" aria-hidden><path d="M4 40Q-2 22 12 22T30 14" fill="none" stroke="#fff6dc" strokeWidth="2.200" /><path d="M6 38L38 6" stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d="M6 38L38 6" stroke="#e9eef2" strokeWidth="2.600" strokeLinecap="round" /></svg>;
const Collar = () => (
  <svg className="jkt-collar" viewBox="0 0 220 46" preserveAspectRatio="none" aria-hidden>
    <path d="M44 0Q110 20 176 0L196 14Q160 45 116 44L110 34L104 44Q60 45 24 14Z" fill="#6b4526" stroke={INK} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /><path d="M44 0Q110 20 176 0Q150 26 110 27T44 0Z" fill="#3b2414" />
    <path d="M36 17Q64 36 100 37M184 17Q156 36 120 37" fill="none" stroke="#e8c998" strokeOpacity=".5" strokeWidth="1.500" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
  </svg>
);
const Pen = () => <svg className="rpt-pen" data-lf="pen" viewBox="0 0 84 40" aria-hidden><path d="M20 4L77 24Q83 27 80 32T72 36L15 16Z" fill="#c0201a" {...S} /><path d="M2 3L20 4L15 16Z" fill="#f4e6c8" {...S} /><path d="M2 3L9 3.400L7 8Z" fill="#c0201a" /><path d="M66 20.500L61 32" stroke="#f0c24a" strokeWidth="4.600" /><path d="M23 8L58 20.500" stroke="#fff" strokeOpacity=".5" strokeWidth="2.400" strokeLinecap="round" /></svg>;
const Ring = () => <svg className="rpt-ring" data-lf="ring" viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden><path d="M50 9Q38 1 20 5Q2 10 4 23Q7 37 32 36T57 19Q56 7 34 4" fill="none" stroke="var(--ts)" strokeWidth="2.400" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>;
const Flag = () => <svg className="smt-flag" viewBox="0 0 34 44" aria-hidden><path d="M5 3V42" stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d="M5 3V42" stroke="#f4ead2" strokeWidth="1.800" strokeLinecap="round" /><path d="M7 4Q15 0 21 5T32 5L28 12L32 20Q25 23 19 19T7 21Z" fill="var(--t)" {...S} /></svg>;
const Peaks = ({ beside }: { beside: boolean }) => {
  const line = beside ? "L20 72L34 75L54 48L62 52L80 9L88 26L92 24L100 38" : "L14 60L22 64L36 40L42 45L56 9L66 28L72 26L86 52L92 50L100 62", at = beside ? "M80 9L73 26L77 23.500L80 31L84 24L88.500 27Z" : "M56 9L49 27L53 24L57 32L61 25L67 29Z";
  const dark = beside ? "M80 9L88 26L92 24L100 38V100H70L78 62L74 44L84 30Z" : "M56 9L66 28L72 26L86 52L92 50L100 62V100H62L70 70L58 52L64 34Z", back = beside ? "M0 58L16 40L28 52L44 26L58 44L74 30L100 60V100H0Z" : "M0 46L12 30L26 48L40 34L74 40L88 24L100 40V100H0Z";
  return (
    <svg className="smt-hill" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path d={back} fill="var(--of)" opacity=".3" /><path d={`M0 ${beside ? 84 : 76}${line}V100H0Z`} fill="var(--of)" /><path d={dark} fill="var(--od)" opacity=".5" /><path d={at} fill="#fbfdff" /><path d={beside ? "M80 9L84 24L88.500 27Z" : "M56 9L61 25L67 29Z"} fill="#c4d6e2" />
      <path d={`M${TRAIL[beside ? 1 : 0].map(([x, y]) => `${x} ${y}`).join("L")}`} fill="none" stroke="#fff6dc" strokeWidth="2.400" strokeDasharray="1 7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

export const GROWTH_STAGES: Record<GrowthTemplate, (s: Stage) => React.ReactNode> = {
  medalrack: ({ shot, rows, words, label, badge, alone, tab, p }) => {
    const list = rows.length ? rows.slice(0, MEDALS) : times(3).map(() => ({ t: "", s: "" }));
    return (
      <div className="tpc-st"><div className={`mdr${alone ? "" : " has"}`}>
        <div className="mdr-board tpc-o" {...p("tp-obj")}>
          <i className="mdr-nail a" aria-hidden /><i className="mdr-nail b" aria-hidden />
          <span className="mdr-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
          {words("mdr-say", "Room for more")}
        </div>
        <div className="mdr-low">
          {!alone && <div className="mdr-pic">{shot}</div>}
          <div className="mdr-hang">
            {list.map((r, i) => { const [kind, face] = medalOf(r.s); return (
              <button key={i} type="button" className={`mdr-m pj-hot k${kind}${i ? "" : " on"}`} data-lf="pick" aria-label={r.t || "Medal"} {...tab}>
                <Ribbon /><span className="mdr-disc" data-lf="disc"><b>{face}</b></span>
              </button>
            ); })}
          </div>
        </div>
      </div></div>
    );
  },

  striker: ({ shot, rows, words, label, badge, alone, p }) => {
    const hits = hitsOf(rows.map((r) => r.s)), at = hits[0] ?? 0.62, nums = rows.map((r) => readingOf(r.s)), most = Math.max(2, ...nums.map((x) => x.length));
    return (
      <div className="tpc-st"><div className={`stk${alone ? "" : " has"}${at === 1 ? " top" : ""}`} data-lf="game" style={{ "--at": at, "--nn": most } as React.CSSProperties}>
        <div className="stk-side">
          {!alone && <div className="stk-pic">{shot}</div>}
          <div className="stk-board tpc-o">
            <span className="stk-name">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
            {nums.some(Boolean) && <b className="stk-num" data-lf="num">{nums[0]}</b>}
            {words("stk-say", "Step right up")}
          </div>
        </div>
        <div className="stk-tower tpc-o" {...p("tp-obj")}>
          <span className="stk-bell" data-lf="bell"><Bell /></span>
          <span className="stk-track"><i className="stk-slot" aria-hidden />{times(9).map((j) => <i key={j} className={`stk-b${(j + 0.5) / 9 <= at ? " lit" : ""}`} data-lf="bulb" style={{ "--j": j } as React.CSSProperties} aria-hidden />)}<i className="stk-puck" data-lf="puck" aria-hidden /></span>
        </div>
        <div className="stk-ground" aria-hidden><i className="stk-pad" data-lf="pad" /><Hammer /></div>
      </div></div>
    );
  },

  jacket: ({ shot, rows, words, label, badge, alone, tab, p }) => (
    <div className="tpc-st"><div className={`jkt${alone ? "" : " has"}`}>
      <div className="jkt-body tpc-o" {...p("tp-obj")}><i className="jkt-arm a" aria-hidden /><i className="jkt-arm b" aria-hidden /><i className="jkt-zip" aria-hidden /><i className="jkt-hem" aria-hidden /></div>
      <Collar />
      <span className="jkt-tape">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
      <div className="jkt-in">
        {!alone && <div className="jkt-pic">{shot}</div>}
        <div className="jkt-spot">
          <div className="jkt-big c0" data-lf="big">{words("jkt-say", "Patch no. 1")}{times(4).map((j) => <i key={j} className={`jkt-st s${j}`} data-lf="st" aria-hidden />)}</div>
          <Needle />
        </div>
      </div>
      {rows.length > 1 && <div className="jkt-row">{rows.slice(0, PATCHES).map((r, i) => <button key={i} type="button" className={`jkt-p pj-hot c${i} h${i}${i ? "" : " on"}`} data-lf="pick" aria-label={r.t} {...tab}><span>{initials(r.t)}</span></button>)}</div>}
    </div></div>
  ),

  marks: ({ shot, rows, label, badge, alone, p }) => {
    const list = rows.length ? rows : BLANK, size = SUBJECTS - (alone ? 0 : 2), longest = Math.max(6, ...list.flatMap((r) => r.t.split(/\s+/).map((w) => [...w].length)));
    return (
      <div className="tpc-st"><div className={`rpt${alone ? "" : " has"}`}>
        <i className="rpt-under tpc-o" aria-hidden />
        <div className="rpt-paper tpc-o" data-lf="page" data-size={size} data-marks={JSON.stringify(list.map((r) => [r.t, r.s]))} {...p("tp-obj")}>
          <span className="rpt-head">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
          <div className="rpt-main">
            {!alone && <div className="rpt-pic">{shot}</div>}
            <div className="rpt-list" data-lf="list" {...p("tp-row", { "--sw": longest } as React.CSSProperties)}>
              {list.slice(0, size).map((r, i) => (
                <div key={i} className={`rpt-l${i ? "" : " on"}`} data-lf="mark">
                  <b>{r.t}</b><span className={`rpt-mk ${markOf(r.s)}`} data-lf="mk"><span className="rpt-w"><span>{r.s}</span></span><Ring /></span>
                </div>
              ))}
            </div>
          </div>
          <span className="rpt-foot" aria-hidden><i /></span>
          <Pen />
        </div>
      </div></div>
    );
  },

  height: ({ shot, rows, n, words, label, badge, alone, me, p }) => {
    const all = rows.length || (n > 1 ? n : 4), tags = rows.length > 0 && all < 9 && rows.every((r) => [...r.t].length <= 6);
    return (
      <div className="tpc-st"><div className={`hgt${alone ? "" : " has"}`}>
        <div className="hgt-door" data-lf="door" data-n={all}>
          <i className="hgt-panel" aria-hidden />
          <span className="hgt-him" data-lf="him" style={{ height: `${tallOf(0, all) * 100}%` }}>{me.stand("h")}</span>
          <i className="hgt-post tpc-o" {...p("tp-obj")}>{times(all).map((j) => <i key={j} className={`hgt-m${j ? "" : " on"}`} data-lf="m" style={{ bottom: `${tallOf(j, all) * 100}%` }}>{tags && <small>{rows[j].t}</small>}</i>)}</i>
          <i className="hgt-lintel tpc-o" aria-hidden />
          <i className="hgt-book" data-lf="book" style={{ bottom: `${tallOf(0, all) * 100}%` }} aria-hidden />
          <i className="hgt-floor" aria-hidden />
        </div>
        <div className="hgt-side">
          {!alone && <div className="hgt-pic">{shot}</div>}
          <div className="hgt-note"><span className="hgt-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>{words("hgt-say", "A little taller")}</div>
        </div>
      </div></div>
    );
  },

  summit: ({ shot, rows, n, words, label, badge, alone, me, p }) => {
    const all = rows.length || (n > 1 ? n : 4), at = campAt(0, all, !alone);
    return (
      <div className="tpc-st"><div className={`smt${alone ? "" : " has"}${all > 8 ? " many" : ""}`}>
        <div className="smt-view" data-lf="view" data-n={all} data-way={alone ? 0 : 1}>
          <i className="smt-cloud a" aria-hidden /><i className="smt-cloud b" aria-hidden />
          <span className="smt-rock" {...p("tp-obj")}><Peaks beside={!alone} /></span>
          {times(all).map((j) => { const [x, y] = campAt(j, all, !alone); return <span key={j} className={`smt-c${j ? "" : " on"}${j === all - 1 ? " end" : ""}`} data-lf="camp" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden><i /><Flag /></span>; })}
          <span className="smt-him" data-lf="him" style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>{me.stand("s")}</span>
          {!alone && <div className="smt-pic">{shot}</div>}
        </div>
        <div className="smt-sign tpc-o"><span className="smt-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>{words("smt-say", "One step, then the next")}</div>
      </div></div>
    );
  },
};
