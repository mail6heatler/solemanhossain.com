import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { DEFAULT_MASCOT, type MascotSettings } from "@/lib/mascot";
import { srcSetFor } from "@/lib/sized";
import { dressOld } from "@/lib/cardDress";
import { isCurrent, jobFromTitle, jobSpan } from "@/lib/awardItem";
import { linesOf, type MoreKey } from "@/lib/projectCard";
import { capsOf } from "@/lib/lifeCard";
import { citeOf, growthOf, kmOf, sharesOf, solvedOf, type GrowthLook } from "@/lib/growthCard";
import AwardToon, { toonVars } from "./AwardToon";
import { Back, Buttons, LIFE_SIZES, hasMore, picsOf } from "./CardSides";
import { Box, CardLink, partFn, type PartAttrs, type PartFn } from "./cardParts";
import { BRAIN_INKS, Brain, Chip, Crest, PageInk, RunnerArt, Seal, Sky, Stamp, StepArt, Waves } from "./growthArt";
import { roundOf } from "./growMoves";

const letters = (s: string) => Array.from(s).length;
const longest = (s: string) => Math.max(1, ...s.split(/\s+/).map(letters));

/**
 * One achievement as a thing that answers (lib/growthCard.ts). AwardCard hands over to it, so the homepage's wall and the dashboard's live editor draw the same
 * card. It's built like Life's cards and the templates (CardSides.tsx): a drawing, the words, a button that does something, the way into the full-screen viewer
 * and one that turns the card over to its story. Everything here stands still and finished; growthEngine.ts brings it to life on the site. What it hangs by is
 * outside the card, in its place on the wall (GrowthHang).
 */
