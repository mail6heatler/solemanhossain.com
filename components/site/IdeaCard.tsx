import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { srcSetFor } from "@/lib/sized";
import { dressOld } from "@/lib/cardDress";
import { linesOf, type MoreKey } from "@/lib/projectCard";
import { HOURS_MAX, MONTH_LETTERS, dotsPath, hoursOf, ideaOf, yearOf, type IdeaLook } from "@/lib/ideaCard";
import { Box, CardLink, Meta, partFn, type PartAttrs, type PartFn } from "./cardParts";

/** where each strip of a shredded page lands: whose place it takes, how far down, and its lean */
const STRIPS: [number, number, number][] = [[3, 13, -4], [6, -8, 3], [0, 19, -2], [8, 2, 5], [1, -12, -3], [9, 16, 2], [5, -4, -5], [2, 22, 4], [7, 7, -1], [4, -11, 3]];

/**
 * One influence as an experiment to touch (lib/ideaCard.ts). StudyCard hands over to it, so the homepage's shelf and the dashboard's live editor draw the same
 * card. It shares the project cards' frame (`.pj`, app/projects.css): a size container the drawing fills. Everything here stands still and finished;
 * ideasEngine.ts brings it to life on the site. The longer story and the tags are on the entry's own page, one click away.
 */
