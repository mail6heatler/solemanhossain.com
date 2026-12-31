import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { srcSetFor } from "@/lib/sized";
import { linesOf, type MoreKey } from "@/lib/projectCard";
import { SCRAP_DAYS, scrapMotifOf } from "@/lib/scrapItem";
import { capsOf, clockOf, lifeOf, type LifeLook } from "@/lib/lifeCard";
import Markdown from "./Markdown";
import { Scene } from "./scrapArt";
import { Box, CardLink, LinkButtons, Meta, partFn, type PartAttrs, type PartFn } from "./cardParts";

/** how a picture on these cards is asked for: about as wide as the card (lifeEngine.ts asks for the later ones the same way) */
export const LIFE_SIZES = "(max-width: 760px) 78vw, 330px";

/** where the last day's signatures are on the shirt: from the left and the top in %, lean, letter size and pen; clear of the picture whatever its shape */
const SIGNED: [number, number, number, number, string][] = [[3, 77, -5, 19, "#1d3fbb"], [37, 80, 3, 16, "#15171c"], [84, 20, 78, 17, "#0b7a4b"], [94, 24, 84, 16, "#15171c"], [86, 47, 74, 15, "#6a2bb0"], [4, 90, 2, 15, "#0b7a4b"], [40, 91, -4, 18, "#1d3fbb"]];
/** signatures nobody can read, for a shirt without names */
const SCRIBBLES = ["M2 16c6-14 10-12 9-3s-5 9-3 3 9-12 12-7-3 10 1 8 6-9 9-8-1 8 3 7 7-8 11-6c3 2 6 3 12-2", "M3 9c8-8 14-6 8 4s-9 8-6 3 14-9 17-5 2 7 6 4 5-7 8-4 7 3 14-3M4 21c16-4 30-4 46-2", "M2 14l7-11 4 14 6-10 4 9c3-8 7-9 8-3s5 4 8 0 6-3 12-1", "M2 13c5-12 9-11 7-1s-4 9-1 1 8-11 9-3-3 11 1 3 9-9 10-1 3 5 7-2 5-6 8 0 4 3 9-2M10 23c12-3 22-3 34-2", "M3 15c3-12 12-14 11-5S6 20 9 12s13-8 12-2 8 5 9-1 7-4 7 1 6 3 11-1", "M3 17C12 1 17 3 12 13s-3 8 3 0 9-9 9-1-5 9-1 3 9-11 11-4-2 9 3 4 6-8 12-7M6 22l30-4", "M2 18C8 4 14 2 13 9S7 19 11 12s10-6 10 0 7 3 9-1 8-1 9 2 4 0 8-3M8 23h36"];

/** the drawn hands and heads in front of a stage: three rows, each a layer of its own so it can jump by itself */
const crowd = (row: number) => Array.from({ length: 11 }, (_, i) => {
  const x = i * 32 + row * 11 - 6, r = 8 + ((i * 7 + row * 5) % 3), y = 34 + ((i * 13 + row * 7) % 7), up = (i * 5 + row * 3) % 3;
  const body = `M${x - r - 5} 70v-13a${r + 5} ${r + 4} 0 0 1 ${2 * (r + 5)} 0v13z`, head = `M${x - r} ${y}a${r} ${r + 1} 0 1 0 ${2 * r} 0a${r} ${r + 1} 0 1 0 ${-2 * r} 0z`;
  const arm = up === 0 ? `M${x + r + 1} 60l5-34 5 1-2 33z` : up === 1 ? `M${x - r - 7} 60l-2-38 5-1 5 39zM${x + r + 2} 60l3-30 5 1-1 29z` : "";
  return body + head + arm;
}).join("");

/**
 * One of Life's cards (lib/lifeCard.ts): the pictures one at a time, each press bringing the next, and the story on the back. ScrapCard hands over to it, so the
 * homepage's row and the dashboard's live editor draw the same card (`turned` shows its back there). It shares the project cards' frame (`.pj`,
 * app/projects.css). Everything here stands still and finished with the first picture out; lifeEngine.ts brings it to life on the site.
 */
