import type { LifeTemplate } from "@/lib/cardTemplates";
import type { Stage } from "./TplCard";
import { PIECES, TIERS, initials } from "./tplParts";

/**
 * The six things of Life's template collection (lib/cardTemplates.ts), drawn at rest: a tiffin carrier, a carrom board, the back of a rickshaw, a tear-off
 * calendar, a slide viewer, a lit-up gate. app/templates.css styles them and tplEngine.ts moves them, by their `data-lf`. What's `tpc-o` is the thing itself: it
 * takes the owner's colour and material. A thing with a place for each item of the list (a tier, a piece) shows as many as fit and turns the page after (tplParts.ts).
 */
const Wheel = ({ side }: { side: "a" | "b" }) => (
  <svg className={`rxa-wheel ${side}`} data-lf="wheel" viewBox="0 0 64 64" aria-hidden>
    <circle cx="32" cy="32" r="29" fill="none" stroke="#14161a" strokeWidth="5" /><circle cx="32" cy="32" r="25" fill="none" stroke="#c9d1d8" strokeWidth="2.5" />
    <path d={Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI) / 9, x = Math.cos(a) * 24, y = Math.sin(a) * 24; return `M${(32 - x).toFixed(1)} ${(32 - y).toFixed(1)}L${(32 + x).toFixed(1)} ${(32 + y).toFixed(1)}`; }).join("")} stroke="#aab4bd" strokeWidth="1.4" />
    <circle cx="32" cy="32" r="5" fill="#c9d1d8" stroke="#14161a" strokeWidth="1.5" />
  </svg>
);

