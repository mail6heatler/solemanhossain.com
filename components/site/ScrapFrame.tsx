import { EMPTY_SCRAP, SCRAP_DAYS, restOf, scrapLookOf, scrapMotifOf, streakOf, type ScrapInfo, type ScrapMotif } from "@/lib/scrapItem";
import { hasBack, pageLookOf } from "@/lib/drawnCard";
import { noPart, type PartFn } from "./cardParts";
import { BinderClip, MapArt, Patch, Scene, Tape } from "./scrapArt";

/**
 * A Scrapbook pages entry: a page torn from a field notebook, chosen by the dashboard's own words. A photo diary is a diary page with a photo taped in
 * and the date stamped in the corner, where they've lived a scrap of map with a pin and the place on a label strip, a ritual a habit tracker with its
 * days ticked, and random snapshots a pile of photos in a binder clip. What the page is about (its motif: the gym, the office, a tea stall…) decorates it:
 * the drawing that stands where its photo would go, the map's kind, the tracker's kind, the patch sewn on, the label strip's colour (scrapArt.tsx).
 * This draws the part above the writing; the writing is `children` (Box), so everything a card must do stays the same. The site and the dashboard's
 * Size & look preview both draw with it.
 */
type ScrapEntry = { category: string; date_label: string; location: string; title?: string; subtitle?: string; tags?: string[]; scrap?: ScrapInfo };

export type ScrapView = ReturnType<typeof scrapView>;

/** How a ritual's days are drawn: plates loaded on a barbell for the gym, a time card for work, stamped boxes for anything else. */
const TRACKERS: Partial<Record<ScrapMotif, { kind: string; off: string }>> = { gym: { kind: "plates", off: "Rest day" }, work: { kind: "card", off: "Day off" } };

export function scrapView(it: ScrapEntry, c: { fallback: string; hideDate?: boolean }) {
  const s = it.scrap ?? EMPTY_SCRAP;
  const chosen = scrapLookOf(it.category, s.look), look = (hasBack(chosen) ? pageLookOf(chosen) : chosen) as "diary" | "lived" | "ritual" | "snaps"; // a drawn card is LifeCard's or TplCard's; wherever this frame stands in for it, it's the page it was before
  const motif = scrapMotifOf(it, s.motif);
  const date = c.hideDate ? "" : it.date_label.trim();
  const place = c.hideDate ? "" : it.location.trim();
  return {
    look,
    motif,
    label: it.category || c.fallback,
    date,
    place: look === "lived" ? place : "",
    days: s.days,
    streak: streakOf(s.days),
    rest: restOf(s.days),
    tracker: TRACKERS[motif] ?? { kind: "boxes", off: "Off" },
    /** a city's map is a blueprint street plan, anywhere else a survey map */
    city: motif === "city" || motif === "night",
    /** what the page already says, so the writing below needn't */
    dateInArt: !!date && look !== "snaps",
    placeInArt: look === "lived" && !!place,
  };
}

const Tick = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 11l4 4 8-10" /></svg>;

/** The black marker that travels along the bottom of the row. */
export const Marker = () => (
  <svg viewBox="0 0 120 28" aria-hidden="true">
    <path d="M14 9 3 12.500v3L14 19z" fill="#1d1f22" stroke="var(--fg)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M14 7h9v14h-9z" fill="#9aa1a8" stroke="var(--fg)" strokeWidth="2" />
    <rect x="23" y="4" width="78" height="20" rx="3" fill="#26282c" stroke="var(--fg)" strokeWidth="2" />
    <path d="M40 4v20M78 4v20" stroke="#3a3d42" strokeWidth="1.5" />
    <rect x="44" y="9" width="30" height="10" rx="1" fill="#e8e8e6" />
    <path d="M48 12.500h22M48 15.500h14" stroke="#26282c" strokeWidth="1.5" />
    <path d="M101 6h9a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-9z" fill="#b3261e" stroke="var(--fg)" strokeWidth="2" />
  </svg>
);

