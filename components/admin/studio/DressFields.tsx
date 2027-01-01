"use client";
import { useEffect, useState } from "react";
import { DRESS_COLOURS, DRESS_FONTS, DRESS_LAYOUTS, DRESS_MATS, DRESS_SETS, PACE, dressNew, isDressed, type Colours, type Dress, type DressColour } from "@/lib/cardDress";
import { contrast, isHex, mixed, readable } from "@/lib/colour";
import { SCRAP_MOTIFS, scrapMotifOf, type ScrapMotif } from "@/lib/scrapItem";
import { ROWS_MAX, TEMPLATES, isTemplate, type Row } from "@/lib/cardTemplates";
import { mineFrom, tidyDress } from "@/lib/cardSwitch";
import { isFeedLook } from "@/lib/feedCard";
import { FEED_MOTIFS, feedIcon, feedMotifOf, type FeedMotif } from "@/lib/feedMotif";
import { isGrowthLook } from "@/lib/growthCard";
import { GROWTH_MOTIFS, growthIcon, growthMotifOf, type GrowthMotif } from "@/lib/growthMotif";
import { isIdeaLook } from "@/lib/ideaCard";
import { IDEA_MOTIFS, ideaIcon, ideaMotifOf, type IdeaMotif } from "@/lib/ideaMotif";
import { isLifeLook } from "@/lib/lifeCard";
import { isMeLook } from "@/lib/meCard";
import { MADE_MOTIFS, madeIcon, madeMotifOf, type MadeMotif } from "@/lib/madeMotif";
import { ME_MOTIFS, meIcon, meMotifOf, type MeMotif } from "@/lib/meMotif";
import { isProjectLook } from "@/lib/projectCard";
import { isTravelLook } from "@/lib/travelCard";
import { TRIP_MOTIFS, tripIcon, tripMotifOf, type TripMotif } from "@/lib/tripMotif";
import { MotifIcon } from "@/components/site/scrapArt";
import { UploadField } from "@/components/admin/Widgets";
import { Seg, Slider, Sw } from "./Fields";
import type { Ed } from "./Editors";

/**
 * "Colours & style" in the live editor (lib/cardDress.ts): the main choices first, the rest under More options. A template takes all of them; a Heritage design
 * (the ones from before the templates) takes its main colours, its lettering, and movement off. Everything is a change like any other: Undo, and Save.
 */

/** the card's own colours as it stands in the preview, for a design whose colours are in its stylesheet */
function useShown(key: string) {
  const [c, setC] = useState<Partial<Record<DressColour, string>>>({});
  useEffect(() => {
    const card = document.querySelector<HTMLElement>(".stu-cardbox .stu-one :is(.card, .trip.tkt)");
    if (!card) return;
    const probe = card.appendChild(document.createElement("i")), out: Partial<Record<DressColour, string>> = {};
    for (const [k, v] of [["bg", "--card"], ["text", "--fg"], ["btn", "--mint"]] as const) {
      probe.style.color = "";
      probe.style.color = `var(${v})`;
      const m = getComputedStyle(probe).color.match(/[\d.]+/g);
      if (m && m.length >= 3) out[k] = `#${m.slice(0, 3).map((n) => Math.round(Number(n)).toString(16).padStart(2, "0")).join("")}`;
    }
    probe.remove();
    setC(out);
  }, [key]);
  return c;
}

const EMOJIS = ["🍛", "🍵", "🏏", "⚽", "🌙", "🔥", "🌧️", "🎸", "📚", "🏍️", "🐟", "🏆"];
/** the first emoji (or letter) of what's typed or pasted */
const oneOf = (t: string) => { try { return [...new Intl.Segmenter().segment(t.trim())][0]?.segment ?? ""; } catch { return [...t.trim()][0] ?? ""; } };

let openMore = false; // More options stays open from card to card, until the page is left