export default function GrowthCard({ it, l, look, href, owner, zoom, edit, turned, foot, bar }: {
  it: Item; l: Look; look: GrowthLook; href: string; owner: { fullName: string; nickname: string; mascot?: MascotSettings }; zoom?: React.ReactNode; edit?: boolean; turned?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts), m = owner.mascot ?? DEFAULT_MASCOT, u = `gw${it.id}`, a = it.award;
  const v = (k: MoreKey) => growthOf(look, it.card.more, k), dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  const tab = edit ? { tabIndex: -1 } : {}, live = edit ? undefined : ("polite" as const);
  const pics = picsOf(it, l), n = pics.length, caps = capsOf(it.card.more), more = hasMore(it, l);
  const date = l.hide("date") ? "" : it.date_label.trim(), place = l.hide("date") ? "" : it.location.trim(), sub = l.hide("subtitle") ? "" : it.subtitle.trim();
  const job = jobFromTitle(it.title), company = a.company || job.company, role = a.position || job.position, span = jobSpan(a, isCurrent(it.date_label, a));
  const size = letters(it.title) > 62 ? " pj-t4" : letters(it.title) > 30 ? " pj-t3" : letters(it.title) > 19 ? " pj-t2" : "";
  const title = <h3 className={`pj-t${size}`} {...p("title")}>{it.title}</h3>;
  const line = (sub || caps.some(Boolean)) && <p className="pj-p" data-lf="line" data-sub={sub} data-caps={caps.length ? JSON.stringify(caps) : undefined} {...p("subtitle")}>{caps[0] || sub}</p>;
  /** the picture, always whole: its frame has the picture's own shape; `on` lies over it only while someone uses it */
  const shot = (none: React.ReactNode = null, on: React.ReactNode = null) => (
    <div className="lf-shot">
      <span className={`lf-pic${n ? "" : " gw-none"}`} data-lf="frame" data-pics={JSON.stringify(pics)} {...p(n ? "pic" : "pj-art")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {n ? <img data-lf="pic" src={pics[0][0]} srcSet={srcSetFor(pics[0][0])} sizes={LIFE_SIZES} alt={it.title} loading="lazy" decoding="async" /> : none}{on}
      </span>
    </div>
  );
  const first = it.links[0], link = first && (edit ? <span className="gw-link" {...p("links")}><span>{first.label || "Open"}</span><i className="ti ti-arrow-up-right" aria-hidden /></span>
    : <a className="gw-link" href={first.url} {...(first.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...p("links")}><span>{first.label || "Open"}</span><i className="ti ti-arrow-up-right" aria-hidden /></a>);
  /** a certificate without a picture is written on parchment */
  const parchment = <span className="gw-parch"><small>Certificate</small><b style={{ "--tw": longest(it.title) } as React.CSSProperties}>{it.title}</b>{(a.issuer || date) && <em>{[a.issuer, a.issued || date].filter(Boolean).join(" · ")}</em>}</span>;

  let stage: React.ReactNode, tx: React.ReactNode = <>{title}{line}</>, extra: React.ReactNode = null;
  if (look === "journal") {
    const authors = a.authors || owner.fullName, when = date, cite = citeOf({ title: it.title, authors, venue: a.venue, when, url: first?.url ?? "", doi: a.doi });
    const steps = linesOf(v("steps"), 4);
    stage = n ? <div className="gw-st"><div className="gw-fig">{shot()}<small aria-hidden>Fig. 1</small></div></div>
      : <div className="gw-st"><ol className="gw-steps" {...p("pj-key")}>{steps.map((x, i) => <li key={i} data-gw="step"><StepArt i={steps.length < 4 && i === steps.length - 1 ? 3 : i} /><span style={{ "--tw": longest(x) } as React.CSSProperties}>{x}</span></li>)}</ol></div>;
    tx = <>
      <p className="gw-top" {...p("specs")}><b>{a.venue || it.category}</b>{when && <span>{when}</span>}</p>
      {title}<p className="gw-by" {...p("company")}>{authors}</p>{line}{link}
    </>;
    extra = <div className="gw-cite" data-gw="cite" data-bib={cite.bib} data-say={v("say")} hidden><b>How to cite it</b><p data-gw="text">{cite.plain}</p><span data-gw="said" aria-live={live} /></div>;
  } else if (look === "framed") {
    const by = [a.issuer, a.issued || date].filter(Boolean);
    stage = <div className="gw-st gw-hang">
      {shot(parchment, <><i className="gw-glass" aria-hidden><i data-gw="glint" /></i>{n > 0 && <span className="gw-lens" data-gw="lens" data-src={pics[0][0]} aria-hidden />}</>)}
      <div className="gw-ledge">
        <span className="gw-plate" data-gw="plate" aria-live={live} {...p("specs")}><b style={{ "--n": letters(by[0] || it.category || place) } as React.CSSProperties}>{by[0] || it.category || place}</b>{by[1] && <small>{by[1]}</small>}</span>
        <span className="gw-seal" data-gw="seal" aria-hidden><Seal /><span className="gw-mark" data-gw="mark" /></span>
        <span className="gw-stamp" data-gw="stamp" aria-hidden><Stamp /></span>
      </div>
    </div>;
  } else if (look === "pressrun") {
    const name = v("head") || `The ${(owner.nickname || owner.fullName).trim().split(/\s+/)[0]} Times`, where = [date, place].filter(Boolean).join(" · ");
    stage = <div className="gw-st">
      <div className="gw-roll" aria-hidden><i data-gw="roll" /><b /></div>
      <div className="gw-feed"><div className="gw-sheet" data-gw="sheet">
        <div className="gw-mast"><b style={{ "--n": letters(name) } as React.CSSProperties} {...p("pj-num")}>{name}</b></div>
        <p className="gw-date"><span {...p("date")}>{where}</span><span data-gw="ed" data-n={n}>{n > 1 ? `Edition 1 of ${n}` : "Late edition"}</span></p>
        <p className="gw-extra"><b>Extra! Extra!</b>{it.status && <em {...p("status")}>{it.status}</em>}</p>
        {title}
        {n > 0 ? shot() : <p className="gw-lead" {...p(line ? "subtitle" : "company")}>{sub || a.by}</p>}
        {n > 0 && (line || a.by) && <div className="gw-under">{line}{!line && a.by && <p className="pj-p" {...p("company")}>{a.by}</p>}</div>}
      </div></div>
    </div>;
    tx = null;
  } else if (look === "polaris") {
    stage = <div className="gw-st gw-night">
      <div className="gw-heaven"><Sky tab={tab} /></div>
      {shot(parchment)}
      <p className="gw-tell" data-gw="tell" data-say={v("say")} aria-live={live} {...p("pj-say")}><span>{v("say")}</span></p>
    </div>;
  } else if (look === "tapin") {
    stage = <div className="gw-st gw-door">
      <div className="gw-reader" {...p("pj-pad")}>
        <i className="gw-led" data-gw="led" aria-hidden />
        <div className="gw-bars" data-gw="bars" aria-hidden>{[26, 40, 52, 64, 76, 88, 100].map((h) => <i key={h} style={{ height: `${h}%` }} />)}</div>
        <span className="gw-wave" data-gw="wave" aria-hidden><Waves /></span>
      </div>
      <div className="gw-badge" data-gw="badge">
        <svg className="gw-cord" viewBox="0 0 42 70" aria-hidden><path d="M12 0L21 64 30 0" /></svg><i className="gw-clip" aria-hidden />
        <div className="gw-id" {...p("specs")}>
          <b className="gw-co" style={{ "--tw": longest(company || it.category) } as React.CSSProperties}>{company || it.category}</b>
          <span className="gw-face">{n ? shot() : it.card.face ? <span className="gw-own" {...p("face")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.card.face} srcSet={srcSetFor(it.card.face)} sizes="160px" alt="" loading="lazy" decoding="async" /></span> : <AwardToon m={m} kind="office" u={u} />}</span>
          <b className="gw-who">{owner.fullName}</b><small>{role}</small><i className="gw-code" aria-hidden />
        </div>
      </div>
      <span className="gw-guest" data-gw="guest" aria-hidden><b>Visitor</b><small data-gw="gname">Hello</small></span>
      <p className="gw-tick" data-gw="tick" data-says={v("says") ? JSON.stringify(linesOf(v("says"), 6)) : undefined} data-guest={v("hello")} aria-live={live} {...p("pj-say")}><b data-gw="clock" aria-hidden>●</b><span data-gw="msg">{span || date || "Hold your card here"}</span></p>
    </div>;
  } else if (look === "brainscan") {
    const parts = sharesOf(v("scores"), 4), sum = parts.reduce((x, [, k]) => x + k, 0) || 1, school = company || it.category;
    stage = <div className="gw-st"><div className="gw-turn" data-gw="flip">
      <div className="gw-side a" data-gw="front" {...p("specs")}>
        <div className="gw-band"><Crest /><b style={{ "--tw": longest(school), "--n": letters(school) } as React.CSSProperties}>{school}</b></div>
        <span className="gw-face">{n ? shot() : it.card.face ? <span className="gw-own" {...p("face")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={it.card.face} srcSet={srcSetFor(it.card.face)} sizes="160px" alt="" loading="lazy" decoding="async" /></span> : <AwardToon m={m} kind="student" u={u} />}</span>
        <p className="gw-kind"><b>Student card</b><Chip /></p>
        <dl><div><dt>Name</dt><dd>{owner.fullName}</dd></div><div><dt>Role</dt><dd>{role}</dd></div>{a.dept && <div><dt>Department</dt><dd>{a.dept}</dd></div>}{(span || date) && <div><dt>Valid</dt><dd>{span || date}</dd></div>}</dl>
        <i className="gw-code" aria-hidden />
      </div>
      <div className="gw-side b" data-gw="scan" {...p("pj-res")}>
        <span className="gw-xray"><Brain parts={parts.map(([, k]) => k || 1)} u={u} /><i data-gw="beam" aria-hidden /></span>
        <ul>{parts.map(([w, k], i) => <li key={i} data-gw="part" style={{ "--c": BRAIN_INKS[i % 4], "--tw": longest(w) } as React.CSSProperties}><b data-gw="pct" data-n={Math.round((k / sum) * 100)}>{Math.round((k / sum) * 100)}%</b><span>{w}</span></li>)}</ul>
        {v("note") && <small className="gw-small" {...p("pj-note")}>{v("note")}</small>}
      </div>
    </div></div>;
  } else if (look === "matcher") {
    const turn = 7 + (it.id % 40), r = roundOf(turn);
    stage = <div className="gw-st gw-desk" data-gw="desk" data-turn={turn}>
      <span className="gw-piece" data-gw="piece" aria-hidden><PageInk seed={r.seeds[r.right]} old /></span>
      <div className="gw-pages">{r.seeds.map((s, i) => <button key={i} type="button" className={`gw-page pj-hot${i === r.right ? " hit" : ""}`} data-gw="page" aria-label={`Page ${i + 1}`} {...tab}><PageInk seed={s} /><b data-gw="score">{r.scores[i].toFixed(2)}</b></button>)}</div>
      <p className="gw-ask" data-gw="ask" data-ask={v("question")} aria-live={live} {...p("pj-say")}>{v("question")}</p>
    </div>;
    tx = <div className={`gw-two${n ? "" : " solo"}`}>{n > 0 && shot()}<div>{title}{a.authors && <p className="gw-by" {...p("specs")}>{a.authors}</p>}{line}{link}</div></div>;
  } else if (look === "racebib") {
    const typed = v("label"), km = kmOf(typed, `${it.title} ${it.subtitle}`), num = v("num") || String(km), stops = Math.max(1, n || 3);
    stage = <div className="gw-st gw-race">
      <div className="gw-bib">
        <i className="gw-pin p1" aria-hidden /><i className="gw-pin p2" aria-hidden /><i className="gw-pin p3" aria-hidden /><i className="gw-pin p4" aria-hidden />
        <div className="gw-event">{title}</div>
        <div className="gw-mid">
          <div className="gw-no"><b style={{ "--n": Math.max(3, letters(num)) } as React.CSSProperties} {...p("pj-num")}>{num}</b><span className="gw-km" {...p("pj-note")}><b data-gw="km">{km}</b> km</span>{it.status && <em {...p("status")}>{it.status}</em>}</div>
          {n > 0 && shot()}
        </div>
      </div>
      <div className="gw-road" data-gw="road" data-km={km} data-stops={stops} aria-hidden>
        <i className="gw-far" data-gw="far" /><i className="gw-near" data-gw="near" /><i className="gw-lanes" data-gw="lanes" />
        {[0, 1, 2].map((i) => <span key={i} className="gw-sign" data-gw="sign">{i + 1}</span>)}
        <span className="gw-arch" data-gw="arch"><b>FINISH</b></span>
        <RunnerArt m={m} u={u} num={num.slice(0, 6)} />
        <span className="gw-way"><i data-gw="done" />{Array.from({ length: stops }, (_, i) => <b key={i} style={{ left: `${((i + 1) / stops) * 100}%` }} />)}</span>
      </div>
    </div>;
    tx = line;
  } else if (look === "hundred") {
    const kinds = solvedOf(it.card.more, it.subtitle, it.title), fromSub = !v("scores") && kinds[0]?.[0] !== "done", total = kinds.reduce((x, [, k]) => x + k, 0), tries = Number((v("num").match(/\d+/) ?? ["0"])[0]);
    const cells = kinds.flatMap(([, k], i) => Array.from({ length: k }, () => i)), cols = total <= 100 ? 10 : total <= 150 ? 15 : 20, lines = Array.from({ length: Math.ceil(total / cols) }, (_, r) => cells.slice(r * cols, (r + 1) * cols));
    const fail = linesOf(v("says"), 8);
    stage = <div className="gw-st gw-code2">
      <div className="gw-sq" style={{ "--c": cols, "--r": lines.length } as React.CSSProperties} aria-hidden>{lines.map((row, r) => <span key={r} data-gw="sqrow">{row.map((k, i) => <i key={i} className={`k${k}`} />)}</span>)}</div>
      <div className="gw-sum">
        <ul {...p(fromSub ? "subtitle" : "pj-res")}>{kinds.map(([w, k], i) => <li key={i} className={`k${i}`}><b>{k}</b> {w}</li>)}</ul>
        {n > 0 && shot()}{!n && tries > 0 && <small>out of {tries} tries</small>}
      </div>
      <p className="gw-out" data-gw="out" data-odds={tries >= total && tries > 0 ? (total / tries).toFixed(4) : "0.3"} data-fail={JSON.stringify(fail)} data-total={total} data-tries={tries || undefined} aria-live={live} {...p("pj-say")}><i aria-hidden>&gt;</i><span data-gw="verdict">{tries > total ? `${total} accepted out of ${tries} submits` : `${total} accepted`}</span></p>
    </div>;
    const told = fromSub && !caps.some(Boolean) ? null : line; // the numbers above are the subtitle
    tx = <>{title}{(told || link) && <div className="gw-pair">{told}{link}</div>}</>;
  } else {
    stage = <div className="gw-st gw-case">
      <div className="gw-velvet">
        <div className="gw-old" data-gw="badge">
          <i className="gw-loop" aria-hidden /><b className="gw-co" {...p("specs")}>{company || it.category || "Staff"}</b>
          <span className="gw-face">{n ? shot() : it.card.face ? <span className="gw-own" {...p("face")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.card.face} srcSet={srcSetFor(it.card.face)} sizes="160px" alt="" loading="lazy" decoding="async" /></span> : <AwardToon m={m} kind="office" u={u} />}</span>
          <span className="gw-lines"><b>{owner.fullName}</b><small>{role}</small>{(span || date) && <small>{span || date}</small>}</span>
          <i className="gw-film" data-gw="film" aria-hidden /><i className="gw-punch" aria-hidden />
        </div>
      </div>
      <p className="gw-tick" data-gw="tick" data-say={v("say")} aria-live={live} {...p("pj-say")}><b className="gw-led" data-gw="led" aria-hidden /><span data-gw="msg">{v("note")}</span></p>
    </div>;
  }

  return (
    <div className={`card pj lfc gwc gw-${look}${n ? "" : " no-pic"}${turned && more ? " lf-over" : ""}${dr.cls}`} style={{ ...toonVars(m), ...dr.vars } as React.CSSProperties} data-still={dr.still ? "" : undefined}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">
          <div className="lf-front">
            <div className="lf-stage" {...p("pj-art")}>{stage}</div>
            {tx && <div className="pj-tx">{tx}</div>}
            <Buttons press={v("press")} story={v("q2")} pics={pics} zoom={zoom} more={more} edit={edit} p={p} />
            {extra}
          </div>
          {more && <Back it={it} l={l} edit={edit} p={p} line={(look === "journal" || look === "matcher") && sub ? sub : undefined} />}
        </div>
      </Box>
    </div>
  );
}

/** What it hangs by, drawn on the wall above the card: a nail and a wire, or the two ends of a staff card's cord, which go on inside the card. */
export const GrowthHang = ({ look }: { look?: GrowthLook }) => look === "tapin"
  ? <svg className="gw-cord out" viewBox="0 0 42 70" aria-hidden data-gw="cord"><path d="M12 0L21 64 30 0" /></svg>
  : <><i className="gw-nail" aria-hidden /><svg className="gw-wire" viewBox="0 0 130 31" aria-hidden><path d="M2 31 65 2l63 29" /></svg></>;