export default function IdeaCard({ it, l, look, href, edit, foot, bar }: {
  it: Item; l: Look; look: IdeaLook; href: string; edit?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts);
  const v = (k: MoreKey) => ideaOf(look, it.card.more, k), dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  const pic = l.hide("pic") ? "" : it.media.map((m) => (m.type === "image" ? m.url : m.thumb ?? "")).find(Boolean) ?? "";
  const tab = edit ? { tabIndex: -1 } : {};
  const kickText = v("kick") || it.category;
  const kick = kickText && kickText !== it.title ? <span className="id-k" {...p("sub")}>{kickText}</span> : null;
  const long = it.title.length > 40 ? " pj-t3" : it.title.length > 22 ? " pj-t2" : "";
  const title = <h3 className={`pj-t${long}`} {...p("title")}>{it.title}</h3>;
  // without a subtitle, the story's first line stands in for it
  const first = it.subtitle || it.body.split("\n").map((x) => x.replace(/^(?:[-*+>]|\d+\.|#+)\s+/, "").replace(/[*_`]/g, "").trim()).find(Boolean) || "";
  const line = first && !l.hide("subtitle") ? <p className="pj-p" {...p("subtitle")}>{first.length > 120 ? `${first.slice(0, 117).trimEnd()}…` : first}</p> : null;
  const stuck = it.study.line ? <p className="id-stuck" {...p("line")}>{it.study.line}</p> : null;
  const meta = <Meta it={it} showCat={false} showStatus hideDate={l.hide("date")} p={p} />;
  const links = it.links.length > 0 && (
    <span className="pj-links" {...p("links")}>
      {it.links.slice(0, 3).map((x, i) => edit ? <span key={i} className="pj-b"><span>{x.label}</span></span>
        : <a key={i} className="pj-b" href={x.url} {...(x.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}><span>{x.label}</span></a>)}
    </span>
  );
  const Pic = ({ alt = it.title }: { alt?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={pic} srcSet={srcSetFor(pic)} sizes="220px" alt={alt} loading="lazy" decoding="async" />
  );
  const small = pic ? <span className="id-who" {...p("pic")}><Pic /></span> : null;
  /** the writing under the drawing; `who` puts the picture beside the title, `go` is the card's own button and what stands beside it */
  const words = (o: { who?: boolean; go?: React.ReactNode; note?: React.ReactNode } = {}) => (
    <div className="pj-tx">
      {o.who && small ? <div className="id-head">{small}<div>{kick}{title}</div></div> : <>{kick}{title}</>}
      {line}{stuck}{meta}
      {(o.go || links || o.note) && <div className="pj-row">{o.go}{links}{o.note}</div>}
    </div>
  );

  let inside: React.ReactNode;
  if (look === "shred") {
    const says = v("secret") || it.title, size = says.length > 78 ? " s" : says.length > 42 ? " m" : "";
    inside = <>
      <div className="id-bin" {...p("pj-art")}>
        <div className="id-slot" aria-hidden><i /><b /></div>
        <p className="sr-only">{says}</p>
        <div className="id-paper" aria-hidden>
          {STRIPS.map(([to, down, lean], i) => (
            <span key={i} className="id-st" style={{ "--i": i, "--to": to - i, "--dn": down, "--ln": lean } as React.CSSProperties}>
              <span className="id-sheet">{pic && <span className="id-shot" {...(i === 4 ? p("pic") : {})}><Pic alt="" /></span>}<span className={`id-sx${size}`}>{says}</span></span>
            </span>
          ))}
        </div>
      </div>
      {words({ go: <button type="button" className="id-go pj-hot" data-a={v("q1")} data-b={v("q2")} {...tab} {...p("pj-ask")}>{v("q1")}</button> })}
    </>;
  } else if (look === "studio") {
    const says = linesOf(v("says"), 8);
    inside = <>
      <div className="id-booth" {...p("pj-art")}>
        {pic && <span className="id-cover" {...p("pic")}><Pic /></span>}
        <div className="id-desk">
          <span className="id-air" aria-hidden>ON AIR</span>
          <button type="button" className="id-mic pj-hot" aria-label="Next thing they talk about" {...tab}>
            <i aria-hidden /><i aria-hidden />
            <svg viewBox="0 0 110 150" aria-hidden><path d="M55 116v24M28 145h54" stroke="#17060a" strokeWidth="8" strokeLinecap="round" /><path d="M13 58v16a42 42 0 0 0 84 0V58" fill="none" stroke="#17060a" strokeWidth="7" strokeLinecap="round" /><rect x="27" y="5" width="56" height="96" rx="28" fill="#d9dde2" /><path d="M27 34a28 28 0 0 1 56 0v20H27z" fill="#98a2ad" /><path d="M31 22h48M27 33h56M27 44h56M41 9v45M55 5v49M69 9v45" stroke="#56616c" strokeWidth="2.5" /><path d="M27 54h56v9H27z" fill="#ff7a1a" /><path d="M37 72v12" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      {says.length > 0 && (
        <div className="id-topic" {...p("pj-say")}>
          <b data-id="no" aria-hidden>1/{says.length}</b><span data-id="topic" data-says={JSON.stringify(says)} aria-live={edit ? undefined : "polite"}>{says[0]}</span>
          <span className="id-wave" aria-hidden>{[0, 1, 2].map((g) => <svg key={g} viewBox="0 0 120 20" preserveAspectRatio="none"><path d={Array.from({ length: 30 }, (_, i) => (i % 3 !== g ? "" : `M${i * 4 + 1} ${(10 - (3 + (i * 7919) % 7)).toFixed(0)}h2v${(3 + (i * 7919) % 7) * 2}h-2z`)).join("")} /></svg>)}</span>
        </div>
      )}
      {words()}
    </>;
  } else if (look === "mirrorink") {
    const says = v("secret") || it.title, size = says.length > 78 ? " s" : says.length > 42 ? " m" : "";
    inside = <>
      <div className="id-folio pj-hot" {...p("pj-art")}>
        <div className="id-sk">
          {pic && <span className="id-taped" {...p("pic")}><Pic /></span>}
          <svg viewBox="0 0 160 92" aria-hidden fill="none" stroke="#6b3a1a" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M80 46C64 18 36 6 6 16C18 21 23 30 24 41C33 34 42 37 47 47C54 41 62 43 68 53L80 46C96 18 124 6 154 16C142 21 137 30 136 41C127 34 118 37 113 47C106 41 98 43 92 53Z" /><path d="M80 46L6 16M80 46L24 41M80 46L47 47M80 46L154 16M80 46L136 41M80 46L113 47" strokeWidth="1.1" /><path d="M80 36a5 5 0 1 0 .1 0M80 46v22M71 58l9-6 9 6M72 82l8-14 8 14" /><path d="M10 66h30M10 72h22M10 78h27M122 66h28M130 72h20M124 78h26" strokeWidth="1.1" opacity=".6" /></svg>
        </div>
        <div className={`id-mir${size}`}>
          <span className="sr-only">{says}</span>
          <p className="id-back" aria-hidden>{says}</p>
          <div className="id-glass" aria-hidden><div className="id-gin"><p>{says}</p></div></div>
          <i className="id-rim" aria-hidden />
        </div>
      </div>
      {words()}
    </>;
  } else if (look === "tank") {
    const says = linesOf(v("says"), 8);
    inside = <>
      <div className="id-well" {...p("pj-art")}>
        <div className="id-asks">
          {pic && <span className="id-print" {...p("pic")}><Pic /></span>}
          <span className="id-q" data-id="q" data-says={JSON.stringify(says)} data-end={v("a1")} aria-live={edit ? undefined : "polite"} {...p("pj-say")}>{says[0]}</span>
        </div>
        <div className="id-vat" aria-hidden>
          <div className="id-in"><div className="id-water"><svg viewBox="0 0 240 14" preserveAspectRatio="none"><path d="M0 7Q15 0 30 7T60 7T90 7T120 7T150 7T180 7T210 7T240 7V14H0Z" /></svg></div><i className="id-marks" /></div>
          <span className="id-what">{v("label")}</span>
          <i className="id-tap" /><i className="id-drip" />
        </div>
      </div>
      {words({
        go: <button type="button" className="id-go pj-hot" data-a={v("q1")} data-b={v("q2")} {...tab} {...p("pj-fly")}>{v("q1")}</button>,
        note: links ? null : <span className="pj-note" {...p("pj-note")}>{v("note")}</span>,
      })}
      {links && <span className="pj-note" {...p("pj-note")}>{v("note")}</span>}
    </>;
  } else if (look === "retro") {
    const says = linesOf(v("says"), 6);
    inside = <>
      <div className="id-pc" {...p("pj-art")}>
        <div className="id-crt">
          <div className="id-os">
            <div className="id-win"><b>{v("name")}</b><div className="id-term" data-says={JSON.stringify(says.length ? says : [first || it.title])}>{(says.length ? says : [first || it.title]).map((x, i) => <p key={i}>{x}</p>)}</div></div>
            {pic && <div className="id-win b" {...p("pic")}><b>photo.bmp</b><span><Pic /></span></div>}
          </div>
          <i className="id-glare" aria-hidden />
        </div>
        <div className="id-base"><i className="id-led" aria-hidden /><i className="id-floppy" aria-hidden /><button type="button" className="id-enter pj-hot" {...tab} {...p("pj-fly")}>Enter ↵</button></div>
      </div>
      {words()}
    </>;
  } else if (look === "orb") {
    inside = <>
      <div className="id-seer" {...p("pj-art")}>
        <div className="id-ball">
          <button type="button" className="id-stone pj-hot" data-says={JSON.stringify(linesOf(v("says"), 8))} {...tab}>
            <i className="id-mist a" aria-hidden /><i className="id-mist b" aria-hidden />
            <span data-id="see" aria-live={edit ? undefined : "polite"} {...p("pj-say")}>{v("say")}</span>
            <i className="id-shine" aria-hidden />
          </button>
          <svg className="id-claw" viewBox="0 0 160 38" aria-hidden><path d="M26 2C34 18 56 24 80 24S126 18 134 2L142 6C138 22 118 30 104 31L114 37H46L56 31C42 30 22 22 18 6Z" fill="#c08a35" /><path d="M46 37h68" stroke="#7d5518" strokeWidth="2" /></svg>
        </div>
        {pic && <span className="id-print" {...p("pic")}><Pic /></span>}
      </div>
      {words({ note: <span className="pj-note" {...p("pj-note")}>{v("note")}</span> })}
    </>;
  } else if (look === "coil") {
    inside = <>
      <div className="id-room pj-hot" {...p("pj-art")}>
        {pic && <span className="id-frame" {...p("pic")}><Pic /></span>}
        <svg className="id-tower" viewBox="0 0 120 180" aria-hidden>
          <g className="id-bolts" fill="none" stroke="#bfeaff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M18 20L4 8L-4 17L-20 2" /><path d="M102 20L117 11L122 22L142 8" /><path d="M66 10L74 -3L66 -9L76 -22" /></g>
          <path d="M10 150h100v20H10zM18 170h12v8H18zM90 170h12v8H90z" fill="#5a3519" /><path d="M10 150h100v6H10z" fill="#7d4c26" />
          <path d="M47 34h26v112H47z" fill="#c66a2a" /><path d={Array.from({ length: 18 }, (_, i) => `M47 ${41 + i * 5.6}h26`).join("")} stroke="#8a4212" strokeWidth="1.8" /><path d="M52 34v112" stroke="#f3b27c" strokeWidth="2.5" />
          <g fill="none" stroke="#e8994f" strokeWidth="4.5"><ellipse cx="60" cy="144" rx="42" ry="7" /><ellipse cx="60" cy="135" rx="42" ry="7" /><ellipse cx="60" cy="126" rx="42" ry="7" /></g>
          <ellipse cx="60" cy="24" rx="48" ry="16" fill="#8fa3c4" /><ellipse cx="60" cy="20" rx="46" ry="12" fill="#d5e0f2" /><ellipse cx="60" cy="19" rx="20" ry="4" fill="#8fa3c4" />
        </svg>
        <svg className="id-bulb" viewBox="0 0 56 92" aria-hidden><circle className="glow" cx="28" cy="28" r="28" fill="#ffe27a" /><path d="M28 6a22 22 0 0 0-11 41c3 2 4 5 4 9h14c0-4 1-7 4-9A22 22 0 0 0 28 6z" fill="#dcecff" fillOpacity=".28" stroke="#cfe2ff" strokeWidth="2" /><path d="M22 54l-3-20 5 5 4-6 4 6 5-5-3 20" fill="none" stroke="#ffcf5a" strokeWidth="2" strokeLinejoin="round" /><path d="M20 58h16v5H20zM21 65h14v5H21zM24 72h8v4h-8z" fill="#a9b6cc" /></svg>
        <canvas className="id-sky" aria-hidden />
      </div>
      {words({ go: <button type="button" className="id-go pj-hot" aria-pressed={false} {...tab} {...p("pj-fly")}>{v("press")}</button> })}
    </>;
  } else if (look === "dots") {
    const h = hoursOf(v("num")), y = yearOf(h);
    inside = <>
      <label className="id-hours" {...p("pj-ask")}>
        <span><b data-id="h">{h}</b> <span data-id="hw">{h === 1 ? "hour" : "hours"}</span> a day {v("label")}</span>
        <input type="range" className="pj-hot" min={0} max={HOURS_MAX} step={0.5} defaultValue={h} disabled={edit} aria-label={`Hours a day ${v("label")}`} />
      </label>
      <div className="id-year" {...p("pj-art")}>
        <svg viewBox="0 0 330 122" aria-hidden>
          <g className="id-mo">{MONTH_LETTERS.map((m, i) => <text key={i} x="3" y={9.4 + i * 10}>{m}</text>)}</g>
          <path className="id-all" d={dotsPath(365)} /><path className="id-gone" data-id="gone" d={dotsPath(y.days)} />
        </svg>
      </div>
      <div className="id-sum" {...p("pj-say")}><b><span data-id="days">{y.days}</span> days a year</b><span data-id="until">{y.until}</span></div>
      {words({ who: true })}
    </>;
  } else {
    const says = linesOf(v("says"), 8), names = linesOf(v("shelf"), 10);
    inside = <>
      <div className="id-plant" {...p("pj-art")}>
        <div className="id-left">
          <span className="id-bub" data-id="say" data-says={JSON.stringify(says)} aria-live={edit ? undefined : "polite"} {...p("pj-say")}>{says[0]}</span>
          <div className="id-pile" data-names={JSON.stringify(names)} aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="id-bk">{names[i % Math.max(1, names.length)]}</span>)}</div>
        </div>
        <div className="id-bot" aria-hidden>
          <svg viewBox="0 0 170 176"><path d="M85 28V12" stroke="#0a2c4a" strokeWidth="5" /><circle cx="85" cy="9" r="8" fill="#ffd23f" /><path d="M2 68h16v42H2zM152 68h16v42h-16z" fill="#0a2c4a" /><rect x="14" y="26" width="142" height="132" rx="26" fill="#14507f" /><path d="M40 26h90a26 26 0 0 1 26 26v8H14v-8a26 26 0 0 1 26-26z" fill="#1d6ba6" /><g className="id-eyes"><circle cx="56" cy="70" r="19" fill="#e4f7ff" /><circle cx="114" cy="70" r="19" fill="#e4f7ff" /><circle cx="53" cy="74" r="8" fill="#0a2c4a" /><circle cx="111" cy="74" r="8" fill="#0a2c4a" /></g><rect x="36" y="98" width="98" height="46" rx="9" fill="#05182a" /><path d="M38 98l9 13 9-13 9 13 10-13 10 13 10-13 9 13 10-13 9 13 9-13z" fill="#fff" /></svg>
          <span className="id-fly" />
          <svg className="id-jaw" viewBox="0 0 170 176"><path d="M38 134l9-12 9 12 9-12 10 12 10-12 10 12 9-12 10 12 9-12 9 12z" fill="#fff" /><rect x="28" y="133" width="114" height="32" rx="12" fill="#1d6ba6" /><circle cx="42" cy="149" r="4" fill="#0a2c4a" /><circle cx="128" cy="149" r="4" fill="#0a2c4a" /></svg>
          <span className="id-bits">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</span>
        </div>
      </div>
      {words({
        who: true,
        go: <button type="button" className="id-go pj-hot" {...tab} {...p("pj-fly")}>{v("press")}</button>,
        note: <span className="id-count" {...p("pj-num")}>{v("label")} <b data-id="n">0</b></span>,
      })}
    </>;
  }

  return (
    <div className={`card pj idc id-${look}${pic ? "" : " no-pic"}${dr.cls}`} style={dr.vars as React.CSSProperties} data-still={dr.still ? "" : undefined}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">{inside}</div>
      </Box>
    </div>
  );
}