function useDress(ed: Ed) {
  const it = ed.item!, look = ed.card, d: Dress = it.card.dress?.[look] ?? {};
  const set = (patch: Partial<Dress>, tag?: string) => {
    const next = tidyDress({ ...d, ...patch }), dress = { ...it.card.dress };
    if (next) dress[look] = next; else delete dress[look];
    ed.setItem({ card: { ...it.card, dress: Object.keys(dress).length ? dress : undefined } }, tag ? `dress-${look}-${tag}` : undefined);
  };
  return { it, look, d, set, tpl: isTemplate(look) ? TEMPLATES[look] : null };
}

/** The drawing on the thing itself, and in the picture's place without one: ours, an emoji, or the owner's own cut-out. */
export function ArtField({ ed }: { ed: Ed }) {
  const { it, d, set } = useDress(ed), art = d.art ?? "", own = art.startsWith("m:") ? art.slice(2) : "";
  // each section has its own small drawings
  const me = ed.kind === "notes", made = ed.kind === "windows", idea = ed.kind === "study", feed = ed.kind === "comic", growth = ed.kind === "awards", trip = ed.kind === "tickets", drawn = me || made || idea || feed || growth || trip, auto = me ? meMotifOf(it) : made ? madeMotifOf(it) : idea ? ideaMotifOf(it) : feed ? feedMotifOf(it) : growth ? growthMotifOf(it) : trip ? tripMotifOf(it) : scrapMotifOf(it, it.scrap.motif);
  const icon = (k: string) => (drawn ? <i className={`ti ti-${me ? meIcon(k as MeMotif) : made ? madeIcon(k as MadeMotif) : idea ? ideaIcon(k as IdeaMotif) : feed ? feedIcon(k as FeedMotif) : trip ? tripIcon(k as TripMotif) : growthIcon(k as GrowthMotif)}`} /> : <MotifIcon motif={k as ScrapMotif} />);
  return (
    <div className="fl stu-f">
      <span className="lab">Drawing</span>
      <div className="dre-arts">
        <button type="button" className={art ? "" : "on"} aria-pressed={!art} title="Worked out from the card's tags and words" onClick={() => set({ art: undefined })}>{icon(auto)}<small>Auto</small></button>
        {(me ? ME_MOTIFS : made ? MADE_MOTIFS : idea ? IDEA_MOTIFS : feed ? FEED_MOTIFS : growth ? GROWTH_MOTIFS : trip ? TRIP_MOTIFS : SCRAP_MOTIFS).map(([k, label]) => <button key={k} type="button" className={own === k ? "on" : ""} aria-pressed={own === k} title={label} aria-label={label} onClick={() => set({ art: `m:${k}` })}>{icon(k)}</button>)}
      </div>
      <div className="dre-arts emo">
        {EMOJIS.map((e) => <button key={e} type="button" className={art === `e:${e}` ? "on" : ""} aria-pressed={art === `e:${e}`} aria-label={`Emoji ${e}`} onClick={() => set({ art: `e:${e}` })}>{e}</button>)}
        <input className="inp" value={art.startsWith("e:") ? art.slice(2) : ""} placeholder="Any emoji" aria-label="Any emoji" onChange={(e) => { const x = oneOf(e.target.value.replace(art.slice(2), "") || e.target.value); set({ art: x ? `e:${x}` : undefined }, "emoji"); }} />
      </div>
      <UploadField key={`${it.id}:${ed.card}:${ed.rev}:${art.startsWith("u:") ? "u" : ""}`} name="art" shape="sq" initial={art.startsWith("u:") ? art.slice(2) : ""} useBlob={ed.data.useBlob} fallback={<i className="ti ti-photo" style={{ fontSize: 20 }} />} onChange={(u) => set({ art: u ? `u:${u}` : undefined })} />
      <span className="hint">It sits on the thing itself, and takes the picture&apos;s place on a card without photos.{drawn && " On Auto, a card without photos shows the thing by itself, bigger."} Your own picture looks best with its background cut out (a PNG).</span>
    </div>
  );
}

