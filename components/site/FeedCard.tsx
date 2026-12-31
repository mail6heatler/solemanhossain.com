import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { DEFAULT_MASCOT, type MascotSettings } from "@/lib/mascot";
import { srcSetFor } from "@/lib/sized";
import { dressOld } from "@/lib/cardDress";
import { linesOf, type MoreKey } from "@/lib/projectCard";
import { appOf, bumpersOf, feedOf, isFeedPoll, pairsOf, type FeedLook } from "@/lib/feedCard";
import { sfxOf, voteWordOf } from "@/lib/comicItem";
import { Box, CardLink, Meta, partFn, type PartAttrs, type PartFn } from "./cardParts";
import { Burst } from "./comicArt";
import FeedPoll from "./FeedPoll";
import { toonVars } from "./AwardToon";
import { BinBack, BinFront, CassetteBody, Crowd, DarkEyes, DholHero, Fan, Flag, HeadTable, HeroHead, PaperBall, Pencil, Pigeon, Reel, RoadDawn, RoadFar, RoadNear, RoadSky, RoadSun, Room, RoofBack, Street, Walker, WrestleBack } from "./feedArt";

/** a story's lines, without the marks of its lettering */
const plain = (text: string) => text.split("\n").map((x) => x.replace(/^(?:[-*+>]|\d+\.|#+)\s+/, "").replace(/[*_`]/g, "").trim()).filter(Boolean);
const cut = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 3).trimEnd()}…` : text);
const DAYS = ["S", "S", "M", "T", "W", "T", "F"];
const HARDLY = [0, 4]; // the two mornings the other one turned up

/**
 * One thought of the feed as a thing that answers (lib/feedCard.ts). ComicCard hands over to it, so the homepage's strip and the dashboard's live editor draw the
 * same card. It shares the project cards' frame (`.pj`, app/projects.css) in a comic panel's thick outline. Everything here stands still and finished;
 * feedEngine.ts brings it to life on the site. `mascot` is how Mini Shourobh looks.
 */
export default function FeedCard({ it, l, look, href, mascot, confetti = false, edit, foot, bar }: {
  it: Item; l: Look; look: FeedLook; href: string; mascot?: MascotSettings; confetti?: boolean; edit?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts), m = mascot ?? DEFAULT_MASCOT, u = `fd${it.id}`;
  const v = (k: MoreKey) => feedOf(look, it.card.more, k), dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  const pic = l.hide("pic") ? "" : it.media.map((x) => (x.type === "image" ? x.url : x.thumb ?? "")).find(Boolean) ?? "";
  const tab = edit ? { tabIndex: -1 } : {}, live = edit ? undefined : ("polite" as const);
  const capText = v("kick") || it.category, cap = capText ? <span className="fd-cap" {...p("sub")}>{capText}</span> : null;
  const n = Array.from(it.title).length, bangla = /[\u0980-\u09FF]/.test(it.title);
  const title = <h3 className={`pj-t${n > 40 ? " pj-t3" : n > 22 ? " pj-t2" : ""}${bangla ? " fd-bn" : ""}`} {...p("title")}>{it.title}</h3>;
  const story = plain(it.body);
  const line = (text: string) => (text && !l.hide("subtitle") ? <p className="pj-p" {...p("subtitle")}>{cut(text, 170)}</p> : null);
  const says = line(it.subtitle || story.join(" ")), under = line(it.subtitle);
  const meta = <Meta it={it} showCat={false} showStatus hideDate={l.hide("date")} p={p} />;
  const links = it.links.length > 0 && (
    <span className="pj-links" {...p("links")}>
      {it.links.slice(0, 3).map((x, i) => edit ? <span key={i} className="pj-b"><span>{x.label}</span></span>
        : <a key={i} className="pj-b" href={x.url} {...(x.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}><span>{x.label}</span></a>)}
    </span>
  );
  const Pic = ({ alt = it.title }: { alt?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={pic} srcSet={srcSetFor(pic)} sizes="240px" alt={alt} loading="lazy" decoding="async" />
  );
  const print = (cls: string) => (pic ? <span className={`fd-print ${cls}`} {...p("pic")}><Pic /></span> : null);
  const word = isFeedPoll(look) ? voteWordOf(look, it.comic.sfx) : sfxOf(look, it.comic.sfx);
  const pow = word ? <span className="fd-pow" aria-hidden><Burst spikes={12} seed={it.id} className="fd-powb" /><b style={{ fontSize: `${Math.min(30, 168 / Math.max(4, Array.from(word).length))}px` }}>{word}</b></span> : null;
  const go = (text: string, act = "go", cls = "") => <button type="button" className={`fd-go pj-hot${cls}`} data-do={act} {...tab} {...p(act === "loss" ? "pj-ask" : "pj-fly")}>{text}</button>;
  /** the writing under the drawing: `go` is the card's own button and what stands beside it; a picture the drawing has no place for stands beside the words */
  const words = (o: { go?: React.ReactNode; note?: React.ReactNode; top?: React.ReactNode; mid?: React.ReactNode; beside?: boolean } = {}) => {
    const text = <>
      {o.top === undefined ? title : o.top}{o.mid === undefined ? says : o.mid}{meta}
      {(o.go || links || o.note) && <div className="pj-row">{o.go}{links}{o.note}</div>}
    </>;
    return o.beside !== false && pic ? <div className="pj-tx fd-two"><div className="fd-words">{text}</div>{print("beside")}</div> : <div className="pj-tx">{text}</div>;
  };

  let inside: React.ReactNode;
  if (isFeedPoll(look)) {
    const art = look === "cutter" ? <>
      <div className="fd-mon"><i className="fd-rays" /><i className="fd-flash" />{pic ? print("whole") : <DholHero m={m} u={u} />}<span className="fd-file">{v("name")}</span></div>
    </> : look === "wrestle" ? <>
      <i className="fd-half" /><WrestleBack m={m} u={u} />{print("wall")}
      <span className="fd-say l" {...p("pj-say")}>{v("say")}</span><span className="fd-say r" {...p("pj-note")}>{v("a1")}</span>
    </> : look === "stand" ? <>
      <Crowd u={`${u}b`} a="#fff" b="#d8322c" />
      <div className="fd-ours"><div><Crowd u={`${u}a`} a="#fff" b="#6fc3ee" /></div></div>
      <b className="fd-big l" {...p("pj-num")}>{v("num")}</b><b className="fd-big r">{v("label")}</b>
      <Flag className="l" a="#6fc3ee" b="#fff" /><Flag className="r" a="#d8322c" b="#fff" />
      <div className="fd-line"><i /><HeroHead m={m} u={u} /></div>
      <div className="fd-lights" />{print("screen")}
    </> : look === "buzzer" ? <>
      <HeroHead m={m} u={u} className="fd-peep" />
      <div className="fd-desk"><div className="fd-top"><div className="fd-phone"><i className="fd-cable" /><div className="fd-glass"><b>99+</b></div></div></div></div>
      <div className="fd-msgs" data-says={JSON.stringify(linesOf(v("says"), 6))} {...p("pj-say")}>{linesOf(v("says"), pic ? 1 : 3).map((x, i) => <span key={i}>{x}</span>)}</div>{print("shot")}
      <span className="fd-bzz a">Bzzz</span><span className="fd-bzz b">Bzzz</span>
    </> : <>
      <Room m={m} u={u} /><Fan /><i className="fd-bulb" />{print("frame")}
      <i className="fd-dark" /><DarkEyes />
      <span className="fd-say wifi" {...p("pj-note")}>{v("a1")}</span><span className="fd-say dark" {...p("pj-say")}>{v("say")}</span>
    </>;
    inside = <FeedPoll id={it.id} options={it.poll_options} look={look} confetti={confetti} still={edit} artAttrs={p("pj-art")} voteAttrs={p("poll")} art={<>{art}{cap}{pow}</>}>{words({ beside: false })}</FeedPoll>;
  } else if (look === "rooftop") {
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <RoofBack m={m} /><div className="fd-birds" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <span key={i} className="fd-bird"><Pigeon /></span>)}</div>{cap}{pow}
      </div>
      {words({ go: <>{go(v("good"), "win")}{go(v("bad"), "loss", " alt")}</> })}
    </>;
  } else if (look === "spindoor") {
    const pairs = pairsOf(v("says")), [was, now] = pairs[0] ?? ["", it.title];
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-doorway" aria-hidden><i className="fd-canopy" /><div className="fd-drum"><i /><i /></div><i className="fd-mat" /></div>
        <div className="fd-io" data-pairs={JSON.stringify(pairs)}>
          <span className="fd-was" {...p("pj-ask")}><small>{v("head")}</small><b><i className="ti ti-search" aria-hidden /><span data-id="was">{was}</span></b></span>
          <span className="fd-now" aria-live={live} {...p("pj-say")}><small>{v("now")}</small><b data-id="now">{now}</b></span>
          <HeroHead m={m} u={u} className="fd-asker" />
        </div>{cap}{pow}
      </div>
      {words({ go: go(v("press")) })}
    </>;
  } else if (look === "lastapp") {
    const apps = linesOf(v("says"), 8);
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-handset">
          <div className="fd-status" aria-hidden><span /><i /><span><i className="ti ti-wifi" /></span></div>
          <div className="fd-apps" data-keep={v("good").toLowerCase()} style={{ "--cols": apps.length > 6 || apps.length === 4 ? 4 : 3 } as React.CSSProperties} {...p("pj-say")}>
            {apps.map((x, i) => { const [icon, c] = appOf(x); return <button key={i} type="button" className="fd-app pj-hot" style={{ "--c": c } as React.CSSProperties} aria-label={`Save ${x}`} {...tab}><span><i className={`ti ti-${icon}`} aria-hidden /></span><b>{x}</b></button>; })}
          </div>
        </div>{cap}{pow}
      </div>
      {words({ mid: <>{under}{story.length > 0 && <p className="fd-answer" {...p("body")}><HeroHead m={m} u={u} /><span className="fd-mine">{cut(story.join(" "), 190)}</span><span className="fd-first" aria-hidden {...p("pj-note")}>{v("say")}</span></p>}</>, go: go(v("press"), "back") })}
    </>;
  } else if (look === "nightroad") {
    const verses = story.slice(0, 14);
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <RoadSky /><span className="fd-lay dawn"><RoadDawn /></span><span className="fd-lay sun"><RoadSun /></span><span className="fd-lay far"><RoadFar /></span><span className="fd-lay near"><RoadNear /></span><Walker />
        <div className="fd-verses" {...p("body")}>{verses.map((x, i) => <p key={i} className="on" hidden={i >= 4}>{x}</p>)}</div>{cap}
      </div>
      {words({ mid: under, go: go(v("press")) })}
    </>;
  } else if (look === "cassette") {
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-tape">
          <CassetteBody />
          <div className="fd-label">{title}<small {...p("pj-note")}>{v("name")}</small></div>
          <div className="fd-window" aria-hidden><i className="fd-pack a" /><i className="fd-pack b" /></div><span className="fd-reel a"><Reel /></span><span className="fd-reel b"><Reel /></span>
          <span className="fd-pencil" aria-hidden><Pencil /></span>
        </div>{cap}{pow}
      </div>
      {words({ top: null, go: go(v("press")), note: <span className="fd-tally" {...p("pj-num")}>{v("label")} <b data-id="n">1</b></span> })}
    </>;
  } else if (look === "foggy") {
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-pane pj-hot" data-say={v("say")}>
          {pic ? <span className="fd-out" {...p("pic")}><Pic /></span> : <Street />}<i className="fd-fog" aria-hidden><b {...p("pj-say")}>{v("say")}</b></i><canvas aria-hidden /><i className="fd-drop a" aria-hidden /><i className="fd-drop b" aria-hidden /><i className="fd-glint" aria-hidden />
        </div>
        <span className="fd-decal" {...p("pj-note")}>{v("label")}</span>{cap}
      </div>
      {words({ beside: false })}
    </>;
  } else if (look === "rollcall") {
    const row = (name: string, who: string, there: (d: number) => boolean) => (
      <div className={`fd-pupil ${who}`} {...p(who === "good" ? "pj-say" : "pj-ask")}><span>{name}</span>{DAYS.map((_, i) => <b key={i} className={there(i) ? "yes" : "no"}><i>{there(i) ? "P" : "A"}</i></b>)}</div>
    );
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-book">
          <div className="fd-headline"><b {...p("pj-note")}>{v("head")}</b><span {...p("pj-num")}>Day <b data-id="n">7</b></span></div>
          <div className="fd-pupil days" aria-hidden><span />{DAYS.map((d, i) => <b key={i}>{d}</b>)}</div>
          {row(v("bad"), "bad", (d) => HARDLY.includes(d))}{row(v("good"), "good", () => true)}
          <span className="fd-stamp" aria-hidden><svg viewBox="0 0 60 78"><path d="M30 3c10 0 13 8 11 16l-4 17h-14l-4-17C17 11 20 3 30 3Z" fill="#a9581f" stroke="#17110d" strokeWidth="3" /><path d="M9 40h42l5 16H4Z" fill="#7a3c12" stroke="#17110d" strokeWidth="3" strokeLinejoin="round" /><path d="M6 56h48v9H6Z" fill="#1c7a44" stroke="#17110d" strokeWidth="3" strokeLinejoin="round" /></svg></span>
        </div>{cap}{pow}
      </div>
      {words({ go: go(v("press")) })}
    </>;
  } else if (look === "paperbin") {
    const thoughts = (story.length ? story : [it.subtitle || it.title]).slice(0, 8);
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-sheet" data-says={JSON.stringify(thoughts)} data-end={v("a1")} aria-live={live} {...p("body")}><i className="fd-pin" aria-hidden /><span data-id="say">{thoughts[0]}</span></div>
        <div className="fd-floor">
          {thoughts.map((x, i) => <button key={i} type="button" className="fd-ball pj-hot" data-i={i} aria-label={`Thought ${i + 1}`} style={i === 0 ? { visibility: "hidden" } : undefined} {...tab}><PaperBall k={i} /></button>)}
          <span className="fd-bin" {...p("pj-num")}><BinBack /><span className="fd-inbin" aria-hidden>{[0, 1, 2].map((i) => <i key={i}><PaperBall k={i + 3} /></i>)}</span><BinFront /><b data-id="n">0/{thoughts.length}</b></span>
        </div>{cap}{pow}
      </div>
      {words({ mid: under, go: go(v("press")) })}
      <span className="sr-only">{thoughts.join(" ")}</span>
    </>;
  } else {
    const b = bumpersOf(it.title);
    inside = <>
      <div className="fd-art" {...p("pj-art")}>
        <div className="fd-play pj-hot"><HeadTable m={m} words={b.words} title={b.all ? (p("title") as React.SVGProps<SVGGElement>) : undefined} /><i className="fd-pball" aria-hidden /></div>{cap}{pow}
      </div>
      {words({ top: b.all ? <h3 className="sr-only">{it.title}</h3> : undefined, go: go(v("press")), note: <span className="fd-tally" {...p("pj-num")}>{v("label")} <b data-id="n">0</b></span> })}
    </>;
  }

  return (
    <div className={`card pj fdc fd-${look}${pic ? "" : " no-pic"}${dr.cls}`} style={{ ...toonVars(m), ...dr.vars } as React.CSSProperties} data-still={dr.still ? "" : undefined}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">{inside}</div>
      </Box>
    </div>
  );
}
