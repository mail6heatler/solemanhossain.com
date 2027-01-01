import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { srcSetFor } from "@/lib/sized";
import Markdown from "./Markdown";
import { LinkButtons, Meta, type PartFn } from "./cardParts";

/**
 * What every card that goes through its pictures is built from, Life's (LifeCard.tsx) and the templates' (TplCard.tsx): the picture in its frame, the three
 * buttons under it, and the back with the story. cardAlbum.ts moves them, by their `data-lf`.
 */

/** how a picture on these cards is asked for: about as wide as the card (cardAlbum.ts asks for the later ones the same way) */
export const LIFE_SIZES = "(max-width: 760px) 78vw, 330px";

/** the pictures a card goes through, each with its place in the full-screen viewer; a video without a picture of its own is only there */
export const picsOf = (it: Item, l: Look) => (l.hide("pic") ? [] : it.media.filter((m) => m.type !== "audio")).map((m, i): [string, number] => [m.type === "image" ? m.url : m.thumb ?? "", i]).filter(([u]) => u);

/** which of those pictures are stills of a video, by their place among them: the video is only fetched once someone presses play (cardAlbum.ts) */
const clipsOf = (it: Item | undefined, pics: [string, number][]) => {
  const all = it?.media.filter((m) => m.type !== "audio") ?? [];
  return Object.fromEntries(pics.flatMap(([, at], i) => (all[at]?.type === "video" ? [[i, all[at].url]] : [])));
};

/** the picture: its frame has the picture's own shape (`--ar`, 4:3 until it has loaded), so it's always whole and the frame hugs it; `none` stands there without one */
export const Shot = ({ pics, title, none, p, it }: { pics: [string, number][]; title: string; none: React.ReactNode; p: PartFn; /** the entry, so its videos can be played right here */ it?: Item }) => {
  const clips = clipsOf(it, pics), moving = Object.keys(clips).length > 0;
  return (
  <div className={`lf-shot${moving ? " has-clip" : ""}`}>
    <span className="lf-pic" data-lf="frame" data-pics={JSON.stringify(pics)} data-clips={moving ? JSON.stringify(clips) : undefined} {...p(pics.length ? "pic" : "scene")}>
      {pics.length
        // eslint-disable-next-line @next/next/no-img-element
        ? <img data-lf="pic" src={pics[0][0]} srcSet={srcSetFor(pics[0][0])} sizes={LIFE_SIZES} alt={title} loading="lazy" decoding="async" />
        : none}
      {moving && <button type="button" className="lf-play" data-lf="play" aria-label={`Play the video: ${title}`} hidden={!clips[0]}><i className="ti ti-player-play-filled" aria-hidden /></button>}
    </span>
  </div>
  );
};

/** has the entry anything for its back? */
export const hasMore = (it: Item, l: Look) => !!(it.body.trim() || (!l.hide("date") && (it.date_label.trim() || it.location.trim())) || it.mood || it.status || it.category || it.links.length || (it.tags.length && !l.hide("tags")));

/** the main button, the way into the full-screen viewer with its count, and the button that turns the card over */
export const Buttons = ({ press, stop, story, pics, zoom, more, edit, p }: { press: string; /** what it says while a video plays (a bus ride) */ stop?: string; story: string; pics: [string, number][]; zoom?: React.ReactNode; more: boolean; edit?: boolean; p: PartFn }) => {
  const tab = edit ? { tabIndex: -1 } : {};
  return (
    <div className="lf-row">
      <button type="button" className="lf-go pj-hot" data-lf="go" data-stop={stop} {...tab} {...p("pj-ask")}>{press}</button>
      {pics.length > 0 && (zoom || edit) && <span className="lf-zoom" data-lf="zoom" data-at={pics[0][1]}>{zoom ?? <i className="ti ti-arrows-maximize" aria-hidden />}<b data-lf="no" aria-hidden>1/{pics.length}</b></span>}
      {more && <button type="button" className="lf-turn pj-hot" data-lf="turn" aria-label={`${story}: turn the card over`} {...tab} {...p("pj-switch")}><i className="ti ti-rotate" aria-hidden /><span>{story}</span></button>}
    </div>
  );
};

/** the back: the whole story and everything else the entry holds; `line` is the line that stuck, on an influence */
export const Back = ({ it, l, edit, p, line, list }: { it: Item; l: Look; edit?: boolean; p: PartFn; line?: string; /** a trip's tick lines */ list?: React.ReactNode }) => (
  <div className="lf-back">
    <div className="lf-top"><h4>{it.title}</h4><button type="button" className="lf-turn pj-hot" data-lf="back" aria-label="Turn the card back to the pictures" {...(edit ? { tabIndex: -1 } : {})}><i className="ti ti-arrow-back-up" aria-hidden /><span>Back</span></button></div>
    {line && <p className="id-stuck" {...p("line")}>{line}</p>}
    {it.body.trim() && <Markdown className="md lf-md" {...p("body")}>{it.body}</Markdown>}
    {list}
    <Meta it={it} showStatus hideDate={l.hide("date")} p={p} />
    <LinkButtons it={it} p={p} />
    {it.tags.length > 0 && !l.hide("tags") && <div className="tags" {...p("tags")}>{it.tags.map((t) => <span key={t}>{t}</span>)}</div>}
  </div>
);