export const LIFE_STAGES: Record<LifeTemplate, (s: Stage) => React.ReactNode> = {
  tiffin: ({ shot, rows, words, label, badge, tab, p }) => (
    <div className="tpc-st tfn">
      <i className="tfn-cloth" aria-hidden />
      <div className="tfn-can" {...p("tp-obj")}>
        <i className="tfn-arch" aria-hidden />
        <span className="tfn-lid tpc-o" data-lf="lid">{badge}{label && <em {...p("tp-label")}>{label}</em>}</span>
        {(rows.length ? rows.slice(0, TIERS) : [null, null, null, null]).map((r, i) => (r
          ? <button key={i} type="button" className={`tfn-tier tpc-o pj-hot${i ? "" : " on"}`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{r.t || i + 1}</span></button>
          : <i key={i} className={`tfn-tier tpc-o${i ? "" : " on"}`} data-lf="pick" aria-hidden />))}
        <i className="tfn-foot tpc-o" aria-hidden />
        <i className="tfn-clip a" aria-hidden /><i className="tfn-clip b" aria-hidden />
        <svg className="tfn-steam" viewBox="0 0 60 40" aria-hidden><path className="s1" d="M20 38c-7-8 6-12 0-20s5-10 1-16" /><path className="s2" d="M40 38c-7-8 6-12 0-20s5-10 1-16" /></svg>
      </div>
      <div className="tfn-side">{shot}{words("tfn-tag")}</div>
    </div>
  ),

  carrom: ({ shot, rows, words, label, badge, tab, p }) => (
    <div className="tpc-st crm tpc-o" {...p("tp-obj")}>
      <div className="crm-play">
        <svg className="crm-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M4 4L20 20M96 4L80 20" /></svg>
        <i className="crm-hole tl" aria-hidden /><i className="crm-hole tr" aria-hidden /><i className="crm-hole bl" data-lf="hole" aria-hidden /><i className="crm-hole br" data-lf="hole" aria-hidden />
        {shot}
        <div className="crm-base">
          <div className="crm-men">
            {(rows.length ? rows.slice(0, PIECES) : Array.from({ length: 6 }, () => null)).map((r, i) => (r
              ? <button key={i} type="button" className={`crm-man m${i % 3} pj-hot`} data-lf="pick" data-i={i} aria-label={r.t} {...tab}><span>{initials(r.t)}</span></button>
              : <i key={i} className={`crm-man m${i % 3}`} data-lf="pick" aria-hidden />))}
          </div>
          <i className="crm-striker" data-lf="striker" aria-hidden />
        </div>
      </div>
      <div className="crm-rail">{badge}{words("crm-name", label) ?? <span className="crm-name" />}</div>
    </div>
  ),

  ricksha: ({ shot, words, label, badge, p }) => (
    <div className="tpc-st rxa">
      <div className="rxa-tin tpc-o" data-lf="tin" {...p("tp-obj")}>
        <i className="rxa-band" aria-hidden />
        <div className="rxa-top"><i className="rxa-sun" aria-hidden />{label && <span className="rxa-plate" {...p("tp-label")}>{label}</span>}{badge}</div>
        <div className="rxa-mid"><i className="rxa-rays" aria-hidden />{shot}</div>
        {words("rxa-paint")}
        <i className="rxa-band b" aria-hidden />
      </div>
      <div className="rxa-road" aria-hidden>
        <Wheel side="a" /><Wheel side="b" /><i className="rxa-axle" />
        <svg className="rxa-bell" data-lf="bell" viewBox="0 0 40 34"><path d="M4 24a16 16 0 0 1 32 0z" fill="#d9dfe5" stroke="#14161a" strokeWidth="2.2" /><path d="M10 21a10 10 0 0 1 8-8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><path d="M2 24h36v4H2z" fill="#8d979f" stroke="#14161a" strokeWidth="2" /><circle cx="20" cy="6" r="3" fill="#8d979f" stroke="#14161a" strokeWidth="2" /></svg>
      </div>
    </div>
  ),

  almanac: ({ shot, words, label, date, badge, p }) => (
    <div className="tpc-st aqc">
      <i className="aqc-nail" aria-hidden />
      <div className="aqc-board tpc-o" {...p("tp-obj")}>
        {shot}
        <div className="aqc-pad">
          <div className="aqc-head"><i aria-hidden />{label ? <span {...p("tp-label")}>{label}</span> : badge}<i aria-hidden /></div>
          <div className="aqc-leaves">
            <span className="aqc-leaf under" data-lf="under" aria-hidden><b /><small /></span>
            <span className="aqc-leaf" data-lf="leaf">{words("aqc-day", date || "1")}</span>
          </div>
        </div>
      </div>
    </div>
  ),

  slides: ({ shot, words, label, badge, p }) => (
    <div className="tpc-st svw">
      <div className="svw-mount" data-lf="mount">{shot}{words("svw-note")}</div>
      <div className="svw-view" {...p("tp-obj")}>
        <svg className="svw-reel" data-lf="reel" viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="57" fill="#f3f0e6" stroke="#0004" strokeWidth="2" /><circle cx="60" cy="60" r="13" fill="none" stroke="#0005" strokeWidth="2" /><circle cx="60" cy="60" r="4" fill="#0007" />
          {Array.from({ length: 14 }, (_, i) => <rect key={i} x="54.500" y="8" width="11" height="14" rx="2" fill={i % 2 ? "#2b3a52" : "#6a4b2c"} transform={`rotate(${(i * 360) / 14} 60 60)`} />)}
        </svg>
        <span className="svw-body tpc-o"><i className="svw-eye" data-lf="eye" aria-hidden /><span className="svw-plate">{badge}{label && <em {...p("tp-label")}>{label}</em>}</span><i className="svw-eye" data-lf="eye" aria-hidden /></span>
        <i className="svw-lever" data-lf="lever" aria-hidden />
      </div>
    </div>
  ),

  lights: ({ shot, words, label, badge, p }) => (
    <div className="tpc-st evl">
      <div className="evl-top" aria-hidden>{[0, 1, 2, 3].map((i) => <svg key={i} viewBox="0 0 80 22"><path d="M0 2q40 26 80 0" fill="none" stroke="#fff6" strokeWidth="1.2" />{[8, 24, 40, 56, 72].map((x, k) => { const t = x / 80; return <circle key={x} className={`evl-b b${(i * 5 + k) % 3}`} cx={x} cy={2 + 52 * t * (1 - t)} r="3" />; })}</svg>)}</div>
      <div className="evl-gate" data-lf="gate" {...p("tp-obj")}>
        <div className="evl-sign tpc-o" data-lf="sign">{badge}{words("evl-say", label)}</div>
        <div className="evl-in">
          <span className="evl-post tpc-o" aria-hidden><i className="b0" /><i className="b1" /><i className="b2" /></span>
          {shot}
          <span className="evl-post tpc-o" aria-hidden><i className="b0" /><i className="b1" /><i className="b2" /></span>
        </div>
      </div>
      <i className="evl-floor" aria-hidden />
    </div>
  ),
};