export function DressFields({ ed }: { ed: Ed }) {
  const { it, look, d, set, tpl } = useDress(ed);
  const shown = useShown(`${it.id}:${look}:${ed.rev}:${JSON.stringify(d.c ?? {})}`);
  const [more, setMore] = useState(openMore);
  const [name, setName] = useState<string | null>(null);
  const now: Partial<Colours> = tpl ? dressNew(tpl, d).c : { ...shown, ...d.c };
  const colours = DRESS_COLOURS.filter(([k]) => tpl || k === "bg" || k === "text" || k === "btn");
  const dress = (c: Colours) => (tpl ? { ...c } : { bg: c.bg, text: c.text, btn: c.btn });
  const setC = (k: DressColour, v: string | undefined) => { const c = { ...d.c }; if (v && isHex(v)) c[k] = v; else delete c[k]; set({ c: Object.keys(c).length ? c : undefined }, `c-${k}`); };
  const faint = now.bg && now.text && contrast(now.bg, now.text) < 4.5;
  const own = tpl ? tpl.name : ed.kind === "notes" || ed.kind === "study" || ed.kind === "awards" ? "card" : ed.kind === "windows" ? "project" : ed.kind === "tickets" ? (isTravelLook(look) ? "card" : "frame") : ed.kind === "comic" ? (isFeedLook(look) ? "card" : "panel") : isLifeLook(look) ? "design" : "page";
  const plays = !!tpl || isLifeLook(look) || isMeLook(look) || isProjectLook(look) || isIdeaLook(look) || isFeedLook(look) || isGrowthLook(look) || isTravelLook(look); // it has a show to play
  const live = ed.kind === "notes" ? ed.draft.notefx : ed.kind === "windows" ? ed.draft.windowfx : ed.kind === "study" ? ed.draft.studyfx : ed.kind === "comic" ? ed.draft.comicfx : ed.kind === "awards" ? ed.draft.awardfx : ed.kind === "tickets" ? ed.draft.tripfx : ed.draft.scrapfx;
  return <>
    <div className="fl stu-f">
      <span className="lab">Colours</span>
      <div className="dre-sets">
        <button type="button" className={d.c ? "" : "on"} aria-pressed={!d.c} onClick={() => set({ c: undefined })}>
          {tpl ? <Swatch c={tpl.c} /> : <span className="dre-sw own"><i className="ti ti-crown" /></span>}<small>Its own</small>
        </button>
        {DRESS_SETS.map(([k, label, c]) => { const on = !!d.c && colours.every(([x]) => d.c?.[x] === c[x]); return <button key={k} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => set({ c: dress(c) })}><Swatch c={c} /><small>{label}</small></button>; })}
      </div>
    </div>
    <div className="fl stu-f">
      <span className="lab">Or pick your own</span>
      <div className="dre-own">
        {colours.map(([k, label]) => (
          <div key={k} className={d.c?.[k] ? "set" : ""}>
            <label><input type="color" value={now[k] ?? "#888888"} onChange={(e) => setC(k, e.target.value)} /><span>{label}</span></label>
            {d.c?.[k] && <button type="button" title={`${label}: back to its own colour`} aria-label={`${label}: back to its own colour`} onClick={() => setC(k, undefined)}><i className="ti ti-restore" /></button>}
          </div>
        ))}
      </div>
      {faint && (
        <div className="dre-warn" role="status"><i className="ti ti-alert-triangle" /><span>This writing is hard to read on this background.</span>
          <button type="button" className="b-out b-sm" onClick={() => setC("text", readable(now.text!, now.bg!, 5))}><i style={{ background: readable(now.text!, now.bg!, 5) }} />Use the nearest that reads well</button></div>
      )}
      <span className="hint">What&apos;s written on {tpl ? "the thing itself and on " : ""}the buttons turns light or dark by itself, so it always reads.</span>
    </div>
    <div className="fl stu-f">
      <span className="lab">Lettering</span>
      <div className="dre-fonts">
        {!tpl && <button type="button" className={d.font ? "" : "on"} aria-pressed={!d.font} onClick={() => set({ font: undefined })}><b>Aa</b><small>Its own</small></button>}
        {DRESS_FONTS.map(([k, label, ff, weight]) => { const on = d.font ? d.font === k : tpl?.font === k; return <button key={k} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => set({ font: tpl?.font === k ? undefined : k })}><b style={{ fontFamily: ff, fontWeight: weight }}>Aa</b><small>{label}</small></button>; })}
      </div>
    </div>
    <details className="dre-more" open={more} onToggle={(e) => { openMore = e.currentTarget.open; setMore(openMore); }}>
      <summary><i className="ti ti-adjustments" />More options<i className="ti ti-chevron-down" /></summary>
      <div className="stu-fields">
        {tpl && <>
          <div className="fl stu-f"><span className="lab">Layout</span>
            <Seg label="Layout" value={d.lay ?? tpl.lay} options={DRESS_LAYOUTS.map(([k, label]) => [k, label] as const)} onChange={(v) => set({ lay: v === tpl.lay ? undefined : v })} />
            <span className="hint">{DRESS_LAYOUTS.find(([k]) => k === (d.lay ?? tpl.lay))?.[2]}</span></div>
          <div className="fl stu-f"><span className="lab">Made of</span>
            <div className="dre-mats">{DRESS_MATS.map(([k, label]) => { const on = (d.mat ?? tpl.mat) === k; return <button key={k} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => set({ mat: k === tpl.mat ? undefined : k })}><span className={`tpc mat-${k}`} style={dressNew(tpl, { ...d, mat: k }).vars as React.CSSProperties}><i className="tpc-o" /></span><small>{label}</small></button>; })}</div></div>
          <ArtField ed={ed} />
        </>}
        <div className="fl stu-f"><span className="lab">Movement</span>
          <Sw label="This card moves" hint="Off, it stands still. Its buttons still work: the next picture is simply there." on={!d.still} onChange={(on) => set({ still: on ? undefined : 1 })} />
          {tpl && !d.still && <>
            <Sw label="It plays by itself" hint="Off, it only moves when someone presses something on it." on={!d.quiet} onChange={(on) => set({ quiet: on ? undefined : 1 })} />
            <Slider label="Speed" value={d.pace} range={PACE} unit="%" fallback={100} onChange={(n) => set({ pace: n === 100 ? undefined : n }, "pace")} onClear={() => set({ pace: undefined })} />
          </>}
          {plays && !d.still && <button type="button" className="b-out b-sm" onClick={ed.playCard}><i className="ti ti-player-play" />Play it here</button>}
          {!live && <span className="hint">Movement is switched off for this whole section (Section settings, Movement).</span>}
        </div>
      </div>
    </details>
    <div className="dre-foot">
      <button type="button" className="b-out b-sm" onClick={ed.openShelf}><i className="ti ti-layout-grid" />Change design</button>
      {name === null
        ? <button type="button" className="b-out b-sm" onClick={() => setName(it.title.slice(0, 40) || own)}><i className="ti ti-bookmark" />Save as my template</button>
        : <form className="dre-name" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (n) ed.keepMine(mineFrom(it, look, n)); setName(null); }}>
          <input className="inp" autoFocus value={name} maxLength={40} aria-label="Name of your template" placeholder="Its name" onChange={(e) => setName(e.target.value)} /><button type="submit" className="b-out b-sm" disabled={!name.trim()}>Keep it</button><button type="button" className="adm-iconbtn" aria-label="Don't keep it" onClick={() => setName(null)}><i className="ti ti-x" /></button></form>}
      {(isDressed(d) || (it.card.parts && Object.keys(it.card.parts).length > 0)) && <button type="button" className="b-out b-sm" onClick={() => {
        const dressed = { ...it.card.dress }; delete dressed[look];
        ed.setItem({ card: { ...it.card, parts: undefined, dress: Object.keys(dressed).length ? dressed : undefined } });
      }}><i className="ti ti-restore" />Reset to the original</button>}
    </div>
    <span className="hint">A template keeps how the card looks, never its title, photos, story or list. Reset puts back this design&apos;s own colours, lettering, sizes and places; your words and photos stay. {!tpl && "This is a Heritage design, so it keeps its own drawing and layout."}</span>
  </>;
}

