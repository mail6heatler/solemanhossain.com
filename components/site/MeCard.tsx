import type { Item } from "@/lib/data";
import { MOODS } from "@/lib/settings";
import type { Look } from "@/lib/contentStyle";
import { linesOf, wordsOf, type MoreKey } from "@/lib/projectCard";
import { meOf, placeIn, versesOf, type MeLook } from "@/lib/meCard";
import { dressOld } from "@/lib/cardDress";
import { Box, CardLink, Meta, partFn, type PartAttrs, type PartFn } from "./cardParts";

/**
 * One entry of Me drawn as the thing it's about (lib/meCard.ts). NoteCard hands over to it, so the homepage row and the dashboard's live editor draw the same
 * card. It shares the project cards' frame (`.pj`, app/projects.css): a size container the drawing fills. Everything here stands still and finished;
 * meEngine.ts brings it to life on the site. The longer story and the tags are on the entry's own page, one click away.
 */
export default function MeCard({ it, l, look, href, owner, edit, foot, bar }: {
  it: Item; l: Look; look: MeLook; href: string; owner: string; edit?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts);
  const v = (k: MoreKey) => meOf(look, it.card.more, k);
  const pics = l.hide("pic") ? [] : it.media.map((m) => (m.type === "image" ? m.url : m.thumb ?? "")).filter(Boolean);
  const tab = edit ? { tabIndex: -1 } : {};
  const mood = MOODS[it.mood];
  const date = l.hide("date") ? "" : it.date_label, place = l.hide("date") ? "" : it.location;
  const kickText = v("kick") || it.category;
  const kick = kickText && kickText !== it.title ? <span className="me-k" {...p("sub")}>{kickText}</span> : null;
  const long = it.title.length > 40 ? " pj-t3" : it.title.length > 22 ? " pj-t2" : "";
  const title = <h3 className={`pj-t${long}`} {...p("title")}>{it.title}</h3>;
  // without a subtitle, the story's first line stands in for it
  const first = it.subtitle || it.body.split("\n").map((x) => x.replace(/^(?:[-*+>]|\d+\.|#+)\s+/, "").replace(/[*_`]/g, "").trim()).find(Boolean) || "";
  const line = first && !l.hide("subtitle") ? <p className="pj-p" {...p("subtitle")}>{first.length > 150 ? `${first.slice(0, 147).trimEnd()}…` : first}</p> : null;
  const meta = <Meta it={it} showCat={false} showStatus hideDate={l.hide("date")} p={p} />;
  const links = it.links.length > 0 && (
    <span className="pj-links" {...p("links")}>
      {it.links.slice(0, 3).map((x, i) => edit ? <span key={i} className="pj-b"><span>{x.label}</span></span>
        : <a key={i} className="pj-b" href={x.url} {...(x.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}><span>{x.label}</span></a>)}
    </span>
  );
  const row = links && <div className="pj-row">{links}</div>;
  const Pic = ({ src, alt = "" }: { src: string; alt?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" decoding="async" />
  );

  let inside: React.ReactNode;
  if (look === "toybox") {
    const says = linesOf(v("says"), 8), photo = pics[0] || it.card.face;
    const spec: [string, string, string][] = [["Model", owner, ""], ["Version", date, "date"], ["Made in", place, "place"], ["Mood", mood ? `${mood.emoji} ${mood.label}` : "", "mood"], ["Status", it.status, "status"]];
    inside = <>
      <i className="me-hole" aria-hidden />
      <div className="me-pack">{kick}{title}</div>
      <div className="me-toy">
        <div className="me-blister" {...p("pic")}>{photo ? <Pic src={photo} alt={it.title} /> : <b aria-hidden>{Array.from(owner || it.title)[0]?.toUpperCase()}</b>}<i aria-hidden /></div>
        <div className="me-side">
          <div className="me-bub" aria-live={edit ? undefined : "polite"} {...p("pj-say")}><span data-me="say">{says[0]}</span></div>
          <button type="button" className="me-try pj-hot" data-says={JSON.stringify(says)} {...tab} {...p("pj-fly")}>{v("press")}</button>
        </div>
      </div>
      {line}
      <dl className="me-spec" {...p("me-spec")}>{spec.filter(([, x]) => x).map(([k, x, key]) => <div key={k} {...(key ? p(key) : {})}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
      {row}
      {v("stamp") && <span className="me-tape" {...p("sticker")}><b>{v("stamp")}</b></span>}
    </>;
  } else if (look === "lantern") {
    inside = <>
      <div className="me-dark pj-hot" {...p("pic")}>
        {pics[0] && <Pic src={pics[0]} alt={it.title} />}
        <i className="me-night" aria-hidden />
        {pics[0] && <div className="me-lit" aria-hidden><div className="me-litin"><Pic src={pics[0]} /></div><i /></div>}
        <svg className="me-lamp" viewBox="0 0 44 66" aria-hidden><path d="M12 18C12 4 32 4 32 18" fill="none" stroke="#8a6a35" strokeWidth="3" /><path d="M13 16h18l4 8H9z" fill="#b0843d" /><path d="M11 24h22l2 28H9z" fill="#ffd77a" /><path d="M22 28C27 35 28 39 28 43C28 47 25 49 22 49C19 49 16 47 16 43C16 39 18 35 22 28Z" fill="#ff8a1f" /><path d="M22 37C24 40 25 42 25 44C25 46 24 47 22 47C20 47 19 46 19 44C19 42 20 40 22 37Z" fill="#fff6d0" /><path d="M7 52h30v5a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z" fill="#b0843d" /><path d="M11 24l-2 28M33 24l2 28M22 24v4" stroke="#8a6a35" strokeWidth="2" /></svg>
        {v("say") && <span className="me-wh" {...p("pj-say")}>{v("say")}</span>}
      </div>
      <div className="pj-tx">{kick}{title}{line}{meta}{row}</div>
    </>;
  } else if (look === "magnet") {
    const words = (k: "good" | "bad") => wordsOf(v(k), 4).map((w, i) => <span key={w} style={{ "--n": i } as React.CSSProperties}>{w}</span>);
    const two = v("bad") || v("a2");
    inside = <>
      <div className="me-field" {...p("pj-art")}>
        <svg className="me-mg" viewBox="0 0 120 104" aria-hidden>
          <path d="M8 74V52a52 52 0 0 1 104 0v22H78V52a18 18 0 0 0-36 0v22z" fill="#e5262b" /><path d="M8 52a52 52 0 0 1 16-37l9 9a39 39 0 0 0-12 28v22H8z" fill="#ff6a5e" />
          <path d="M8 74h34v24H8zM78 74h34v24H78z" fill="#e9eef2" /><path d="M8 74h12v24H8zM78 74h12v24H78z" fill="#fff" /><path d="M8 74h34M78 74h34" stroke="#0c2236" strokeOpacity=".25" strokeWidth="3" />
        </svg>
        <svg className="me-pull" viewBox="0 0 120 30" aria-hidden><g fill="none" stroke="#0c2236" strokeWidth="4" strokeLinecap="round"><path d="M14 4v9M25 7v12M36 4v9M84 4v9M95 7v12M106 4v9" /></g></svg>
        <div className="me-ws g">{words("good")}</div>
        <div className="me-ws b" aria-hidden>{words("bad")}</div>
      </div>
      {kick}{title}{line}{meta}
      {(v("a1") || two) && <div className="me-says" aria-live={edit ? undefined : "polite"} {...p("pj-say")}>{v("a1")}</div>}
      {two && <div className="me-two pj-hot" {...p("pj-ask")}>{(["1", "2"] as const).map((n) => <button key={n} type="button" aria-pressed={n === "1"} data-say={v(`a${n}`)} {...tab}>{v(`q${n}`)}</button>)}</div>}
      {row}
    </>;
  } else if (look === "discman") {
    inside = <>
      <div className="me-disc" {...p("pj-art")}>
        <div className="me-lid">
          <div className="me-cd" data-me="cd"><b className={it.title.length > 16 ? "s" : undefined}>{it.title}</b><i /></div>
          <i className="me-shine" aria-hidden />
        </div>
        <div className="me-keys">
          <span className="me-brand" {...p("brand")}>{v("name")}</span>
          <span className="me-lcd"><b data-me="track">TRACK 01</b><span data-me="count">REPEAT ∞</span></span>
          <button type="button" className="me-play pj-hot" aria-label="Play" aria-pressed={false} {...tab} {...p("pj-fly")}><svg viewBox="0 0 24 24" aria-hidden><path className="a" d="M7 4l13 8-13 8z" /><path className="b" d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg></button>
        </div>
        <span className="me-notes" aria-hidden><i>♪</i><i>♫</i><i>♪</i></span>
      </div>
      <div className="me-now">{pics[0] && <span className="me-case" {...p("pic")}><Pic src={pics[0]} alt="" /></span>}<div>{kick}{title}</div></div>
      {line}{meta}{row}
    </>;
  } else if (look === "novel") {
    const eye = v("eye");
    inside = <>
      <div className="me-desk" {...p("pj-art")}>
        <button type="button" className="me-bk pj-hot" aria-label={`Open ${it.title}`} aria-expanded={false} {...tab}>
          <span className="me-pgs"><span>{v("inside") || first}</span></span>
          <span className="me-cv">
            {eye || !pics[0] ? <>
              <svg className="me-rings" viewBox="0 0 150 220" preserveAspectRatio="none" aria-hidden>
                <path d="M0 0h150v220H0z" fill="#14060a" />
                <g fill="none" stroke="#e8202a" strokeWidth="6">{[34, 46, 58, 70, 82, 94, 106, 118, 130].map((r) => <path key={r} d={`M${75 - r * 1.25} 112Q75 ${112 - r * 1.5} ${75 + r * 1.25} 112Q75 ${112 + r * 1.5} ${75 - r * 1.25} 112Z`} />)}</g>
                <path d="M12 112Q75 48 138 112Q75 176 12 112Z" fill="#fff8ee" />
              </svg>
              <svg className="me-iris" viewBox="0 0 60 60" aria-hidden><circle cx="30" cy="30" r="27" fill="#e8202a" /><circle cx="30" cy="30" r="27" fill="none" stroke="#14060a" strokeWidth="5" /><circle cx="30" cy="30" r="12" fill="#14060a" /><circle cx="38" cy="21" r="5" fill="#fff8ee" /></svg>
              <i className="me-lidtop" aria-hidden />
              <span className="me-cvt">{it.title}</span>{v("by") && <span className="me-cvb">{v("by")}</span>}
            </> : <Pic src={pics[0]} alt={`The cover of ${it.title}`} />}
          </span>
        </button>
        {eye && <span className="me-eye" {...p("me-eye")}>{eye}</span>}
      </div>
      <div className="pj-tx">{kick}{title}{line}{meta}{row}</div>
    </>;
  } else if (look === "telly") {
    const now = v("now"), at = placeIn(now);
    inside = <>
      <div className="me-room" {...p("pj-art")}>
        <svg className="me-ant" viewBox="0 0 120 40" aria-hidden><path d="M60 40L22 3M60 40L100 6" stroke="#2a1a10" strokeWidth="4" strokeLinecap="round" /><circle cx="22" cy="4" r="4" fill="#2a1a10" /><circle cx="100" cy="6" r="4" fill="#2a1a10" /></svg>
        <button type="button" className="me-tv pj-hot" aria-label="Turn the dial" {...tab}>
          <span className="me-scr">
            <span className="me-chs">{pics.slice(0, 5).map((src, i) => <span key={i}><Pic src={src} alt={i ? "" : it.title} /></span>)}<span className="me-bars" /></span>
            <i className="me-snow" /><i className="me-glass" />
          </span>
          <span className="me-ctl"><i className="me-knob" data-me="knob" /><i className="me-knob s" /><i className="me-grille" /></span>
        </button>
      </div>
      <div className="pj-tx">{kick}{title}{line}{meta}
        {now && <div className="me-at" {...p("me-now")}><span>{now}</span>{at && <i aria-hidden>{Array.from({ length: at[1] }, (_, i) => <b key={i} className={i < at[0] ? "on" : undefined} />)}</i>}</div>}
        {row}
      </div>
    </>;
  } else if (look === "couplet") {
    const verses = versesOf(v("verses")), one = verses[0] ?? { lines: [first || it.title], by: "" };
    inside = <>
      <div className="me-page pj-hot" {...p("pj-art")}>
        <div className="me-phd"><div>{kick}{title}</div>{pics[0] && <span className="me-snap" {...p("pic")}><Pic src={pics[0]} alt="" /></span>}</div>
        <div className="me-vs" data-verses={JSON.stringify(verses)} aria-live={edit ? undefined : "polite"} {...p("pj-say")}>
          <p data-me="verse">{one.lines.map((x, i) => <span key={i} className="me-vl">{x}</span>)}</p>
          <small data-me="by">{one.by}</small>
        </div>
        <svg className="me-pen" viewBox="0 0 70 70" aria-hidden><path d="M2 68L10 46L22 60Z" fill="#c9a24b" /><path d="M10 46L48 6Q56 0 64 7Q71 15 64 22L22 60Z" fill="#1d1420" /><path d="M18 38L30 51" stroke="#c9a24b" strokeWidth="4" /><path d="M2 68L12 57" stroke="#1d1420" strokeWidth="1.5" /></svg>
        {verses.length > 1 && <button type="button" className="me-next" {...tab}><span data-me="no">1 of {verses.length}</span> Next</button>}
      </div>
      {line}{meta}{row}
    </>;
  } else {
    const names = linesOf(v("shelf"), 10), label = names[0] || v("label") || it.title;
    inside = <>
      <div className="me-vanity" {...p("pj-art")}>
        <button type="button" className="me-bot pj-hot" aria-label={v("press")} data-names={JSON.stringify(names)} {...tab}>
          <span className="me-cap" /><span className="me-neck" />
          <span className="me-glas"><i className="me-liq" /><i className="me-gl" /><span className="me-lab" data-me="label">{label}</span></span>
        </button>
        <span className="me-mist" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</span>
        {v("say") && <p className="me-air" {...p("pj-say")}>{v("say")}</p>}
      </div>
      <div className="pj-tx">{kick}{title}{line}{meta}<div className="pj-row"><button type="button" className="me-spr pj-hot" {...tab} {...p("pj-fly")}>{v("press")}</button>{links}</div></div>
    </>;
  }

  const dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  return (
    <div className={`card pj mec me-${look}${pics.length ? "" : " no-pic"}${l.className}${dr.cls}`} style={dr.vars ? { ...l.style, ...dr.vars } as React.CSSProperties : l.style} data-still={dr.still ? "" : undefined}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">{inside}</div>
      </Box>
    </div>
  );
}
