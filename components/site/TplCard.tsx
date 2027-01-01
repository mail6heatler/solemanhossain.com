import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { capsOf } from "@/lib/lifeCard";
import { SCRAP_MOTIFS, scrapMotifOf, type ScrapMotif } from "@/lib/scrapItem";
import { dressNew, type DressLayout } from "@/lib/cardDress";
import { FEED_MOTIFS, feedIcon, feedMotifOf } from "@/lib/feedMotif";
import { GROWTH_MOTIFS, growthIcon, growthMotifOf } from "@/lib/growthMotif";
import { TRIP_MOTIFS, tripIcon, tripMotifOf } from "@/lib/tripMotif";
import { IDEA_MOTIFS, ideaIcon, ideaMotifOf } from "@/lib/ideaMotif";
import { MADE_MOTIFS, madeIcon, madeMotifOf } from "@/lib/madeMotif";
import { ME_MOTIFS, meIcon, meMotifOf } from "@/lib/meMotif";
import { DEFAULT_MASCOT, type MascotSettings } from "@/lib/mascot";
import { TEMPLATES, isFeedTemplate, isGrowthTemplate, isIdeaTemplate, isMadeTemplate, isMeTemplate, isTripTemplate, templateWord, type Row, type TemplateLook } from "@/lib/cardTemplates";
import type { MoreKey } from "@/lib/projectCard";
import { MotifIcon, Scene } from "./scrapArt";
import { Back, Buttons, Shot, hasMore, picsOf } from "./CardSides";
import { Box, CardLink, partFn, type PartAttrs, type PartFn } from "./cardParts";
import { toonVars } from "./AwardToon";
import { HeroBust, HeroHead, HeroStand } from "./feedArt";
import { FEED_STAGES } from "./tplFeed";
import { GROWTH_STAGES } from "./tplGrowth";
import { IDEA_STAGES } from "./tplIdeas";
import { LIFE_STAGES } from "./tplLife";
import { MADE_STAGES } from "./tplMade";
import { ME_STAGES } from "./tplMe";
import { TRIP_STAGES } from "./tplTrips";
import { saidOn } from "./tplParts";

const STAGES = { ...LIFE_STAGES, ...ME_STAGES, ...MADE_STAGES, ...IDEA_STAGES, ...FEED_STAGES, ...GROWTH_STAGES, ...TRIP_STAGES };

/** What a template's drawing gets to work with (tplLife.tsx, tplMe.tsx, tplMade.tsx, tplIdeas.tsx, tplFeed.tsx, tplGrowth.tsx, tplTrips.tsx): the picture in its frame, the words of the list, and the small drawing on the thing. */
export type Stage = {
  shot: React.ReactNode; rows: Row[]; /** how many pictures */ n: number; lay: DressLayout; p: PartFn; tab: { tabIndex?: number };
  /** what's written on the thing: the Card details box, else the entry's date or place */ label: string; date: string;
  /** the words of the list's first thing, which the engine changes with every press; null when there's nothing to say */ words: (className: string, none?: string) => React.ReactNode;
  /** the drawing the owner picked, small, on the thing itself */ badge: React.ReactNode;
  /** no picture and no drawing chosen for its place: a thing of every section but Life then stands alone, bigger, with no empty frame beside it */ alone: boolean;
  title: string; /** a word of this design's own, from its Card details */ word: (k: MoreKey) => string;
  /** Mini Shourobh, on Feed's and Growth's: down to the chest, his head, or standing; `key` makes his drawing's ids its own on the card */ me: { bust: (key: string, shocked?: boolean) => React.ReactNode; head: (key: string) => React.ReactNode; stand: (key: string) => React.ReactNode };
  /** what the ballot box asks, on a poll */ poll: { id: number; options: string[]; confetti: boolean; still: boolean } | null;
};

