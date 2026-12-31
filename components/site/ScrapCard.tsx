import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { scrapLookOf } from "@/lib/scrapItem";
import { isLifeLook } from "@/lib/lifeCard";
import { isTemplate } from "@/lib/cardTemplates";
import { dressOld } from "@/lib/cardDress";
import LifeCard from "./LifeCard";
import TplCard from "./TplCard";
import Markdown from "./Markdown";
import PollCard from "./PollCard";
import { Cover, MediaBadges } from "./Media";
import { ScrapFrame, scrapView } from "./ScrapFrame";
import { Box, CardLink, LinkButtons, Meta, partFn, type PartAttrs, type PartFn } from "./cardParts";

/**
 * One G7 entry: a page torn from a scrapbook, the one its subsection names (or the owner chose): a diary page, a scrap of map, a habit tracker or a pile
 * of photos (ScrapFrame.tsx), decorated by what it's about (its motif, `sbm-<motif>`). The homepage row draws it and so does the dashboard's live editor, which is why it's a file of its own. With `edit`, each
 * part carries its name (`data-part`) for the editor's labels, nothing on it leads anywhere and a poll stands still.
 */
export default function ScrapCard({ it, l, index, count, fallback, href, vt, zoom, confetti = false, edit, turned, foot, bar }: {
  it: Item; l: Look; index: number; count: number; fallback: string; href: string;
  vt?: React.CSSProperties; zoom?: React.ReactNode; confetti?: boolean; edit?: boolean; /** a drawn card shows its back (the live editor) */ turned?: boolean;
  /** the reaction bar, given the size and place of the bar and of the comment box */ foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode;
  /** the sticker buttons (StickerBar.tsx), which bring their own Open button; given the card's part function, so each button and the strip can be sized */ bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts);
  const look = scrapLookOf(it.category, it.scrap.look), cell = `tkt-cell sb-cell${index === 0 ? " first" : ""}${index === count - 1 ? " last" : ""}${l.className}`;
  // a card that goes through its pictures one press at a time (lib/lifeCard.ts); a poll needs its options, which a drawing has no room for
  if (isLifeLook(look) && it.type !== "poll") return <div className={cell} style={l.style}><LifeCard it={it} l={l} look={look} href={href} zoom={zoom} edit={edit} turned={turned} foot={foot} bar={bar} /></div>;
  // one of the section's templates (lib/cardTemplates.ts)
  if (isTemplate(look) && it.type !== "poll") return <div className={cell} style={l.style}><TplCard it={it} l={l} look={look} href={href} zoom={zoom} edit={edit} turned={turned} foot={foot} bar={bar} /></div>;
  const dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  const v = scrapView(it, { fallback, hideDate: l.hide("date") });
  const media = l.hide("pic") ? [] : it.media.filter((m) => m.type !== "audio").slice(0, v.look === "snaps" ? 3 : 1);
  const pics = media.map((m, n) => <div key={n} className="ph has-pic"><Cover m={m} alt={n === 0 ? it.title : ""} style={n === 0 ? vt : undefined} />{n === 0 && <MediaBadges media={it.media} />}</div>);
  const poll = edit
    ? <div className="poll" {...p("poll")}>{it.poll_options.map((o, i) => <button key={i} type="button" className="poll-opt" tabIndex={-1}><span className="lbl"><span>{o}</span></span></button>)}<div className="poll-foot">Tap an option to vote and see results</div></div>
    : <PollCard id={it.id} options={it.poll_options} confetti={confetti} />;
  return (
    <div className={cell} style={l.style}>
      <div className={`trip tkt sb on-${v.look} sbm-${v.motif}${dr.cls}`} style={dr.vars ? { ...l.style, ...dr.vars } as React.CSSProperties : l.style}>
        <ScrapFrame view={v} link={edit ? undefined : <a className="tkt-link" href={href} tabIndex={-1} aria-hidden />} pics={pics} zoom={pics.length ? zoom : null} fixedPic={"--pic" in (l.style ?? {})} p={p}>
          <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
            full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
            {!edit && <CardLink to={href} label={it.title} />}
            <div className="tb">
              <h3 {...p("title")}>{it.title}</h3>
              {it.subtitle && !l.hide("subtitle") && <p className="sub" {...p("subtitle")}>{it.subtitle}</p>}
              {it.type === "poll" && poll}
              {it.body.trim() && <Markdown className="md ex" {...p("body")}>{it.body}</Markdown>}
              <Meta it={{ ...it, date_label: v.dateInArt ? "" : it.date_label, location: v.placeInArt ? "" : it.location }} showCat={false} hideDate={l.hide("date")} showStatus p={p} />
              <LinkButtons it={it} p={p} />
              {it.tags.length > 0 && !l.hide("tags") && <div className="tags" {...p("tags")}>{it.tags.map((t) => <span key={t}>{t}</span>)}</div>}
            </div>
          </Box>
        </ScrapFrame>
      </div>
    </div>
  );
}
