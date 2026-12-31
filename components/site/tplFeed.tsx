import type { FeedTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import BallotPoll from "./BallotPoll";
import ToonFace, { feelOf, isMe } from "./toonFace";
import { fit, times } from "./tplMade";
import { LINES, TRAINS, choiceOf, sideOf, trainOf } from "./tplParts";

/**
 * The six things of Feed's template collection (lib/cardTemplates.ts), drawn at rest: a comic strip, a ballot box, this or that, a pressure cooker, a van with
 * loudspeakers, a station's board. All in the comic's thick ink (`--ik`). app/tplFeed.css styles them and tplEngine.ts moves them, by their `data-lf`; the
 * ballot box's votes are BallotPoll.tsx's. What's `tpc-o` is the thing itself: it takes the owner's colour and material. Without a picture the thing stands
 * alone and bigger (`alone`), as in the other sections.
 */
const INK = "#17110d", S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** a bubble's lettering, from how much is in it and its longest word */
const bubble = (t: string) => { const n = [...t].length; return { cls: n <= 26 ? " big" : "", style: { "--sz": `${n <= 7 ? 25 : n <= 14 ? 20 : n <= 26 ? 17 : n <= 44 ? 14 : 12.5}px`, "--sw": Math.max(3, ...t.split(/\s+/).map((w) => [...w].length)) } as React.CSSProperties }; };
/** a label's lettering: its longest word, so none splits, and how much there is of it (it's often the Subsection, "Overrated or underrated") */
const sign = (t: string) => ({ ...fit(t), "--ll": Math.max(4, [...t].length) }) as React.CSSProperties;
/** with nothing on its list yet, a strip still tells something */
const SILENT = [{ t: "Someone", s: "..." }, { t: "Someone else", s: "?!" }, { t: "Someone", s: "HAHA!" }];

const Horn = () => (
  <svg className="mik-horn" viewBox="0 0 78 56" aria-hidden>
    <path d="M22 47V54M50 40V54" fill="none" {...S} strokeWidth="5" /><path d="M6 21H20V37H6Q2 29 6 21Z" fill="#4a535c" {...S} /><path d="M19 19L58 5V53L19 39Z" fill="#c9d2d9" {...S} /><path d="M24 22L56 10.5V18L24 27Z" fill="#fff" opacity=".7" />
    <ellipse cx="60" cy="29" rx="11" ry="25" fill="#e9eef2" {...S} /><ellipse cx="61" cy="29" rx="6.4" ry="17" fill="#5b656e" /><circle cx="59" cy="29" r="5" fill="var(--t)" {...S} strokeWidth="2.4" />
  </svg>
);
const Wheel = ({ className }: { className: string }) => (
  <svg className={`mik-wheel ${className}`} data-lf="wheel" viewBox="0 0 48 48" aria-hidden><circle cx="24" cy="24" r="22" fill="#2a2724" {...S} /><circle cx="24" cy="24" r="12" fill="#c9d2d9" {...S} /><path d="M24 14V34M14 24H34M17 17L31 31M31 17L17 31" stroke={INK} strokeWidth="2.4" /><circle cx="24" cy="24" r="4.4" fill="var(--t)" {...S} strokeWidth="2.4" /></svg>
);
const Flame = ({ i }: { i: number }) => <svg className={`ckr-fl f${i}`} viewBox="0 0 22 30" aria-hidden><path d="M11 1.5Q19 11 18.5 19Q18 28 11 28T3.5 19Q3 11 11 1.5Z" fill="#2f8fe6" {...S} strokeWidth="2.4" /><path d="M11 13Q15 18 14.4 22.4Q13.6 26 11 26T7.6 22.4Q7 18 11 13Z" fill="#dff3ff" /></svg>;

export const FEED_STAGES: Record<FeedTemplate, (s: Stage) => React.ReactNode> = {
  panels: ({ shot, rows, label, badge, alone, me, p }) => {
    const lines = rows.length ? rows : SILENT, long = lines.some((r) => [...r.s].length > 34), size = LINES - (alone ? 0 : 1) - (long ? 1 : 0), cast = [...new Set(lines.filter((r) => r.t).map((r) => r.t.toLowerCase()))];
    return (
      <div className="tpc-st"><div className="pnl">
        <i className="pnl-under tpc-o" aria-hidden />
        <div className={`pnl-page tpc-o n${Math.min(size, lines.length)}${alone ? "" : " has"}${long ? " long" : ""}`} data-lf="page" data-size={size} {...p("tp-obj")}>
          <span className="pnl-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
          <div className="pnl-grid" {...p("tp-row")}>
            {!alone && <div className="pnl-p pnl-pic"><i className="pnl-rays" aria-hidden />{shot}</div>}
            {lines.map((r, i) => {
              const right = r.t ? cast.indexOf(r.t.toLowerCase()) % 2 === 1 : false, b = bubble(r.s || "...");
              return (
                <div key={i} className={`pnl-p k${i % size}${right ? " right" : ""}${r.t ? "" : " told"}`} data-lf="panel" hidden={i >= size}>
                  <div className="pnl-in">
                    <span className={`pnl-say${b.cls}`} style={b.style} data-lf="say">{r.s || "..."}</span>
                    {r.t && <span className="pnl-who"><span data-lf="who">{isMe(r.t) ? me.bust(`p${i}`, feelOf(r.s) === "loud" || feelOf(r.s) === "ask") : <ToonFace name={r.t} said={r.s} dir={right ? -1 : 1} />}</span>{rows.length > 0 && <small>{r.t}</small>}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div></div>
    );
  },

  ballot: ({ shot, label, badge, alone, poll, p }) => (
    <div className="tpc-st">{poll && <BallotPoll {...poll} badge={badge} label={label ? <em {...p("tp-label", sign(label))}>{label}</em> : null} pic={alone ? null : shot} sheet={p("tp-obj")} list={p("poll")} />}</div>
  ),

  either: ({ shot, rows, label, badge, tab, alone, title, word, p }) => {
    // with no list yet, the title may already be a choice ("Cha or coffee?")
    const asked = choiceOf(title), none = { ask: "", two: ["This", "That"] as [string, string] };
    const list = (rows.length ? rows : [{ t: "", s: "" }]).map((r) => { const c = r.t ? choiceOf(r.t) : asked.ask ? none : asked; return [c.ask, c.two[0], c.two[1], sideOf(r.s, c.two), r.s] as const; }), [ask, a, b] = list[0];
    /** each side's letters go by its own words: a short one shouts */
    const size = (x: string) => ({ "--ow": Math.max(3, ...x.split(/\s+/).map((w) => [...w].length)), "--on": [...x].length }) as React.CSSProperties;
    return (
      <div className="tpc-st"><div className="tot" data-lf="game" data-list={JSON.stringify(list)} data-says={word("says")}>
        <span className="tot-top">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}{list.length > 1 && <b className="tot-n" data-lf="tally">1/{list.length}</b>}</span>
        <div className="tot-deck">
          <i className="tot-b b2" aria-hidden /><i className="tot-b b1" aria-hidden />
          <div className="tot-card tpc-o" data-lf="card" {...p("tp-obj")}>
            {!alone && <div className="tot-pic">{shot}</div>}
            <b className="tot-ask" data-lf="ask" hidden={!ask}>{ask}</b>
            <div className="tot-two" {...p("tp-row")}>
              <button type="button" className="tot-s l pj-hot" data-lf="side" {...tab}><span style={size(a)}>{a}</span></button>
              <button type="button" className="tot-s r pj-hot" data-lf="side" {...tab}><span style={size(b)}>{b}</span></button>
              <i className="tot-or" aria-hidden><span>or</span></i>
            </div>
            <span className="tot-said" data-lf="said" aria-live="polite"><i className="ti ti-arrow-left" aria-hidden /><span>Swipe, or tap a side</span><i className="ti ti-arrow-right" aria-hidden /></span>
          </div>
          <div className="tot-card tot-end tpc-o" data-lf="end" hidden><b data-lf="score">0</b><span data-lf="of" /><em data-lf="verdict" /></div>
          <span className="tot-coin" data-lf="coin" aria-hidden><i>?</i></span>
        </div>
      </div></div>
    );
  },

  cooker: ({ shot, rows, n, words, label, badge, alone, p }) => {
    const all = rows.length || n;
    return (
      <div className="tpc-st"><div className="ckr">
        {!alone && <div className="ckr-pic">{shot}</div>}
        <div className="ckr-cloud" data-lf="cloud">
          <svg viewBox="0 0 300 130" preserveAspectRatio="none" aria-hidden><path d="M44 112C14 114 4 92 16 78C-2 64 10 36 36 38C40 12 78 4 96 20C112 0 152 2 164 18C184 2 224 6 232 26C262 20 290 40 280 64C302 78 292 108 262 106C248 124 214 126 200 114C182 128 138 128 124 114C104 126 58 126 44 112Z" fill="#fff" stroke={INK} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
          {words("ckr-say", "Psssst")}
        </div>
        <div className="ckr-stove">
          <div className="ckr-pot" data-lf="pot">
            {times(3).map((i) => <i key={i} className={`ckr-puff u${i}`} data-lf="puff" aria-hidden />)}
            <span className="ckr-weight" data-lf="weight" aria-hidden><i /><b /></span>
            <i className="ckr-ear l" aria-hidden /><i className="ckr-ear r" aria-hidden />
            <i className="ckr-dome tpc-o" aria-hidden /><i className="ckr-lid tpc-o" aria-hidden />
            <div className={`ckr-body tpc-o${[...label].length > 12 ? " much" : ""}`} {...p("tp-obj")}><span className="ckr-name">{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span>
              <span className="ckr-dial" aria-hidden style={{ "--at": all > 1 ? 1 / all : 0.6 } as React.CSSProperties} data-lf="dial"><i />{badge}</span></div>
          </div>
          <span className="ckr-fire" aria-hidden>{times(5).map((i) => <Flame key={i} i={i} />)}</span><i className="ckr-ring" aria-hidden />
        </div>
      </div></div>
    );
  },

  mike: ({ shot, words, label, badge, alone, me, p }) => (
    <div className="tpc-st"><div className="mik">
      <div className="mik-far" data-lf="far" aria-hidden><i /><i /></div>
      <div className="mik-shout" data-lf="shout">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden><path d="M10 14L30 22L40 5L58 17L84 3L98 15L128 4L146 14L176 3L192 15L222 4L238 16L262 5L270 21L292 14L284 34L297 47L283 60L293 80L268 76L256 94L232 82L206 96L188 84L160 97L142 85L112 96L96 83L66 95L52 81L28 91L27 72L5 74L15 56L3 42L17 32Z" fill="#fff" stroke={INK} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
        {words("mik-say", "Attention please!")}
      </div>
      <div className="mik-van" data-lf="van">
        <span className="mik-horns" data-lf="horns" aria-hidden><span className="a"><Horn /></span><span className="b"><Horn /></span>{times(2).map((i) => <i key={i} className={`mik-wave w${i}`} data-lf="wave" />)}</span>
        <div className="mik-cab tpc-o"><span className="mik-glass">{me.head("v")}</span>{!alone && label && <span className={`mik-door${[...label].length > 12 ? " much" : ""}`}><em {...p("tp-label", sign(label))}>{label}</em></span>}<i className="mik-lamp" aria-hidden /></div>
        <div className="mik-box tpc-o" {...p("tp-obj")}>
          {alone ? <span className="mik-sign">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}</span> : shot}
        </div>
        <i className="mik-under" aria-hidden /><Wheel className="a" /><Wheel className="b" />
      </div>
      <i className="mik-road" aria-hidden />
    </div></div>
  ),

  station: ({ shot, rows, label, badge, alone, me, p }) => {
    const list = rows.length ? rows.map((r) => trainOf(r.t, r.s)) : [["", "The next train", "Any minute now", "late"], ["", "The one after", "Maybe", "late"]], times_ = list.some((x) => x[0]), shown = list.slice(0, alone ? TRAINS : TRAINS - 2);
    /** letters on a line of the longest plan, which goes on two when it has to */
    const most = Math.max(6, ...list.map((x) => { const n = [...x[1]].length; return n <= 14 ? n : Math.ceil(n / 2) + 2; })), longest = (n: 1 | 2) => Math.max(4, ...list.flatMap((x) => x[n].split(/\s+/).map((w) => [...w].length)));
    return (
      <div className="tpc-st"><div className={`stn${times_ ? " timed" : ""}`}>
        <i className="stn-rod a" aria-hidden /><i className="stn-rod b" aria-hidden />
        <div className="stn-board tpc-o" data-lf="board" data-trains={JSON.stringify(list)} {...p("tp-obj")}>
          <span className="stn-head">{badge}{label && <em {...p("tp-label", sign(label))}>{label}</em>}<b data-lf="clock" aria-hidden>--:--</b></span>
          <div className="stn-list" {...p("tp-row", { "--on": most, "--ow": longest(1), "--sw": longest(2) } as React.CSSProperties)}>
            {shown.map(([at, plan, how, lamp], i) => <div key={i} className={`stn-row ${lamp || "none"}`} data-lf="train"><b>{at}</b><span>{plan}</span><em>{how}</em></div>)}
          </div>
        </div>
        {!alone && <div className="stn-pic">{shot}</div>}
        <div className="stn-floor" aria-hidden>
          <svg className="stn-loco" data-lf="loco" viewBox="0 0 520 84" aria-hidden>
            {[0, 1].map((i) => <g key={i} transform={`translate(${i * 178})`}><path d="M4 12H168V70H4Z" fill="var(--t)" {...S} /><path d="M4 48H168V56H4Z" fill="#fff" opacity=".75" />{[14, 54, 94, 134].map((x) => <path key={x} d={`M${x} 20h26v20h-26Z`} fill="#cfe9f7" {...S} strokeWidth="2.6" />)}<circle cx="36" cy="72" r="10" fill="#2a2724" {...S} /><circle cx="136" cy="72" r="10" fill="#2a2724" {...S} /><path d="M168 62h14" {...S} strokeWidth="5" /></g>)}
            <path d="M360 12H466Q508 16 512 58V70H360Z" fill="var(--t)" {...S} /><path d="M360 48H510V56H360Z" fill="#fff" opacity=".75" /><path d="M450 20H468Q486 22 492 40H450Z" fill="#cfe9f7" {...S} strokeWidth="2.6" />{[372, 410].map((x) => <path key={x} d={`M${x} 20h26v20h-26Z`} fill="#cfe9f7" {...S} strokeWidth="2.6" />)}<circle cx="392" cy="72" r="10" fill="#2a2724" {...S} /><circle cx="478" cy="72" r="10" fill="#2a2724" {...S} /><circle cx="504" cy="60" r="4.6" fill="#fff6c8" {...S} strokeWidth="2.4" />
          </svg>
          <span className="stn-him">{me.bust("s")}</span><i className="stn-bag" />
        </div>
      </div></div>
    );
  },
};