export default function LifeCard({ it, l, look, href, zoom, edit, turned, foot, bar }: {
  it: Item; l: Look; look: LifeLook; href: string; zoom?: React.ReactNode; edit?: boolean; turned?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts);
  const v = (k: MoreKey) => lifeOf(look, it.card.more, k);
  const tab = edit ? { tabIndex: -1 } : {};
  const seen = l.hide("pic") ? [] : it.media.filter((m) => m.type !== "audio");
  /** the pictures it goes through, each with its place in the full-screen viewer; a video without a picture of its own is only there */
  const pics = seen.map((m, i): [string, number] => [m.type === "image" ? m.url : m.thumb ?? "", i]).filter(([u]) => u);
  const n = pics.length, caps = capsOf(it.card.more);
  const date = l.hide("date") ? "" : it.date_label.trim(), place = l.hide("date") ? "" : it.location.trim();
  const sub = l.hide("subtitle") ? "" : it.subtitle.trim();
  const long = it.title.length > 30 ? " pj-t3" : it.title.length > 19 ? " pj-t2" : "";

  // the picture's frame has the picture's own shape (`--ar`, 4:3 until it has loaded), so it's always whole and the frame hugs it
  const shot = (
    <div className="lf-shot">
      <span className="lf-pic" data-lf="frame" data-pics={JSON.stringify(pics)} {...p(n ? "pic" : "scene")}>
        {n
          // eslint-disable-next-line @next/next/no-img-element
          ? <img data-lf="pic" src={pics[0][0]} srcSet={srcSetFor(pics[0][0])} sizes={LIFE_SIZES} alt={it.title} loading="lazy" decoding="async" />
          : <Scene motif={scrapMotifOf(it, it.scrap.motif)} />}
      </span>
    </div>
  );

  let stage: React.ReactNode;
  if (look === "trunk") {
    const paint = v("label") || place.split(",")[0].trim();
    stage = <>
      <div className="lf-lid" data-lf="lid">{shot}</div>
      <div className="lf-tin" data-lf="tin">
        <svg viewBox="0 0 320 74" preserveAspectRatio="none" aria-hidden>
          <path d="M0 0h320v74H0z" fill="#3e6079" /><path d="M0 0h320v9H0z" fill="#587d97" /><path d="M0 9h320v3H0z" fill="#22394a" />
          <path d="M0 33h320M0 56h320" stroke="#2f4c61" strokeWidth="2.5" /><path d="M0 35.5h320M0 58.5h320" stroke="#6f93ab" strokeWidth="1.2" />
          <path d="M0 74V50l6 4 5 9 9 5 4 6zM320 74V46l-8 9-4 8-10 4-5 7zM40 12l5 7 9 1 6-8zM262 12l4 5 11-1 3-4z" fill="#a4552c" /><path d="M0 74V60l5 6 4 8zM320 74V58l-6 7-5 9z" fill="#7a3a1b" />
        </svg>
        <i className="lf-corner a" aria-hidden /><i className="lf-corner b" aria-hidden /><i className="lf-latch" aria-hidden />
        {paint && <span className="lf-paint" {...p("pj-num")}>{paint}</span>}
      </div>
    </>;
  } else if (look === "shirt") {
    const names = linesOf(v("shelf"), 7), pocket = v("label") || date;
    stage = <>
      <svg className="lf-cloth" viewBox="0 0 320 60" preserveAspectRatio="xMidYMin meet" aria-hidden>
        <path d="M104 0C112 26 134 44 160 52 186 44 208 26 216 0z" fill="#dfe5f0" /><path d="M118 0C126 18 142 32 160 38 178 32 194 18 202 0z" fill="#c9d2e3" />
        <path d="M92 0h28c4 16 18 30 40 38l-22 20C112 44 96 24 92 0zM228 0h-28c-4 16-18 30-40 38l22 20c26-14 42-34 46-58z" fill="#fff" stroke="#b7c1d4" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M100 4c5 18 18 34 37 46M220 4c-5 18-18 34-37 46" fill="none" stroke="#c4cddd" strokeWidth="1.3" strokeDasharray="4 3" />
      </svg>
      <i className="lf-placket" aria-hidden />
      <div className="lf-names" {...p("pj-key")} aria-hidden={names.length ? undefined : true}>
        {SIGNED.slice(0, names.length || 5).map(([x, y, turn, size, pen], i) => (
          <span key={i} style={{ left: `${x}%`, top: `${y}%`, rotate: `${turn}deg`, fontSize: size, color: pen }}>
            {names[i] ?? <svg viewBox="0 0 54 26" width={size * 2.7} height={size * 1.3} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={SCRIBBLES[i]} /></svg>}
          </span>
        ))}
      </div>
      {pocket && <span className="lf-pocket" {...p("pj-num")}><b>{pocket}</b></span>}
      {shot}
      {!edit && <canvas className="lf-ink" data-lf="ink" data-id={it.id} aria-hidden />}
      <span className="lf-mine" data-lf="mine" aria-hidden />
      <svg className="lf-marker" data-lf="marker" viewBox="0 0 26 84" aria-hidden><path d="M13 84l-4-11h8z" fill="#c81e2c" /><path d="M8 62h10v12H8z" fill="#e9ecf2" /><path d="M4 18h18v46H4z" fill="#c81e2c" /><path d="M4 0h18v22H4z" fill="#8d101b" /><path d="M7 24v36" stroke="#fff" strokeWidth="2.5" opacity=".5" /></svg>
      <button type="button" className="lf-wash pj-hot" data-lf="wash" hidden {...tab}>Wash it</button>
    </>;
  } else if (look === "lift") {
    const over = v("label") || date, floors = Math.max(n, 1);
    stage = <>
      <div className="lf-lintel"><b className="lf-led" data-lf="led" aria-hidden>▲ 01</b>{over && <span {...p("pj-note")}>{over}</span>}</div>
      <div className="lf-cab">{shot}<i className="lf-door a" data-lf="da" aria-hidden /><i className="lf-door b" data-lf="db" aria-hidden /></div>
      <div className="lf-floors" {...p("pj-pad")} style={{ "--c": floors <= 8 ? floors : floors <= 20 ? Math.ceil(floors / 2) : Math.ceil(floors / 3) } as React.CSSProperties}>
        {Array.from({ length: floors }, (_, i) => <button key={i} type="button" className={`pj-hot${i ? "" : " on"}`} data-floor={i} aria-label={`Floor ${i + 1}`} {...tab}>{i + 1}</button>)}
      </div>
    </>;
  } else if (look === "gig") {
    stage = <>
      <div className="lf-beams" aria-hidden>{[0, 1, 2, 3].map((i) => <svg key={i} className={`b${i}`} data-lf="beam" viewBox="0 0 60 300" preserveAspectRatio="none"><path d="M27 0h6l27 300H0z" /></svg>)}</div>
      <svg className="lf-truss" viewBox="0 0 320 20" preserveAspectRatio="none" aria-hidden><path d="M0 3h320M0 14h320" stroke="#8c93b8" strokeWidth="2.5" /><path d={Array.from({ length: 21 }, (_, i) => `M${i * 16} ${i % 2 ? 3 : 14}l16 ${i % 2 ? 11 : -11}`).join("")} stroke="#6c7399" strokeWidth="1.6" /></svg>
      <div className="lf-screen">{shot}</div>
      <div className="lf-floorlit">
        <span className="lf-song" {...p("pj-num")}><b data-lf="count">1</b>{v("label")}</span>
        {[0, 1, 2].map((i) => <svg key={i} className={`lf-crowd c${i}`} data-lf="crowd" viewBox="0 0 330 70" preserveAspectRatio="xMidYMax slice" aria-hidden><path d={crowd(i)} /></svg>)}
      </div>
    </>;
  } else if (look === "turf") {
    stage = <>
      {shot}
      <div className="lf-pitch">
        <div className="lf-board" {...p("pj-res")}>
          <span>{v("name")}</span><b data-lf="us">0</b><i aria-hidden>:</i><b data-lf="them">0</b><span>{v("q1")}</span>
          <em data-lf="shout" data-in={v("a1")} data-out={v("a2")} aria-live={edit ? undefined : "polite"} />
        </div>
        <button type="button" className="lf-goal pj-hot" data-lf="goal" aria-label="Shoot at the goal" {...tab} {...p("pj-fly")}>
          <svg className="lf-net" data-lf="net" viewBox="0 0 240 78" preserveAspectRatio="none" aria-hidden>
            <path d={`${Array.from({ length: 19 }, (_, i) => `M${12 + i * 12} 5V74`).join("")}${Array.from({ length: 7 }, (_, i) => `M6 ${10 + i * 10}H234`).join("")}`} stroke="#fff" strokeWidth="1" opacity=".45" fill="none" />
            <path d="M4 78V4H236V78" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
          </svg>
          <span className="lf-chair" data-lf="chair" aria-hidden>
            <svg viewBox="0 0 44 56"><path d="M8 3q14-5 28 0l-2 27H10z" fill="#d8262f" /><path d="M15 8v17M22 7v18M29 8v17" stroke="#8d1118" strokeWidth="2.4" strokeLinecap="round" /><path d="M5 28h34l3 8H2z" fill="#f0404a" /><path d="M6 36l-3 19M38 36l3 19M14 36l-1 15M30 36l1 15" stroke="#b01a22" strokeWidth="4" strokeLinecap="round" /><path d="M4 18v14M40 18v14" stroke="#b01a22" strokeWidth="3.5" strokeLinecap="round" /></svg>
          </span>
        </button>
        <svg className="lf-ball" data-lf="ball" viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="18.5" fill="#fff" stroke="#10241a" strokeWidth="2" /><path d="M20 11l8 6-3 9H15l-3-9z" fill="#10241a" /><path d="M20 11V2M28 17l9-3M25 26l5 8M15 26l-5 8M12 17l-9-3" stroke="#10241a" strokeWidth="2" /></svg>
      </div>
    </>;
  } else if (look === "tong") {
    const at = clockOf(v("now"));
    stage = <>
      <div className="lf-roof"><span className="lf-sign" {...p("pj-num")}>{v("label")}</span><i className="lf-bulb" aria-hidden /></div>
      {shot}
      <div className="lf-counter">
        <svg className="lf-kettle" data-lf="kettle" viewBox="0 0 84 66" aria-hidden><path d="M22 20C22 2 60 2 60 20" fill="none" stroke="#1b1e24" strokeWidth="5" strokeLinecap="round" /><path d="M60 34l16-16 6 5-14 26z" fill="#8f979f" /><path d="M16 22h50l6 34q0 8-8 8H18q-8 0-8-8z" fill="#aab2ba" /><path d="M16 22h50l1.5 8H14.5z" fill="#d6dbe0" /><path d="M10 56q0 8 8 8h46q8 0 8-8l-1-6H11z" fill="#3a2f28" /><circle cx="41" cy="18" r="4.5" fill="#1b1e24" /></svg>
        <span className="lf-glass" aria-hidden><i className="lf-pour" data-lf="pour" /><i className="lf-tea" data-lf="tea" /><svg viewBox="0 0 30 44"><path d="M3 2h24l-3 38q0 2-2 2H8q-2 0-2-2z" fill="#ffffff1f" stroke="#e9f2ff" strokeWidth="2" /><path d="M10 6l1.5 30" stroke="#fff" strokeWidth="1.8" opacity=".6" strokeLinecap="round" /></svg><em className="s1" /><em className="s2" /></span>
        <span className="lf-done"><b data-lf="count">1</b><span>cha</span></span>
        <span className="lf-empties" data-lf="empties" aria-hidden>{Array.from({ length: 6 }, (_, i) => <svg key={i} viewBox="0 0 16 22"><path d="M2 2h12l-1.5 17q0 1.5-1.5 1.5H5q-1.5 0-1.5-1.5z" fill="#ffffff14" stroke="#cbd8ee" strokeWidth="1.5" /><path d="M4 17h8l-.3 2.5H4.5z" fill="#a4551c" /></svg>)}</span>
        <span className="lf-clock" data-lf="clock" data-min={at} aria-hidden><i className="h" data-lf="hh" style={{ transform: `rotate(${at / 2}deg)` }} /><i className="m" data-lf="mm" style={{ transform: `rotate(${at * 6}deg)` }} /></span>
      </div>
    </>;
  } else {
    const on = new Set(it.scrap.days);
    const plates = (from: number, to: number) => SCRAP_DAYS.slice(from, to).map((d, i) => <span key={d} className={`lf-plate d${from + i}${on.has(from + i) ? "" : " off"}`}>{d[0]}<span className="sr-only">{on.has(from + i) ? `${d}: done` : `${d}: rest day`}</span></span>);
    stage = <>
      <div className="lf-mirror">{shot}</div>
      <div className="lf-rack">
        <span className="lf-reps" {...p("pj-num")}><b data-lf="count">0</b>{v("label")}</span>
        <div className="lf-bar" data-lf="bar"><i aria-hidden />
          <span className="lf-side" {...p("days")}>{plates(0, 3)}</span><span className="lf-side b">{plates(3, 7)}</span>
        </div>
        <i className="lf-post a" aria-hidden /><i className="lf-post b" aria-hidden />
      </div>
    </>;
  }

  const story = it.body.trim(), more = !!(story || date || place || it.mood || it.status || it.category || it.links.length || (it.tags.length && !l.hide("tags")));
  return (
    <div className={`card pj lfc lf-${look}${n ? "" : " no-pic"}${turned && more ? " lf-over" : ""}`}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">
          <div className="lf-front">
            <div className="lf-stage" {...p("pj-art")}>{stage}</div>
            <div className="pj-tx">
              <h3 className={`pj-t${long}`} {...p("title")}>{it.title}</h3>
              {(sub || caps.some(Boolean)) && <p className="pj-p" data-lf="line" data-sub={sub} data-caps={caps.length ? JSON.stringify(caps) : undefined} {...p("subtitle")}>{caps[0] || sub}</p>}
            </div>
            <div className="lf-row">
              <button type="button" className="lf-go pj-hot" data-lf="go" {...tab} {...p("pj-ask")}>{v("press")}</button>
              {n > 0 && (zoom || edit) && <span className="lf-zoom" data-lf="zoom" data-at={pics[0][1]}>{zoom ?? <i className="ti ti-arrows-maximize" aria-hidden />}<b data-lf="no" aria-hidden>1/{n}</b></span>}
              {more && <button type="button" className="lf-turn pj-hot" data-lf="turn" aria-label={`${v("q2")}: turn the card over`} {...tab} {...p("pj-switch")}><i className="ti ti-rotate" aria-hidden /><span>{v("q2")}</span></button>}
            </div>
          </div>
          {more && (
            <div className="lf-back">
              <div className="lf-top"><h4>{it.title}</h4><button type="button" className="lf-turn pj-hot" data-lf="back" aria-label="Turn the card back to the pictures" {...tab}><i className="ti ti-arrow-back-up" aria-hidden /><span>Back</span></button></div>
              {story && <Markdown className="md lf-md" {...p("body")}>{it.body}</Markdown>}
              <Meta it={it} showStatus hideDate={l.hide("date")} p={p} />
              <LinkButtons it={it} p={p} />
              {it.tags.length > 0 && !l.hide("tags") && <div className="tags" {...p("tags")}>{it.tags.map((t) => <span key={t}>{t}</span>)}</div>}
            </div>
          )}
        </div>
      </Box>
    </div>
  );
}