/** the story's first words, without their marks (#, **, links), for the layouts that show some of it on the front */
const plain = (md: string) => md.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^[#>\-*+\s]+/gm, "").replace(/[*_`~]/g, "").replace(/\s+/g, " ").trim().slice(0, 420);

/** The small drawings of every section but Life are icons, each section with a list of its own: the one the owner picked, else what the card is about; "" for Life, whose drawings are its own */
function iconFor(look: TemplateLook, art: string, it: Item) {
  const own = art.startsWith("m:") ? art.slice(2) : "";
  if (isMeTemplate(look)) return meIcon(ME_MOTIFS.find(([k]) => k === own)?.[0] ?? meMotifOf(it));
  if (isFeedTemplate(look)) return feedIcon(FEED_MOTIFS.find(([k]) => k === own)?.[0] ?? feedMotifOf(it));
  if (isGrowthTemplate(look)) return growthIcon(GROWTH_MOTIFS.find(([k]) => k === own)?.[0] ?? growthMotifOf(it));
  if (isTripTemplate(look)) return tripIcon(TRIP_MOTIFS.find(([k]) => k === own)?.[0] ?? tripMotifOf(it));
  if (isIdeaTemplate(look)) return ideaIcon(IDEA_MOTIFS.find(([k]) => k === own)?.[0] ?? ideaMotifOf(it));
  return isMadeTemplate(look) ? madeIcon(MADE_MOTIFS.find(([k]) => k === own)?.[0] ?? madeMotifOf(it)) : "";
}

/** The drawing where a picture would go: one of ours, an emoji, or the owner's own cut-out, whole, on the thing's own colour. */
function Art({ art, motif, icon }: { art: string; motif: ScrapMotif; icon: string }) {
  if (art.startsWith("e:")) return <span className="tpc-rays"><span className="tpc-emo">{art.slice(2)}</span></span>;
  // eslint-disable-next-line @next/next/no-img-element
  if (art.startsWith("u:")) return <span className="tpc-rays"><img className="tpc-cut" src={art.slice(2)} alt="" loading="lazy" decoding="async" /></span>;
  return icon ? <span className="tpc-rays"><i className={`tpc-emo ti ti-${icon}`} aria-hidden /></span> : <Scene motif={motif} />;
}

/**
 * A card made from one of the section's templates (lib/cardTemplates.ts), dressed the way the owner likes it (lib/cardDress.ts). Its thing (a tiffin carrier, a
 * carrom board) comes from the section's own file of drawings; the picture, the words, the three buttons and the back are the same for all, and so are the
 * live editor's labels. It stands here finished with the first picture out; tplEngine.ts brings it to life. It shares the drawn cards' frame (`.pj`).
 */
export default function TplCard({ it, l, look, href, zoom, edit, turned, foot, bar, cls = "", style, mascot = DEFAULT_MASCOT, confetti = false }: {
  /** how Mini Shourobh looks, for Feed's and Growth's */ mascot?: MascotSettings; /** confetti for a vote */ confetti?: boolean;
  /** in a row without cells, what the size and look controls give the card itself */ cls?: string; style?: React.CSSProperties;
  it: Item; l: Look; look: TemplateLook; href: string; zoom?: React.ReactNode; edit?: boolean; turned?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const T = TEMPLATES[look], d = it.card.dress?.[look], { vars, mat, lay } = dressNew(T, d);
  const p: PartFn = partFn(edit, it.card.parts);
  const v = (k: MoreKey) => templateWord(look, it.card.more, k);
  const pics = picsOf(it, l), rows = it.card.rows ?? [], caps = capsOf(it.card.more), stuck = isIdeaTemplate(look) ? it.study.line.trim() : "", more = hasMore(it, l) || !!stuck;
  const date = l.hide("date") ? "" : it.date_label.trim(), place = l.hide("date") ? "" : it.location.trim();
  const sub = l.hide("subtitle") ? "" : it.subtitle.trim(), story = lay === "photo" ? "" : plain(it.body);
  const art = d?.art ?? "", own = art.startsWith("m:") ? (art.slice(2) as ScrapMotif) : "";
  const motif = scrapMotifOf(it, SCRAP_MOTIFS.some(([k]) => k === own) ? own : it.scrap.motif), icon = iconFor(look, art, it);
  const alone = !!icon && !pics.length && !art;
  // a project's way out is its link, and so is an influence's (the talk, the song), so theirs have the first one on the front, and Feed's, Growth's (a certificate to look up) and Adventures' (the map) too; the others are on the back with the story
  const feed = isFeedTemplate(look), grow = isGrowthTemplate(look), trip = isTripTemplate(look), link = isMadeTemplate(look) || isIdeaTemplate(look) || feed || grow || trip ? it.links[0] : undefined, under = !!sub || caps.some(Boolean);
  const word = Math.max(0, ...it.title.split(/\s+/).map((w) => w.length)), beside = `${under ? " has-p" : ""}${word > 11 ? " tx-w" : word > 8 ? " tx-n" : ""}`; // a long word in the title gets the whole width, never split

  /** letters of the longest thing on the list, so its lettering is one size whichever is showing; a long one goes on two lines */
  const longest = (list: string[]) => { const n = Math.max(1, ...list.map((t) => t.length)), word = Math.max(1, ...list.flatMap((t) => t.split(" ").map((x) => x.length))); return { n: n <= 15 ? n : Math.max(word, Math.ceil(n / 2) + 2), two: n > 15, word }; };
  const words: Stage["words"] = (className, none = "") => {
    const list = rows.map((r) => saidOn(look, r.t, r.s)), first = list[0] ? { t: list[0][0], s: list[0][1] } : { t: none, s: "" }, size = longest(rows.length ? rows.map((r) => r.t) : [none]);
    if (!first.t && !first.s && !rows.length) return null;
    return (
      <span className={`tpc-words ${className}${size.two ? " two" : ""}`} data-lf="row" data-rows={JSON.stringify(list)} {...p("tp-row", { "--rn": size.n, "--rw": size.word } as React.CSSProperties)}>
        <b data-lf="rt">{first.t}</b>{(first.s || rows.some((r) => r.s)) && <small data-lf="rs">{first.s}</small>}
      </span>
    );
  };
  const badge = (
    <span className={`tpc-badge${art.startsWith("u:") ? " cut" : ""}`} aria-hidden {...p("tp-badge")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {art.startsWith("e:") ? art.slice(2) : art.startsWith("u:") ? <img src={art.slice(2)} alt="" loading="lazy" decoding="async" /> : icon ? <i className={`ti ti-${icon}`} /> : <MotifIcon motif={motif} />}
    </span>
  );
  const from = T.label.from;
  const stage = STAGES[look]({
    alone,
    shot: <Shot it={it} pics={pics} title={it.title} none={<Art art={art} motif={motif} icon={icon} />} p={p} />, rows, n: pics.length, lay, p, tab: edit ? { tabIndex: -1 } : {}, date, words, badge,
    title: it.title, word: v, me: { bust: (key, shocked) => <HeroBust m={mascot} u={`t${it.id}${key}`} shocked={shocked} />, head: (key) => <HeroHead m={mascot} u={`t${it.id}${key}`} />, stand: (key) => <HeroStand m={mascot} u={`t${it.id}${key}`} /> },
    poll: it.type === "poll" ? { id: it.id, options: it.poll_options, confetti, still: !!edit } : null,
    label: v("label") || T.label.own || (from === "place" ? place.split(",")[0].trim() : from === "sub" ? (it.category === it.title ? "" : it.category) : date),
  });
  const long = it.title.length > 30 ? " pj-t3" : it.title.length > 19 ? " pj-t2" : "";

  return (
    <div className={`card pj lfc tpc${feed ? " tpf" : grow ? " tpg" : trip ? " tpt" : ""} tpc-${look} mat-${mat} ly-${lay}${pics.length ? "" : " no-pic"}${alone ? " tpc-alone" : ""}${turned && more ? " lf-over" : ""}${cls}`} style={{ ...style, ...(feed || grow ? toonVars(mascot) : {}), ...vars } as React.CSSProperties}
      data-pace={d?.pace ? d.pace / 100 : undefined} data-still={d?.still ? "" : undefined} data-quiet={d?.quiet ? "" : undefined}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">
          <div className="lf-front">
            <div className="lf-stage" {...p("pj-art")}>{stage}</div>
            <div className={`pj-tx${link ? ` tpc-tx2${beside}` : ""}`}>
              <h3 className={`pj-t${long}`} {...p("title")}>{it.title}</h3>
              {under && <p className="pj-p" data-lf="line" data-sub={sub} data-caps={caps.length ? JSON.stringify(caps) : undefined} {...p("subtitle")}>{caps[0] || sub}</p>}
              {link && (edit ? <span className="tpc-link" {...p("links")}><span>{link.label || "Open"}</span><i className="ti ti-arrow-up-right" aria-hidden /></span>
                : <a className="tpc-link" href={link.url} {...(link.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...p("links")}><span>{link.label || "Open"}</span><i className="ti ti-arrow-up-right" aria-hidden /></a>)}
              {story && <p className="tpc-story" {...p("tp-story")}>{story}</p>}
            </div>
            <Buttons press={v("press")} story={v("q2")} pics={pics} zoom={zoom} more={more} edit={edit} p={p} />
          </div>
          {more && <Back it={it} l={l} edit={edit} p={p} line={stuck} />}
        </div>
      </Box>
    </div>
  );
}