export function ScrapFrame({ view: v, link, pics, zoom, fixedPic = false, children, p = noPart }:
  { view: ScrapView; link?: React.ReactNode; pics: React.ReactNode[]; zoom?: React.ReactNode; fixedPic?: boolean; children: React.ReactNode;
    /** names each part for the dashboard's labels, and gives it the size the owner dragged it to */ p?: PartFn }) {
  const pic = pics[0];
  const ticked = SCRAP_DAYS.filter((_, i) => v.days.includes(i));
  const patch = <Patch motif={v.motif} attrs={p("badge")} />;
  return (
    <>
      <i className="sb-holes" aria-hidden="true" />
      <div className={`sb-art sb-${v.look}${pic ? " has-pic" : ""}${fixedPic ? " fixed" : ""}`} {...p("art")}>
        {link}
        <span className="sb-lbl" {...p("sub")}>{v.label}</span>

        {v.look === "diary" && (
          <>
            {v.date && <span className="sb-date" {...p("date")}>{v.date}</span>}
            <div className={`sb-photo-wrap${pic ? "" : " drawn"}`} {...p(pic ? "pic" : "scene")}>
              <div className="sb-photo">{pic ?? <Scene motif={v.motif} />}</div>
              <Tape />
              {patch}
            </div>
          </>
        )}

        {v.look === "lived" && (
          <>
            {patch}
            <div className={`sb-map${v.city ? " city" : " topo"}`} {...p("map")}>
              <MapArt city={v.city} />
              {pic && <div className="sb-snap">{pic}</div>}
              <i className="sb-pin" />
              {v.place && <span className="sb-lbl sb-place" {...p("place")}>{v.place}</span>}
              <Tape />
            </div>
            {v.date && <div className="sb-line"><span className="sb-when" {...p("date")}>{v.date}</span></div>}
          </>
        )}

        {v.look === "ritual" && (
          <>
            {!pic && patch}
            {/* with a photo the page is a photo page like the others: taped in big, the days as a strip under it (the owner, 2026-12-26) */}
            {pic && (
              <div className="sb-photo-wrap" {...p("pic")}>
                <div className="sb-photo">{pic}</div>
                <Tape />
                {patch}
              </div>
            )}
            {/* with a photo the date is a corner stamp as on the other pages */}
            {v.date && (pic
              ? <span className="sb-date" {...p("date")}>{v.date}</span>
              : <span className="sb-when" {...p("date")}>{v.date}</span>)}
            <div {...p("days")} className={`sb-hab k-${v.tracker.kind}`} role="img" aria-label={ticked.length ? `Done on ${ticked.join(", ")}` : "No days ticked yet"}>
              {SCRAP_DAYS.map((d, i) => <span key={d} className={`sb-d${v.days.includes(i) ? " on" : ""}`} style={{ "--i": i } as React.CSSProperties}>{d.slice(0, 2)}<Tick /></span>)}
            </div>
            {/* the strip already says the week, so a page with a photo keeps its room for the writing */}
            {!pic && ticked.length > 0 && (
              <div className="sb-line">
                <span className="sb-streak" {...p("streak")}>{v.streak >= 2 ? `${v.streak} days in a row` : `${ticked.length} of 7 days`}</span>
                {v.rest && <span className="sb-rest">{v.tracker.off} · {v.rest}</span>}
              </div>
            )}
          </>
        )}

        {v.look === "snaps" && (
          <>
            {patch}
            {pics.length > 0 && (
              <div className={`sb-pile n${Math.min(pics.length, 3)}`} {...p("pic")}>
                {pics.slice(0, 3).map((p, i) => <div key={i} className={`sb-pp p${i}`}>{p}</div>)}
                <BinderClip />
              </div>
            )}
          </>
        )}
        {zoom}
      </div>
      {children}
    </>
  );
}

/** The end of a short row. It isn't an entry, so the row doesn't count it. */
export const ScrapMore = () => (
  <div className="sb-more" data-rider aria-hidden="true">
    <div className="sb-more-in"><span>More pages on the way</span></div>
  </div>
);