const Swatch = ({ c }: { c: Colours }) => <span className="dre-sw" style={{ background: c.bg, color: c.text, borderColor: mixed(c.bg, c.text, 0.25) }}><i style={{ background: c.obj }} /><i style={{ background: c.trim }} /><b>Aa</b></span>;

/** A template's list: a dish, a friend or a date in each row, in the order they come up. The first goes with the first picture. */
export function RowsField({ ed }: { ed: Ed }) {
  const it = ed.item!, tpl = isTemplate(ed.card) ? TEMPLATES[ed.card] : null, rows = it.card.rows ?? [];
  if (!tpl) return <p className="hint" style={{ margin: 0 }}>This design has no list of its own. A template like {ed.kind === "notes" ? "Mixing desk or Team shirt" : ed.kind === "windows" ? "Blueprint or Assembly line" : ed.kind === "study" ? "Bookshelf or Case board" : ed.kind === "comic" ? "Comic strip or Station board" : ed.kind === "awards" ? "Medal rack or Report card" : ed.kind === "tickets" ? "Suitcase or Road milestones" : "Tiffin carrier or Carrom board"} does: press Change design.{rows.length > 0 && " The list you wrote is kept for when this card goes back to one."}</p>;
  const put = (list: Row[], tag?: string) => ed.setItem({ card: { ...it.card, rows: list.length ? list : undefined } }, tag);
  const edit = (i: number, patch: Partial<Row>) => put(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)), `row-${i}-${Object.keys(patch)[0]}`);
  const move = (i: number, by: number) => { const l = [...rows]; [l[i], l[i + by]] = [l[i + by], l[i]]; put(l); };
  const pics = it.media.filter((m) => m.type !== "audio").map((m) => (m.type === "image" ? m.url : m.thumb ?? "")).filter(Boolean), eg = tpl.rows.eg;
  return (
    <div className="fl stu-f">
      <span className="lab">{tpl.rows.many} ({rows.length})</span>
      {rows.map((r, i) => (
        <div key={i} className="dre-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="dre-pic" title={pics[i] ? "The picture it goes with" : "No picture of its own"}>{pics[i] ? <img src={pics[i]} alt="" loading="lazy" /> : i + 1}</span>
          <span className="dre-two">
            <input className="inp" value={r.t} maxLength={40} aria-label={`${tpl.rows.t} ${i + 1}`} placeholder={eg[i % eg.length].t} autoFocus={i === rows.length - 1 && !r.t && !r.s} onChange={(e) => edit(i, { t: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && i === rows.length - 1 && r.t.trim() && rows.length < ROWS_MAX) { e.preventDefault(); put([...rows, { t: "", s: "" }]); } }} />
            <input className="inp" value={r.s} maxLength={70} aria-label={`${tpl.rows.s} ${i + 1}`} placeholder={eg[i % eg.length].s} onChange={(e) => edit(i, { s: e.target.value })} />
          </span>
          <span className="dre-btns">
            <button type="button" disabled={!i} aria-label="Move up" onClick={() => move(i, -1)}><i className="ti ti-arrow-up" /></button>
            <button type="button" disabled={i === rows.length - 1} aria-label="Move down" onClick={() => move(i, 1)}><i className="ti ti-arrow-down" /></button>
            <button type="button" aria-label={`Remove this ${tpl.rows.one}`} onClick={() => put(rows.filter((_, n) => n !== i))}><i className="ti ti-trash" /></button>
          </span>
        </div>
      ))}
      <button type="button" className="b-out b-sm dre-add" disabled={rows.length >= ROWS_MAX} onClick={() => put([...rows, { t: "", s: "" }])}><i className="ti ti-plus" />Add a {tpl.rows.one}</button>
      <span className="hint">Up to {ROWS_MAX}. The first goes with the first picture, the second with the second; when there are more of one than the other, the shorter starts over. {rows.length === 0 && "The card looks finished without any too."}</span>
    </div>
  );
}
