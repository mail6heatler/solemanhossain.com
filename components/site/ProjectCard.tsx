import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import { dressOld } from "@/lib/cardDress";
import { linesOf, moreOf, scoresOf, wordsOf, type MoreKey, type ProjectLook } from "@/lib/projectCard";
import { Box, CardLink, Meta, partFn, type PartAttrs, type PartFn } from "./cardParts";

/**
 * One G2 project drawn as the thing it is (lib/projectCard.ts), instead of a window. WinCard hands over to it when the entry's look is one of these, so the
 * homepage row and the dashboard's live editor draw the same card. Everything here stands still and finished: projectsEngine.ts brings it to life on the site
 * (ProjectFx.tsx), so without scripts, on slow devices and in the editor nothing is missing. Its longer story and its tags are on the project's own page,
 * one click away; the card's room goes to the drawing.
 */
export default function ProjectCard({ it, l, look, href, edit, foot, bar }: {
  it: Item; l: Look; look: ProjectLook; href: string; edit?: boolean;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts);
  const v = (k: MoreKey) => moreOf(it.card.more, k), dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  const pics = l.hide("pic") ? [] : it.media.map((m) => (m.type === "image" ? m.url : m.thumb ?? "")).filter(Boolean);
  const tab = edit ? { tabIndex: -1 } : {};
  const long = it.title.length > 44 ? " pj-t3" : it.title.length > 27 ? " pj-t2" : "";
  const title = <h3 className={`pj-t${long}`} {...p("title")}>{it.title}</h3>;
  const line = it.subtitle && !l.hide("subtitle") ? <p className="pj-p" {...p("subtitle")}>{it.subtitle}</p> : null;
  const status = it.status && !(it.pinned && /feature/i.test(it.status)) ? it.status : "";
  // the Subsection stays on the project's own page: here the look already says what it is
  const meta = <Meta it={{ ...it, status }} showCat={false} showStatus hideDate={l.hide("date")} p={p} />;
  const note = v("note") ? <small className="pj-note" {...p("pj-note")}>{v("note")}</small> : null;
  const links = it.links.length > 0 && (
    <span className="pj-links" {...p("links")}>
      {it.links.slice(0, 3).map((x, i, all) => {
        const cls = `pj-b${i === 0 && all.length > 1 ? " go" : ""}`;
        return edit ? <span key={i} className={cls}><span>{x.label}</span></span>
          : <a key={i} className={cls} href={x.url} {...(x.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}><span>{x.label}</span></a>;
      })}
    </span>
  );
  const row = (links || note) && <div className="pj-row">{links}{note}</div>;

  let inside: React.ReactNode;
  if (look === "cabin") {
    const f = `pj-f${it.id}`, tags = wordsOf(v("key"), 3);
    inside = <>
      <div className="pj-hd">{title}<i className="pj-lamp" aria-hidden /></div>
      <div className="pj-cab">
        <div className="pj-port" {...p("pj-art")}>
          <svg viewBox="0 0 200 200" role="img" aria-label="A flame seen through a spacecraft window">
            <defs>
              <radialGradient id={`${f}b`}><stop offset="0" stopColor="#ffd9a0" /><stop offset=".2" stopColor="#8fd6ff" /><stop offset=".62" stopColor="#2d8dff" /><stop offset="1" stopColor="#2d8dff" stopOpacity="0" /></radialGradient>
              <linearGradient id={`${f}e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a1f" /><stop offset="1" stopColor="#ffb02e" /></linearGradient>
            </defs>
            <circle cx="100" cy="100" r="98" fill="#47577a" stroke="#6d80a8" strokeWidth="2" />
            <g fill="#1b2436">{[[100, 9], [100, 191], [9, 100], [191, 100], [36, 36], [164, 36], [36, 164], [164, 164]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />)}</g>
            <circle cx="100" cy="100" r="82" fill="#070b15" />
            <g fill="#fff">{[[58, 62, 1.6], [146, 70, 1.3], [132, 150, 1.7], [48, 126, 1.2], [82, 36, 1.2], [160, 112, 1.5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>
          </svg>
          {/* each flame is a drawing of its own, so it moves without the window being drawn again */}
          <svg className="pj-flame lc-rest fe" viewBox="0 0 200 200" aria-hidden><path d="M100 32C115 62 136 86 136 114C136 138 120 152 100 152C80 152 64 138 64 114C64 86 88 68 100 32Z" fill={`url(#${f}e)`} /><path d="M101 78C110 94 118 106 118 122C118 137 110 146 100 146C90 146 82 137 82 124C82 108 94 98 101 78Z" fill="#fff0a8" /></svg>
          <svg className="pj-flame lc-rest fs" viewBox="0 0 200 200" aria-hidden><circle cx="100" cy="104" r="56" fill={`url(#${f}b)`} /></svg>
          <svg viewBox="0 0 200 200" aria-hidden><circle cx="100" cy="104" r="7" fill="#d9dfeb" /><path d="M40 60A72 72 0 0 1 84 30" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="7" strokeLinecap="round" /></svg>
        </div>
        <div className="pj-side">
          {v("num") && <div className="pj-led" {...p("pj-num")}><b data-pj="num">{v("num")}</b>{v("label") && <span>{v("label")}</span>}</div>}
          <button type="button" className="pj-sw pj-hot" aria-label="Switch between a flame on Earth and in space" {...tab} {...p("pj-switch")}><span>Earth</span><span>Space</span></button>
        </div>
      </div>
      {line}{meta}
      {tags.length > 0 && <div className="pj-key" {...p("pj-key")}>{tags.map((t, i) => <span key={t} className={`k${i}`}><i aria-hidden />{t}</span>)}</div>}
      {row}
    </>;
  } else if (look === "mobile") {
    const points = linesOf(v("points"), 4), screens = pics.slice(0, 6);
    inside = <>
      <svg className="pj-peak" viewBox="0 0 46 60" aria-hidden><path d="M21.5 0L24.5 0L46 60L33 60L23 31L13 60L0 60Z" /></svg>
      <button type="button" className="pj-phone pj-hot" aria-label="Next screen of the app" {...tab} {...p("pj-phone")}>
        <span className="pj-screens">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {screens.length ? screens.map((src, i) => <img key={i} src={src} alt="" loading="lazy" decoding="async" />) : <b aria-hidden>{Array.from(it.title.trim())[0]?.toUpperCase()}</b>}
        </span>
        {v("notice") && <span className="pj-upd" aria-hidden>{v("notice")}<i /></span>}
      </button>
      <div className="pj-ax">
        {/^apex$/i.test(it.title.trim()) ? (
          <h3 className="pj-t" {...p("title")}><svg className="pj-logo" viewBox="0 0 218 60" role="img" aria-label={it.title}>
            <defs><linearGradient id={`pj-a${it.id}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#0f766e" /><stop offset="1" stopColor="#3f7d0c" /></linearGradient></defs>
            <path d="M21.5 0L24.5 0L46 60L33 60L23 31L13 60L0 60Z" fill={`url(#pj-a${it.id})`} /><g fill="none" stroke="currentColor" strokeWidth="13"><path d="M67.5 60V6.5H88A14.5 14.5 0 0 1 88 35.5H67.5" /><path d="M145 6.5H120.5V53.5H145M120.5 30H141" /></g><path d="M159 0H174L188.5 21.5L203 0H218L196 30L218 60H203L188.5 38.5L174 60H159L181 30Z" fill="currentColor" />
          </svg></h3>
        ) : title}
        {line}{meta}
        {points.length > 0 && <ul {...p("pj-points")}>{points.map((x) => <li key={x}>{x}</li>)}</ul>}
        {row}
      </div>
    </>;
  } else if (look === "scanner") {
    const scores = scoresOf(v("scores")), top = scores[scores.length - 1], lo = Math.floor((scores[0] ?? 0) / 10) * 10, hi = Math.min(100, Math.max(lo + 25, top + 3));
    const at = (n: number) => `${(((n - lo) / (hi - lo)) * 100).toFixed(2)}%`;
    const marks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].filter((n) => n >= lo && n <= hi);
    const shown = marks.length > 4 ? [marks[0], marks[Math.floor(marks.length / 2)], marks[marks.length - 1]] : marks;
    inside = <>
      {title}
      {pics[0] && (
        <div className="pj-view" {...p("pic")}>
          <div className="pj-scan pj-hot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pics[0]} alt="The scan" loading="lazy" decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pics[1] && <><div className="pj-hw"><img src={pics[1]} alt="A heatmap of where the AI looked" loading="lazy" decoding="async" /></div><div className="pj-beam" aria-hidden /></>}
          </div>
          {pics[1] && <div className="pj-heat"><span>Looks here</span><i aria-hidden /><span>Skips</span></div>}
        </div>
      )}
      {(v("result") || v("sure")) && <div className="pj-res" {...p("pj-res")}><span>{v("result")}</span><span>{v("sure")}</span></div>}
      {scores.length > 0 && (
        <div className="pj-dots7" role="img" aria-label={`Scores of ${scores.length} models. ${v("best")}: ${top} percent, the highest. The others: ${scores.slice(0, -1).reverse().join(", ")}.`} {...p("pj-scores")}>
          <b>{v("best")}: {top}%</b><i className="ln" />
          {scores.map((n, i) => <i key={i} className={i === scores.length - 1 ? "us" : undefined} style={{ left: at(n), "--i": i } as React.CSSProperties} />)}
          {shown.map((n) => <span key={n} style={{ left: at(n), translate: n === lo ? undefined : "-50%" }}>{n}%</span>)}
        </div>
      )}
      {line}{meta}{row}
    </>;
  } else if (look === "ladder") {
    inside = <>
      {title}{line}{meta}
      <div className="pj-rungs" {...p("pj-art")}>
        <div className="pj-lad" aria-hidden>{[1, 2, 4, 8, 16].map((n, c) => <div key={n} className={`pj-col${c < 3 ? " lit" : ""}${c === 2 ? " stop" : ""}`}>{Array.from({ length: n }, (_, i) => <i key={i} style={{ "--n": i } as React.CSSProperties} />)}</div>)}</div>
        <div className="pj-caps">{["1K", "2K", "4K", "8K", "16K"].map((x) => <span key={x}>{x}</span>)}</div>
      </div>
      <div className="pj-say" aria-live={edit ? undefined : "polite"} {...p("pj-say")}>{v("a2")}</div>
      <div className="pj-qs pj-hot" {...p("pj-ask")}>{(["1", "2", "3"] as const).map((n) => <button key={n} type="button" aria-pressed={n === "2"} data-say={v(`a${n}`)} {...tab}>{v(`q${n}`)}</button>)}</div>
      {row}
    </>;
  } else if (look === "arcade") {
    inside = <>
      <div className="pj-bez" {...p("pj-art")}>
        <div className="pj-game pj-hot">
          <ArcadeStill />
          {!edit && <canvas width={600} height={380} tabIndex={0} aria-label="A small Flappy Bird game. Tap, or press space, to fly." />}
        </div>
      </div>
      {title}{line}{meta}
      <div className="pj-ctl"><span className="pj-pad" aria-hidden {...p("pj-pad")} />{links || <span />}<button type="button" className="pj-fly pj-hot" {...tab} {...p("pj-fly")}>{v("press")}</button></div>
    </>;
  } else if (look === "mirror") {
    const small = (n: number): React.ReactNode => n < 5 && (
      <span className="pj-lv" data-t={n}>
        <span className="pj-nv">{v("name")}<i /><i /><b>{v("hello")}</b></span>
        <span className="pj-hl">{v("head")}<u /></span>
        {small(n + 1)}
      </span>
    );
    inside = <>
      <div className="pj-tab" {...p("pj-bar")}><i /><i /><i /><span>{v("address")}</span></div>
      <button type="button" className="pj-hall pj-hot" aria-label="Go one site deeper" {...tab} {...p("pj-art")}><span className="pj-zoom" aria-hidden>{small(0)}</span></button>
      <div className="pj-tx">
        {title}{line}{meta}
        <div className="pj-row">{links}<div className="pj-dots pj-hot" {...p("pj-pick")}>{["Day", "Playful", "Ocean", "Candy", "Sunset"].map((n, i) => <button key={n} type="button" data-t={i} aria-label={`${n} theme`} {...tab}><i /></button>)}</div></div>
      </div>
    </>;
  } else if (look === "leafy") {
    const id = `pj-l${it.id}`;
    inside = <>
      <div className="pj-sheet pj-hot" {...p("pj-art")}>
        <svg className="pj-lf" viewBox="0 0 200 248" aria-hidden><Leaf id={id} /></svg>
        {v("stamp") && <span className="pj-ok">{v("stamp")}</span>}
        {(v("result") || v("sure")) && <div className="pj-lab">{v("result")}<b>{v("sure")}</b></div>}
        <div className="pj-lens" aria-hidden><svg viewBox="0 0 200 248"><use href={`#${id}`} /></svg></div>
      </div>
      <div className="pj-tx">{title}{line}{meta}{row}</div>
    </>;
  } else {
    const steps = linesOf(v("steps"), 6), source = v("source");
    inside = <>
      <div className="pj-hd"><svg viewBox="0 0 36 34" aria-hidden><path d="M18 0L36 11V14H0V11ZM4 16h5v11H4zM15.5 16h5v11h-5zM27 16h5v11h-5zM0 29h36v5H0z" /></svg>{title}</div>
      <div className="pj-chat" {...p("pj-chat")}>
        {v("question") && <div className="pj-me">{v("question")}</div>}
        {source && <div className="pj-look"><i className="pj-pg" aria-hidden /><span data-pj="look" data-reading={`Reading ${source}…`}>Found it in {source}</span></div>}
        {steps.length > 0 && <div className="pj-it"><ol>{steps.map((x) => <li key={x}>{x}</li>)}</ol></div>}
      </div>
      {line}{meta}{row}
    </>;
  }

  return (
    <div className={`card win wapp-${look} pj pj-${look}${look === "cabin" ? " pj-space" : ""}${pics.length ? "" : " no-pic"}${dr.cls}${l.className}`} data-t={look === "mirror" ? 0 : undefined} data-still={dr.still ? "" : undefined} style={dr.vars ? ({ ...l.style, ...dr.vars } as React.CSSProperties) : l.style}>
      <Box bare={l.hide("bar")} foot={bar ? bar(p) : foot?.({ bar: p("reacts"), talk: p("comments") })} footClass={bar ? "stb-foot" : undefined} to={edit || bar ? undefined : href} label={it.title} fullAttrs={p("open")}
        full={bar ? undefined : edit ? <span className="full-view" role="button" {...p("open")}><span>Full view</span><i className="ti ti-arrow-right" aria-hidden /></span> : undefined}>
        {!edit && <CardLink to={href} label={it.title} />}
        <div className="pj-in">{inside}</div>
      </Box>
    </div>
  );
}

/** The leaf, drawn once; the lens shows the same one, twice as big. */
function Leaf({ id }: { id: string }) {
  return (
    <g id={id}>
      <path d="M103 205C105 220 101 234 92 246" fill="none" stroke="#5b7d2c" strokeWidth="6" strokeLinecap="round" />
      <path d="M104 212C58 200 24 160 27 110C30 64 66 30 108 12C146 36 176 70 177 114C178 162 146 200 104 212Z" fill="#5fae45" />
      <path d="M108 12C146 36 176 70 177 114C178 162 146 200 104 212C112 150 113 80 108 12Z" fill="#46933a" />
      <g fill="none" stroke="#c3e6a0" strokeLinecap="round">
        <path d="M108 16C114 80 112 150 103 210" strokeWidth="4" />
        <path d="M111 58C92 50 74 54 56 62M112 58C128 52 142 58 154 66M112 92C88 82 60 88 38 100M112 92C134 82 156 88 172 98M111 126C86 118 58 126 34 140M111 126C134 116 156 122 173 132M109 160C88 154 66 164 50 178M109 160C130 150 148 156 162 166M106 188C94 184 84 188 74 196M106 188C118 182 130 184 140 190" strokeWidth="2.4" />
        <path d="M78 53L70 70M92 55L88 78M134 55L140 74M66 90L58 108M88 87L82 110M138 86L146 108M62 128L54 146M86 122L80 146M138 119L146 142M80 160L74 176M134 154L138 172" strokeWidth="1.1" />
      </g>
    </g>
  );
}

/** The arcade's screen as a drawing: what shows until the game itself has started, without scripts, and in the dashboard. */
function ArcadeStill() {
  const pipe = (x: number, gap: number) => <g key={x}>{[[0, gap - 39, gap - 49], [gap + 39, 151 - gap, gap + 39]].map(([y, h, cap]) => <g key={y}><path d={`M${x} ${y}h34v${h}h-34z`} fill="#4caf3d" /><path d={`M${x + 5} ${y}h6v${h}h-6z`} fill="#8be066" /><path d={`M${x + 26} ${y}h8v${h}h-8z`} fill="#2f7d2a" /><path d={`M${x - 4} ${cap}h42v10h-42z`} fill="#4caf3d" /></g>)}</g>;
  return (
    <svg viewBox="0 0 300 190" aria-hidden>
      <path d="M0 0h300v190H0z" fill="#33176a" /><path d="M0 95h300v95H0z" fill="#4a2180" />
      <circle cx="238" cy="42" r="24" fill="#f4e9b8" /><circle cx="231" cy="36" r="4" fill="#dccf95" /><circle cx="244" cy="50" r="6" fill="#dccf95" />
      <path d="M0 190V130H18V112L30 96L42 112V134H70V120L80 104L90 120V146L150 140L190 150L214 124L222 106L230 124V146H262L300 132V190Z" fill="#3a1766" />
      {pipe(150, 84)}{pipe(258, 104)}
      <circle cx="167" cy="84" r="8" fill="#d98a00" /><circle cx="166" cy="83" r="6" fill="#ffd84a" />
      <path d="M0 182h300v8H0z" fill="#170930" />
      <circle cx="72" cy="88" r="12" fill="#ffd83b" /><ellipse cx="66" cy="91" rx="7" ry="4.5" fill="#fff0a0" /><circle cx="78" cy="84" r="4.5" fill="#fff" /><circle cx="79.5" cy="84" r="2" fill="#1b0b3b" /><path d="M82 87L92 90L82 94Z" fill="#ff7a1a" />
    </svg>
  );
}
