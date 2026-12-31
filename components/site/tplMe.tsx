import type { MeTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import { KEYS, PLATES, SHOP_TIME, SLIDERS, backOf, codeOf, initials, levelOf, minutesOf, platesOf, shirtOf } from "./tplParts";

/**
 * The six things of Me's template collection (lib/cardTemplates.ts), drawn at rest: a fortune-teller's parrot, a mixing desk, a wall clock, a team shirt, a
 * vending machine, a scoreboard. app/tplMe.css styles them and tplEngine.ts moves them, by their `data-lf`. What's `tpc-o` is the thing itself: it takes the
 * owner's colour and material. Many cards of Me have no picture, so each thing has a bigger way to stand by itself (`alone`), never an empty frame.
 */
/** a label's longest word, so its lettering keeps words whole */
const fit = (label: string) => ({ "--lw": Math.max(6, ...label.split(/\s+/).map((w) => [...w].length)) }) as React.CSSProperties;
const num = (n: number) => ({ "--lv": n }) as React.CSSProperties;

/** a tia, facing the picture: its body and its head apart, so the head can nod as one layer */
const Parrot = () => (
  <span className="tia-bird" data-lf="bird" aria-hidden>
    <svg className="tia-body" viewBox="0 0 96 134">
      <path d="M31 88L9 131l9-1 24-34z" fill="#1f6b2c" /><path d="M35 92L21 133l9-3 16-34z" fill="#2f8a36" />
      <path d="M40 30c16-8 30 2 30 20 0 16 0 32-14 46-9 9-23 9-29-3-9-20-3-52 13-63z" fill="#5cb83e" /><path d="M66 46c5 18 0 37-13 49 6-15 6-32 3-47z" fill="#a3dc6c" />
      <path d="M33 46c14-1 22 13 17 36-3 14-13 25-24 30-5-19-6-55 7-66z" fill="#35923a" /><path d="M30 62c8 3 13 9 16 17M28 76c7 3 11 8 14 14M27 90c5 2 8 5 10 9" fill="none" stroke="#1f6b2c" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M41 101v9m-6-1h13M54 97v11m-6-1h13" fill="none" stroke="#9aa0a6" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
    <svg className="tia-head" viewBox="0 0 96 134" data-lf="head">
      <path d="M36 44C30 22 46 7 61 10c14 3 18 17 14 32-9 9-29 11-39 2z" fill="#6cc648" /><path d="M36 42c10 9 29 8 39-1" fill="none" stroke="#d5456a" strokeWidth="5" strokeLinecap="round" /><path d="M58 47c8-1 13-3 17-7" fill="none" stroke="#1b1b1b" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M71 20c16-3 21 11 12 24-2-5-7-7-13-7z" fill="#dc2a1d" /><path d="M70 37c5 0 8 3 7 9-6 1-9-3-9-8z" fill="#9d160d" /><path d="M75 22c5-1 9 1 11 5" fill="none" stroke="#ff8a78" strokeWidth="2" strokeLinecap="round" />
      <circle cx="59" cy="25" r="6.4" fill="#fff" /><circle cx="60.5" cy="25" r="3.9" fill="#17130f" /><circle cx="62" cy="23.5" r="1.3" fill="#fff" />
    </svg>
    <i className="tia-held" data-lf="held" />
  </span>
);

/** a hand of the clock, turned so many degrees */
const Hand = ({ k, turn }: { k: "h" | "m"; turn: number }) => <i className={`wck-${k}`} data-lf={k === "h" ? "hh" : "hm"} style={{ transform: `rotate(${turn}deg)` }} />;

export const ME_STAGES: Record<MeTemplate, (s: Stage) => React.ReactNode> = {
  parrot: ({ shot, words, label, badge, alone, p }) => (
    <div className="tpc-st"><div className="tia">
      <div className="tia-top">
        <Parrot />
        <div className="tia-side">{!alone && shot}{words("tia-slip", alone ? "?" : "")}</div>
      </div>
      <div className="tia-box" {...p("tp-obj")}>
        <span className="tia-envs" aria-hidden>{Array.from({ length: 7 }, (_, i) => <i key={i} className={`tia-env v${i % 3}`} data-lf="env" />)}</span>
        <span className="tia-front tpc-o">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
      </div>
    </div></div>
  ),

  mixer: ({ shot, rows, words, label, badge, tab, alone, p }) => (
    <div className="tpc-st"><div className="mxd">
      <div className="mxd-desk tpc-o" {...p("tp-obj")}>
        <div className="mxd-top">
          {!alone && shot}
          <div className="mxd-lcd">
            <span className="mxd-name">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</span>
            {words("mxd-say", alone ? "Ready" : "")}
            <i className="mxd-vu" data-lf="vu" style={num(rows[0] ? levelOf(rows[0].s) : 60)} aria-hidden><b /></i>
          </div>
        </div>
        <div className="mxd-rows">
          {(rows.length ? rows.slice(0, SLIDERS) : [62, 34, 85, 48, 72]).map((r, i) => {
            const slot = <i className="mxd-slot" style={num(typeof r === "number" ? r : levelOf(r.s))} data-lf="slot"><b /></i>;
            return typeof r === "number" ? <i key={i} className="mxd-ch" data-lf="pick" aria-hidden><span />{slot}</i>
              : <button key={i} type="button" className={`mxd-ch pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{r.t || i + 1}</span>{slot}</button>;
          })}
        </div>
      </div>
    </div></div>
  ),

  clock: ({ shot, rows, words, label, date, badge, alone, p }) => {
    const at = rows[0] ? minutesOf(rows[0].t) ?? SHOP_TIME : SHOP_TIME, name = label && <em className="wck-name" {...p("tp-label", fit(label))}>{label}</em>;
    return (
      <div className="tpc-st"><div className="wck">
        {!alone && shot}
        <div className="wck-dial tpc-o" {...p("tp-obj")}>
          <span className="wck-face" data-lf="dial" data-at={at}>
            <i className="wck-ticks" aria-hidden />{[12, 3, 9].map((n) => <b key={n} className={`wck-n n${n}`} aria-hidden>{n}</b>)}
            <i className="wck-sky" aria-hidden><i data-lf="sky" style={{ transform: `rotate(${at >= 360 && at < 1080 ? 0 : 180}deg)` }} /></i>
            <Hand k="h" turn={at / 2} /><Hand k="m" turn={at * 6} /><i className="wck-s" aria-hidden /><i className="wck-pin" aria-hidden />
          </span>
        </div>
        <div className="wck-by"><span className="wck-top">{badge}{name}</span>{words("wck-say", date)}</div>
      </div></div>
    );
  },

  jersey: ({ shot, rows, words, label, badge, alone, p }) => {
    const name = rows[0] ? backOf(rows[0].t) : "", no = rows[0] ? shirtOf(rows[0].s).no : "";
    return (
      <div className="tpc-st"><div className="jsy">
        <div className="jsy-rail">{label ? <span className="jsy-sign" {...p("tp-label", fit(label))}>{label}</span> : <i aria-hidden />}</div>
        <div className="jsy-hang" data-lf="hang" {...p("tp-obj")}>
          <svg className="jsy-hook" viewBox="0 0 100 34" aria-hidden><path d="M50 21V13c0-3 6-3 6-8a6 6 0 0 0-12 0" fill="none" stroke="#c4ccd3" strokeWidth="3" strokeLinecap="round" /><path d="M16 34L50 20l34 14" fill="none" stroke="#a9743f" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /></svg>
          <div className="jsy-shirt" data-lf="shirt">
            <i className="jsy-shade" aria-hidden />
            <div className="jsy-cut tpc-o" aria-hidden>
              <i className="jsy-cuff a" /><i className="jsy-cuff b" /><i className="jsy-side a" /><i className="jsy-side b" /><i className="jsy-neck" />
              <b className="jsy-back" data-lf="back" style={{ "--bn": Math.max(4, [...name].length) } as React.CSSProperties}>{name}</b>
              <b className={`jsy-no${no.length > 2 ? " s" : ""}`} data-lf="shirtno">{no}</b>
              <span className={`jsy-mark${no ? " off" : ""}`} data-lf="mark">{badge}</span>
            </div>
          </div>
        </div>
        {!alone && shot}
        {words("jsy-say") ?? <span className="jsy-say" />}
      </div></div>
    );
  },

  vending: ({ shot, rows, words, label, badge, tab, alone, p }) => (
    <div className="tpc-st"><div className="vdm">
      <div className="vdm-box tpc-o" {...p("tp-obj")}>
        <div className="vdm-sign">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</div>
        <div className="vdm-mid">
          <div className="vdm-win">
            {alone ? <span className="vdm-shelf" aria-hidden>{Array.from({ length: KEYS }, (_, i) => <span key={i} className={`vdm-spot${rows.length && !rows[i] ? " off" : ""}`}><i className={`vdm-pack k${i % 3}`} data-lf="pack"><b>{rows[i] ? initials(rows[i].t) : "?"}</b></i><small>{codeOf(i)}</small></span>)}</span> : shot}
          </div>
          <div className="vdm-pad">
            <span className="vdm-lcd" data-lf="code" aria-hidden>{codeOf(0)}</span>
            <div className="vdm-keys">
              {(rows.length ? rows.slice(0, KEYS) : Array.from({ length: KEYS }, () => null)).map((r, i) => (r
                ? <button key={i} type="button" className={`vdm-key pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{codeOf(i)}</span></button>
                : <i key={i} className="vdm-key" data-lf="pick" aria-hidden><span>{codeOf(i)}</span></i>))}
            </div>
            <i className="vdm-coin" aria-hidden />
          </div>
        </div>
        <div className="vdm-tray"><i className="vdm-flap" data-lf="flap" aria-hidden />{words("vdm-tag", alone ? "Pick one" : "")}</div>
      </div>
      <i className="vdm-feet" aria-hidden />
    </div></div>
  ),

  score: ({ shot, rows, words, label, badge, alone, p }) => {
    const first = rows[0]?.t.trim() || "000", on = platesOf(first);
    return (
      <div className="tpc-st"><div className="scb">
        <div className="scb-board tpc-o" {...p("tp-obj")}>
          <div className="scb-top">{badge}{label && <em {...p("tp-label", fit(label))}>{label}</em>}</div>
          {!alone && shot}
          <div className="scb-plates" aria-hidden>
            {Array.from({ length: PLATES }, (_, i) => <b key={i} className={`scb-plate${on?.[i] === undefined ? " off" : /[.,]/.test(on[i]) ? " dot" : ""}`} data-lf="plate">{on?.[i] ?? ""}</b>)}
            <b className={`scb-plank${on ? " off" : ""}`} data-lf="plank">{on ? "" : first}</b>
          </div>
          {words("scb-say")}
        </div>
        <span className="scb-legs" aria-hidden><i /><i /></span>
      </div></div>
    );
  },
};
