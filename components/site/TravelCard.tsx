import type { Item } from "@/lib/data";
import type { Look } from "@/lib/contentStyle";
import type { MascotSettings } from "@/lib/mascot";
import { dressOld } from "@/lib/cardDress";
import { capsOf } from "@/lib/lifeCard";
import type { MoreKey } from "@/lib/projectCard";
import { PILE, ROAD, boardOf, dreamsOf, leanAt, roadAt, travelOf, type TravelLook } from "@/lib/travelCard";
import { fallOf } from "@/lib/dreamFall";
import { toonVars } from "./AwardToon";
import { DoneFlag, FallArt, FallHim } from "./fallArt";
import { HeroBust } from "./feedArt";
import ToonFace from "./toonFace";
import { TickList } from "./TripFrame";
import { Vehicle, vehicleFor } from "./vehicles";
import { Back, Buttons, Shot, hasMore, picsOf } from "./CardSides";
import { Box, CardLink, partFn, type PartAttrs, type PartFn } from "./cardParts";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const O = { stroke: "#15120f", strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** a canyon's rock wall, its face to the right (`b` has it to the left) */
const Wall = ({ b, near }: { b?: boolean; near?: boolean }) => (
  <svg viewBox="0 0 60 300" preserveAspectRatio="none" aria-hidden>
    <g transform={b ? "matrix(-1 0 0 1 60 0)" : undefined}>
      <path d="M0 0H44L52 22L40 48L56 78L46 108L58 140L44 170L54 200L42 232L52 262L46 300H0Z" fill={near ? "#3d4a3a" : "#56695a"} />
      <path d="M0 0H26L34 26L22 52L36 84L26 112L38 144L24 176L34 204L22 236L32 266L26 300H0Z" fill={near ? "#2b362b" : "#465849"} />
      <path d="M44 0L52 22L40 48L56 78L46 108L58 140L44 170L54 200L42 232L52 262L46 300" fill="none" stroke={near ? "#6f8164" : "#7f957f"} strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 26L52 22M22 52L40 48M36 84L56 78M26 112L46 108M38 144L58 140M24 176L44 170M34 204L54 200M22 236L42 232M32 266L52 262" stroke={near ? "#1d261e" : "#37483b"} strokeWidth="2.4" />
      <path d="M40 48q9 3 6 13q-5-2-6-13zM44 170q10 2 7 14q-7-2-7-14zM30 0q3 20-4 30q-5-14-3-30zM12 120q9 6 5 20q-9-8-5-20z" fill={near ? "#5f9a45" : "#6ba45a"} />
    </g>
  </svg>
);

/** six kinds of luggage, for a footpath full of it */
const BAGS = [
  (c: string) => <><path d="M17 12V3h14v9" fill="none" {...O} strokeWidth="2.6" /><rect x="10" y="12" width="28" height="27" rx="4" fill={c} {...O} /><path d="M17 14v23M24 14v23M31 14v23" stroke="#0004" strokeWidth="2" /><circle cx="15" cy="41" r="2.6" fill="#15120f" /><circle cx="33" cy="41" r="2.6" fill="#15120f" /></>,
  (c: string) => <><path d="M18 9q0-6 6-6t6 6" fill="none" {...O} strokeWidth="2.6" /><path d="M10 42V20Q10 8 24 8T38 20V42Z" fill={c} {...O} /><path d="M15 42V29H33V42Z" fill="#0003" {...O} /><path d="M15 21H33" {...O} /><path d="M8 24v13M40 24v13" {...O} strokeWidth="4" /></>,
  (c: string) => <><path d="M15 20Q24 2 33 20" fill="none" {...O} strokeWidth="2.6" /><rect x="3" y="18" width="42" height="24" rx="10" fill={c} {...O} /><path d="M14 18.500V41.500M34 18.500V41.500" {...O} /><path d="M18 26h12" stroke="#fff9" strokeWidth="2.6" strokeLinecap="round" /></>,
  (c: string) => <><path d="M12 42Q4 30 12 20Q17 15 18 11H30Q31 15 36 20Q44 30 36 42Z" fill={c} {...O} /><path d="M16 11L13 4Q24 8 35 4L32 11Z" fill={c} {...O} /><path d="M17 11.500H31" stroke="#b3261e" strokeWidth="3" strokeLinecap="round" /><path d="M17 23q-4 6-2 13M30 22q5 7 2 14" stroke="#0004" strokeWidth="2" fill="none" strokeLinecap="round" /></>,
  (c: string) => <><path d="M18 15V9h12v6" fill="none" {...O} strokeWidth="2.6" /><rect x="5" y="15" width="38" height="27" rx="3" fill={c} {...O} /><path d="M5 26H43" {...O} /><rect x="21" y="23" width="6" height="7" rx="1" fill="#f2c94c" {...O} /></>,
  (c: string) => <><path d="M14 18Q15 3 20 4T21 18M27 18Q28 3 33 4T34 18" fill="none" {...O} strokeWidth="2.4" /><path d="M8 17H40L36 42H12Z" fill={c} {...O} /><path d="M9 23H39" stroke="#fff8" strokeWidth="3" /><path d="M17 29l2 9M24 29v9M31 29l-2 9" stroke="#0003" strokeWidth="2" strokeLinecap="round" /></>,
];
const DYES = ["#c8382c", "#2f6fb0", "#d99a2b", "#e9dfc6", "#4b8f52", "#7c5b8f", "#33414f", "#d9692e"];

/** who's in the metro's doorway: a name (each has a face of its own, toonFace.tsx), where the head is in % of the gap, and its size */
const PACKED: [name: string, x: number, y: number, size: number][] = [
  ["Sohel", 17, 27, 31], ["Uncle", 41, 20, 32], ["Tanvir", 64, 27, 31], ["Nadia apu", 85, 22, 31], ["Manager", 27, 53, 36], ["Rakib", 75, 54, 36], ["Ammu", 6, 60, 35],
  ["Jewel", 95, 64, 35], ["Kid", 50, 47, 32], ["Babu", 15, 88, 40], ["Arif", 85, 90, 40], ["Robot", 51, 4, 30],
];

/**
 * One of Adventures' drawn cards (lib/travelCard.ts): a trip as the thing you'd remember it by. TripCard hands over to it, so the homepage's row and the
 * dashboard's live editor draw the same card (`turned` shows its back there). It shares the project cards' frame (`.pj`) and Life's card (`.lfc`: the picture,
 * the buttons, the back with the story). Everything stands still and finished here; travelEngine.ts brings it to life on the site.
 */
export default function TravelCard({ it, l, look, href, zoom, edit, turned, foot, bar, mascot }: {
  it: Item; l: Look; look: TravelLook; href: string; zoom?: React.ReactNode; edit?: boolean; turned?: boolean; mascot: MascotSettings;
  foot?: (a: { bar: PartAttrs; talk: PartAttrs }) => React.ReactNode; bar?: (p: PartFn) => React.ReactNode;
}) {
  const p: PartFn = partFn(edit, it.card.parts);
  const v = (k: MoreKey) => travelOf(look, it.card.more, k);
  const tab = edit ? { tabIndex: -1 } : {};
  const pics = picsOf(it, l), n = pics.length, caps = capsOf(it.card.more), ticks = it.pass.ticks;
  const place = l.hide("date") ? "" : it.location.trim(), town = place.split(",")[0].trim();
  const sub = l.hide("subtitle") ? "" : it.subtitle.trim();
  const long = it.title.length > 30 ? " pj-t3" : it.title.length > 19 ? " pj-t2" : "";
  const u = `jn${it.id}`, bare = look === "freefall" || look === "clawgame" || look === "jeepclimb" || look === "rushdoors"; // these need no picture: with one, it stands over the thing

  const photo = <Shot it={it} pics={pics} title={it.title} none={<span className="jn-none"><Vehicle kind={vehicleFor(it)} /></span>} p={p} />;
  const shot = bare && !n ? null : photo;
  const tally = (start: number) => <span className="jn-tally" {...p("pj-num")}><b data-lf="count">{start}</b>{v("label")}</span>;

  let stage: React.ReactNode;
  if (look === "campfire") {
    stage = <>
      <svg className="jn-lake" viewBox="0 0 320 130" preserveAspectRatio="none" aria-hidden>
        <path d="M0 52Q34 26 70 44T140 34T214 46T276 28T320 42V74H0Z" fill="#1b3a44" /><path d="M0 62Q50 46 96 58T190 52T262 60T320 52V80H0Z" fill="#12303a" />
        <path d="M0 74H320V130H0Z" fill="#163f50" /><path d="M20 84h60M120 90h84M236 82h60M60 98h40M210 100h70" stroke="#3f7b8a" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {shot}
      <div className="jn-camp" {...p("pj-fly")}>
        <i className="jn-glow" data-lf="glow" aria-hidden />
        <svg className="jn-pile" viewBox="0 0 74 46" aria-hidden>
          {[[13, 36], [33, 36], [53, 36], [23, 20], [43, 20], [33, 5.5]].map(([x, y], i) => <g key={i}><path d={`M${x} ${y - 8.500}h${i < 3 ? 15 : 13}v17H${x}z`} fill="#6a3f20" /><circle cx={x} cy={y} r="8.5" fill="#d9a566" stroke="#4a2a12" strokeWidth="2" /><circle cx={x} cy={y} r="4.4" fill="none" stroke="#a8733a" strokeWidth="1.6" /><circle cx={x} cy={y} r="1.4" fill="#7c4f22" /></g>)}
        </svg>
        <span className="jn-fire" data-lf="fire" aria-hidden>
          <svg className="f0" viewBox="0 0 60 84"><path d="M30 2C34 20 54 30 52 56C51 74 42 82 30 82S9 74 8 56C7 42 18 38 18 22C24 26 27 32 27 38C32 28 30 12 30 2Z" fill="#f2541b" /></svg>
          <svg className="f1" viewBox="0 0 60 84"><path d="M31 24C33 36 46 44 45 62C44 76 38 82 30 82S16 76 15 63C14 52 24 48 24 38C28 42 29 46 29 50C32 42 31 32 31 24Z" fill="#ff9d22" /></svg>
          <svg className="f2" viewBox="0 0 60 84"><path d="M30 46C32 54 39 58 38 69C37 78 34 82 30 82S23 78 22 70C22 62 28 58 30 46Z" fill="#ffe27a" /></svg>
          <svg className="jn-burn" viewBox="0 0 110 34"><path d="M16 10L92 27" stroke="#2c170b" strokeWidth="13" strokeLinecap="round" /><path d="M94 10L18 27" stroke="#4a2a12" strokeWidth="13" strokeLinecap="round" /><path d="M88 11.500L50 20" stroke="#ff7a2a" strokeWidth="2.4" strokeLinecap="round" />{[[9, 29], [26, 31], [44, 32], [62, 32], [81, 31], [99, 29]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="6" fill="#6d747b" stroke="#353b41" strokeWidth="1.8" />)}</svg>
        </span>
        <span className="jn-sparks" data-lf="sparks" aria-hidden>{range(9).map((i) => <i key={i} />)}</span>
        <svg className="jn-log" data-lf="log" viewBox="0 0 52 18" aria-hidden><path d="M8 1h36a8 8 0 0 1 0 16H8z" fill="#7a4a26" /><path d="M16 5h20M14 12h26" stroke="#4a2a12" strokeWidth="1.8" strokeLinecap="round" /><ellipse cx="8" cy="9" rx="5" ry="8" fill="#d9a566" stroke="#4a2a12" strokeWidth="1.8" /></svg>
        {tally(0)}
      </div>
    </>;
  } else if (look === "raft") {
    stage = <>
      <span className="jn-gorge" aria-hidden><span className="jn-wall far a"><Wall /></span><span className="jn-wall far b"><Wall b /></span><i className="jn-river" />
        <svg className="jn-ripples" data-lf="rip" viewBox="0 0 320 90" preserveAspectRatio="none"><path d="M70 10h52M150 8h40M206 13h44M40 30h70M138 34h66M230 28h64M14 58h90M128 64h94M244 56h72" stroke="#c9fbe4" strokeWidth="2.2" strokeLinecap="round" opacity=".7" /></svg>
        <span className="jn-wall near a" data-lf="wa"><Wall near /></span><span className="jn-wall near b" data-lf="wb"><Wall near b /></span></span>
      <div className="jn-float" data-lf="raft">
        {shot}
        <svg className="jn-deck" viewBox="0 0 260 36" preserveAspectRatio="none" aria-hidden {...p("pj-fly")}>
          <ellipse cx="130" cy="31" rx="128" ry="5" fill="#04382f" opacity=".55" />
          {range(4).map((i) => <g key={i}><path d={`M${4 + i * 3} ${4 + i * 7}h${252 - i * 6}v6.500H${4 + i * 3}z`} fill={["#a98a3c", "#c9a84e", "#dcbd62", "#b8963f"][i]} /><path d={`M${4 + i * 3} ${9.500 + i * 7}h${252 - i * 6}`} stroke="#6d5420" strokeWidth="1.6" />{range(6).map((j) => <path key={j} d={`M${24 + j * 40 + i * 9} ${4 + i * 7}v6.500`} stroke="#7d6226" strokeWidth="2" />)}</g>)}
          <path d="M44 2v31M130 2v31M216 2v31" stroke="#33240f" strokeWidth="6" /><path d="M44 2v31M130 2v31M216 2v31" stroke="#8b6b3a" strokeWidth="2.4" strokeDasharray="3 2.500" />
        </svg>
      </div>
      <svg className="jn-pole" data-lf="pole" viewBox="0 0 12 200" preserveAspectRatio="none" aria-hidden><path d="M3 0h6v200H3z" fill="#cfae55" /><path d="M7 0h2v200H7z" fill="#94772f" /><path d="M2 32h8M2 74h8M2 118h8M2 160h8" stroke="#6d5420" strokeWidth="3" /></svg>
    </>;
  } else if (look === "sandwave") {
    const carved = v("label") || town;
    stage = <>
      {shot}
      <div className="jn-pad" {...p("pj-num")}>
        <span className={`jn-carve${carved.length > 9 ? " long" : ""}`} data-lf="carve">{carved}</span>
        {!edit && <canvas className="jn-grooves" data-lf="ink" aria-hidden />}
      </div>
      <svg className="jn-crab" data-lf="crab" viewBox="0 0 60 40" aria-hidden><path d="M14 24L4 20M14 29L3 30M17 33L8 38M46 24L56 20M46 29L57 30M43 33L52 38" {...O} stroke="#9c2f12" strokeWidth="3" fill="none" /><path d="M16 18Q8 14 9 6Q15 5 16 10Q19 4 23 8Q23 15 18 19M44 18Q52 14 51 6Q45 5 44 10Q41 4 37 8Q37 15 42 19" fill="#e2572c" {...O} stroke="#7c220a" /><ellipse cx="30" cy="26" rx="17" ry="11" fill="#e96a3a" {...O} stroke="#7c220a" /><path d="M25 16v-5M35 16v-5" {...O} stroke="#7c220a" /><circle cx="25" cy="10" r="3" fill="#fff" {...O} stroke="#7c220a" /><circle cx="35" cy="10" r="3" fill="#fff" {...O} stroke="#7c220a" /><path d="M25 30q5 4 10 0" fill="none" {...O} stroke="#7c220a" /></svg>
      <div className="jn-wave" data-lf="wave" aria-hidden {...p("pj-fly")}><svg viewBox="0 0 320 26" preserveAspectRatio="none"><path d="M0 0H320V14Q304 25 284 17T240 20T196 14T150 21T104 15T58 22T0 14Z" fill="#fff" /><path d="M0 0H320V6Q304 16 284 9T240 12T196 6T150 13T104 7T58 14T0 6Z" fill="#9fe3df" /><path d="M24 12q6-3 11 1M88 7q7-3 12 1M168 13q6-3 12 0M222 9q6-3 11 1M276 12q5-3 10 0" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".8" /></svg></div>
    </>;
  } else if (look === "busdoor") {
    const painted = v("label") || town;
    stage = <>
      <div className="jn-bus" data-lf="bus">
        <div className="jn-band">{painted && <span {...p("pj-num")}>{painted}</span>}</div>
        <div className="jn-side">
          <span className="jn-window a" aria-hidden><ToonFace name="Uncle" said="..." dir={1} /></span><span className="jn-window b" aria-hidden><ToonFace name="Sohel" said="ha ha" dir={-1} /></span>
          <svg className="jn-scratch" viewBox="0 0 340 90" preserveAspectRatio="none" aria-hidden><path d="M0 8H340V22H0Z" fill="#f4c530" /><path d="M0 26H340V30H0Z" fill="#fff6dc" /><path d="M10 48q30-8 62 2M18 56q20-4 40 1M268 44q28 10 60 2M284 54q18 5 34 0" stroke="#7e1712" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".8" /></svg>
          {v("note") && <span className="jn-plate" {...p("pj-note")}>{v("note")}</span>}
          {shot}
        </div>
      </div>
      {["a", "b"].map((k) => <span key={k} className={`jn-wheel ${k}`} aria-hidden><svg data-lf="wheel" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#17191d" /><circle cx="30" cy="30" r="17" fill="#9aa3ac" stroke="#4d555d" strokeWidth="2.500" />{range(6).map((i) => <circle key={i} cx={30 + 10.500 * Math.round(Math.cos((i * Math.PI) / 3) * 1000) / 1000} cy={30 + 10.500 * Math.round(Math.sin((i * Math.PI) / 3) * 1000) / 1000} r="2.300" fill="#3b4249" />)}<circle cx="30" cy="30" r="5" fill="#5f6870" /></svg></span>)}
      <span className="jn-road" aria-hidden><i data-lf="road" /></span>
    </>;
  } else if (look === "trainroof") {
    stage = <>
      {shot}
      <div className="jn-ride" {...p("pj-fly")}>
        <svg className="jn-lamps" viewBox="0 0 680 92" preserveAspectRatio="none" aria-hidden>{range(4).map((i) => <g key={i}><path d={`M${60 + i * 170} 92V22q0-9 9-9h20`} fill="none" stroke="#5b6682" strokeWidth="3.4" /><path d={`M${78 + i * 170} 10h18l3 6h-24z`} fill="#3a4259" /><path d={`M${77 + i * 170} 17h20l26 60h-72z`} fill="#ffcf70" opacity=".16" /><ellipse cx={87 + i * 170} cy="17" rx="8" ry="3" fill="#ffe3a0" /></g>)}</svg>
        <svg className="jn-bridge" data-lf="bridge" viewBox="0 0 120 92" preserveAspectRatio="none" aria-hidden><path d="M8 0H30V92H8ZM90 0H112V92H90Z" fill="#232a36" /><path d="M0 0H120V30H0Z" fill="#3d4756" /><path d="M0 20H120V30H0Z" fill="#f2b632" /><path d="M6 30L16 20H26L16 30ZM30 30L40 20H50L40 30ZM54 30L64 20H74L64 30ZM78 30L88 20H98L88 30ZM102 30L112 20H120V22L112 30Z" fill="#15181d" /><path d="M8 3L24 17M40 3L24 17M40 3L56 17M72 3L56 17M72 3L88 17M104 3L88 17" stroke="#657083" strokeWidth="2.4" /></svg>
        <span className="jn-me" data-lf="me" style={toonVars(mascot)} aria-hidden><HeroBust m={mascot} u={u} /></span>
        <svg className="jn-coach" viewBox="0 0 340 44" preserveAspectRatio="none" overflow="visible" aria-hidden><path d="M0 14Q170 -6 340 14V44H0Z" fill="#8b97a3" /><path d="M0 14Q170 -6 340 14V19Q170 -1 0 19Z" fill="#c6d0d9" /><path d="M52 8V1h26v6M132 4V-4h26v7M252 5V-2h26v8" fill="#5f6b77" /><path d="M0 22H340V44H0Z" fill="#1f5a46" /><path d="M0 22H340V25.500H0Z" fill="#e8b93a" /></svg>
        <b className="jn-warn" {...p("pj-note")}>{v("note")}</b>
        {tally(0)}
      </div>
    </>;
  } else if (look === "bagpath") {
    const bags = Math.min(Math.max(n, 1), 30);
    stage = <>
      <div className="jn-shops"><span className="jn-sign" {...p("pj-num")}>{v("label") || town || it.title}</span><i className="jn-bulb" aria-hidden />{shot}</div>
      <div className="jn-bags" {...p("pj-pad")} style={{ "--c": bags <= 6 ? bags : bags <= 20 ? Math.ceil(bags / 2) : Math.ceil(bags / 3) } as React.CSSProperties}>
        {range(bags).map((i) => <button key={i} type="button" className={`pj-hot${i ? "" : " on"}`} data-bag={i} aria-label={`Bag ${i + 1}`} {...tab}><svg viewBox="0 0 48 45" aria-hidden>{BAGS[(i * 5 + Math.floor(i / 6)) % 6](DYES[(i * 3) % 8])}</svg></button>)}
      </div>
      <i className="jn-kerb" aria-hidden />
    </>;
  } else if (look === "freefall") {
    const stops = fallOf(ticks, it.title), many = stops.length;
    stage = <>
      {shot}
      <div className="jnf-fall" data-lf="fall">
        {stops.map((d, i) => (
          <div key={i} className={`jnf-stop z-${d.zone}${d.surf ? " surf" : ""}${i ? "" : " on"}`} data-lf="stop" data-zone={d.zone} data-text={d.text} style={{ "--a": d.top, "--b": d.mid, "--c": d.end } as React.CSSProperties}>
            <FallArt kind={d.kind} />
            {d.done && <DoneFlag kind={d.kind} />}
            <div className={`jnf-say${d.text.length > 44 ? " n4" : d.text.length > 26 ? " n3" : d.text.length > 12 ? " n2" : ""}`} data-lf="say" style={{ "--lw": Math.max(4, ...d.text.split(/\s+/).map((w) => w.length)) } as React.CSSProperties} {...(i ? {} : p("pj-res"))}>
              {(many > 1 || d.done) && <small>{many > 1 && `${i + 1} / ${many}`}{many > 1 && d.done && " · "}{d.done && "Done"}</small>}<b>{d.text}</b>
            </div>
          </div>
        ))}
        <svg className="jnf-rush" data-lf="rush" viewBox="0 0 340 600" preserveAspectRatio="none" aria-hidden><path d="M58 20v120M104 210v90M150 40v70M196 300v140M238 120v110M286 30v60M318 260v130M82 420v120M172 480v90M262 440v110M214 10v40M134 340v60" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".75" /></svg>
        <span className={`jnf-him z-${stops[0].zone}`} data-lf="him" style={toonVars(mascot)} aria-hidden {...p("pj-fly")}><FallHim m={mascot} u={u} /><span className="jnf-bubs">{range(5).map((i) => <i key={i} />)}</span><span className="jnf-splash" data-lf="splash">{range(9).map((i) => <i key={i} />)}</span></span>
        {many > 1 && <div className="jnf-deep" {...p("pj-num")}>{stops.map((d, i) => <button key={i} type="button" className={`pj-hot${i ? "" : " on"}${d.done ? " done" : ""}`} data-lf="dot" aria-label={d.text} {...tab}><i /></button>)}</div>}
        {!edit && <span className="sr-only" data-lf="dream" aria-live="polite" />}
      </div>
    </>;
  } else if (look === "clawgame") {
    const dreams = dreamsOf(ticks, it.title), first = Math.max(0, dreams.findIndex((d) => !d.done));
    stage = <>
      {shot}
      <div className="jn-machine" {...p("pj-fly")}>
        <div className="jn-lit" {...p("pj-num")}><i aria-hidden /><span>{v("label")}</span><i aria-hidden /></div>
        <button type="button" className="jn-glass pj-hot" data-lf="glass" data-dreams={JSON.stringify(dreams)} data-slip={v("a2")} data-first={first} aria-label="Aim the claw" {...tab}>
          {dreams.slice(0, PILE.length).map((d, i) => <i key={i} className={`jn-cap c${i % 5}${d.done ? " gold" : ""}`} data-cap={i} style={{ "--x": PILE[i][0], "--y": PILE[i][1] } as React.CSSProperties} />)}
          <i className="jn-chute" aria-hidden />
          <span className="jn-hang" data-lf="hang" aria-hidden><span data-lf="claw"><i /><svg viewBox="0 0 44 40"><path d="M15 0h14v9H15z" fill="#aeb8c4" {...O} /><path d="M8 9h28l-3 8H11z" fill="#e2483d" {...O} /><g className="jn-grip a"><path d="M14 16Q3 22 6 32L13 38L14 32Q11 26 18 19Z" fill="#d5dde6" {...O} /></g><g className="jn-grip b"><path d="M30 16Q41 22 38 32L31 38L30 32Q33 26 26 19Z" fill="#d5dde6" {...O} /></g></svg></span></span>
        </button>
        <div className="jn-slip" data-lf="slip" {...p("pj-res")} aria-live={edit ? undefined : "polite"}><b data-lf="which">{first + 1}/{dreams.length}</b><span data-lf="dream">{dreams[first].text}</span></div>
      </div>
    </>;
  } else if (look === "jeepclimb") {
    const stops = ticks.length, done = ticks.filter((t) => t.done).length, hops = stops || 4, from = stops ? Math.min(done, stops) / hops : 0;
    const [x, y] = roadAt(from), [dir, lean] = leanAt(from), road = `M${ROAD.map(([a, b]) => `${(a * 3.2).toFixed(1)} ${b * 2}`).join("L")}`;
    stage = <>
      <span className="jn-sky" aria-hidden><i className="jn-dawn" data-lf="dawn" /><i className="jn-sun" data-lf="sun" /></span>
      {shot}
      <div className="jn-mount" {...p("pj-fly")}>
        <div className="jn-hill" data-lf="hill" data-hops={hops} data-from={from * hops} data-stops={stops ? JSON.stringify(ticks.map((t) => t.text)) : undefined} data-top={v("a1")}>
          <svg viewBox="0 0 320 200" aria-hidden>
            <path d="M-200 130Q-120 60 -50 100T70 62T190 84T330 48T520 110V320H-200Z" fill="#5b8f83" /><path d="M-200 150Q-90 100 10 128T140 70T230 78T330 120T520 130V320H-200Z" fill="#4a8560" />
            <path d="M-200 210Q-60 170 30 150Q84 124 108 72Q132 22 156 20Q182 20 212 52Q262 104 300 138Q380 176 520 190V420H-200Z" fill="#3f8a45" /><path d="M156 20Q182 20 212 52Q262 104 300 138Q380 176 520 190V420H210Q236 320 232 190Q226 90 156 20Z" fill="#357a3d" />
            <path d={road} fill="none" stroke="#2b5a2c" strokeWidth="19" strokeLinejoin="round" strokeLinecap="round" /><path d={road} fill="none" stroke="#c99a62" strokeWidth="14.500" strokeLinejoin="round" strokeLinecap="round" /><path d={road} fill="none" stroke="#e9c795" strokeWidth="2" strokeLinejoin="round" strokeDasharray="7 7" />
            {[[46, 148], [250, 120], [272, 140], [20, 168], [286, 176], [196, 150], [120, 148], [214, 82]].map(([a, b], i) => <g key={i}><path d={`M${a} ${b}v9`} stroke="#3d2a14" strokeWidth="3" /><path d={`M${a} ${b - 20}l9 15h-5l6 9H${a - 10}l6-9h-5z`} fill={i % 2 ? "#1f5a2c" : "#266b35"} /></g>)}
          </svg>
          {ticks.map((t, i) => { const [a, b] = roadAt((i + 1) / hops); return <span key={i} className={`jn-flag${t.done ? " on" : ""}`} data-flag={i} style={{ left: `${a}%`, top: `${b}%` }}><svg viewBox="0 0 20 30" aria-hidden><path d="M4 29V2" stroke="#2a1c0e" strokeWidth="2.600" strokeLinecap="round" /><path className="fl" d="M5 3h13l-4 5 4 5H5z" stroke="#2a1c0e" strokeWidth="1.600" strokeLinejoin="round" /></svg></span>; })}
          <span className="jn-drive" data-lf="drive" style={{ transform: `translate(${x}%, ${y}%)` }} aria-hidden><span className="jn-jeep" data-lf="jeep" style={{ transform: `rotate(${lean}deg) scaleX(${dir})` }}>
            <svg viewBox="0 0 64 44"><path d="M8 17L14 3H42L50 17" fill="#bfe4ee" {...O} /><path d="M28 3V17" {...O} /><path d="M3 17H56Q61 18 61 24V33H3Z" fill="#e8a020" {...O} /><path d="M11 3H44" {...O} strokeWidth="4" /><path d="M3 24H61" stroke="#a8690c" strokeWidth="2" /><path d="M0 18H4V31H0Z" fill="#3a3f45" {...O} /><circle cx="57" cy="23" r="3" fill="#fff6cf" {...O} /><circle cx="16" cy="34" r="8.500" fill="#1b1e22" /><circle cx="16" cy="34" r="3.500" fill="#b9c2cb" /><circle cx="48" cy="34" r="8.500" fill="#1b1e22" /><circle cx="48" cy="34" r="3.500" fill="#b9c2cb" /></svg>
          </span></span>
        </div>
      </div>
      <svg className="jn-mist" data-lf="mist" viewBox="0 0 420 70" preserveAspectRatio="none" aria-hidden><path d="M0 70V44Q14 22 42 32Q58 8 92 22Q118 2 146 24Q176 10 200 30Q226 8 258 22Q288 4 312 28Q342 14 364 34Q398 24 420 46V70Z" fill="#fff" opacity=".94" /></svg>
      {stops > 0 && <div className="jn-plank" {...p("pj-res")} aria-live={edit ? undefined : "polite"}><b data-lf="which">{Math.min(done + 1, stops)}/{stops}</b><span data-lf="dream">{ticks[Math.min(done, stops - 1)].text}</span></div>}
    </>;
  } else {
    const says = boardOf(it.card.more);
    stage = <>
      {shot}
      <div className="jn-metro" {...p("pj-fly")}>
        <div className="jn-board" aria-live={edit ? undefined : "polite"}><span data-lf="board" data-says={JSON.stringify(says)} {...p("pj-note")}>{says[0]}</span><em {...p("pj-num")}><b data-lf="count">7</b>{v("label")}</em></div>
        <div className="jn-track">
          <div className="jn-car" data-lf="car">
            <div className="jn-gap">
              {PACKED.map(([name, x, y, s], i) => <span key={name} className={`jn-head${i < 7 ? " in" : ""}`} data-head={i} style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, zIndex: Math.round(y / 10) }} aria-hidden><ToonFace name={name} said={i % 4 === 0 ? "..." : i % 4 === 1 ? "Hey!" : i % 4 === 2 ? "..." : "what?"} dir={x < 50 ? 1 : -1} /></span>)}
              <span className="jn-squeeze" data-lf="me" style={toonVars(mascot)} aria-hidden><HeroBust m={mascot} u={u} shocked /></span>
            </div>
            <i className="jn-leaf a" data-lf="da" aria-hidden /><i className="jn-leaf b" data-lf="db" aria-hidden />
            <i className="jn-panel a" aria-hidden /><i className="jn-panel b" aria-hidden />
          </div>
        </div>
        <i className="jn-edge" aria-hidden />
      </div>
    </>;
  }

  const more = hasMore(it, l) || ticks.length > 0, dr = dressOld(it.card.dress?.[look]); // the colours, lettering and movement the owner changed on it
  return (
    <div className={`card pj lfc jnc jn-${look}${n ? "" : " no-pic"}${turned && more ? " lf-over" : ""}${dr.cls}`} style={dr.vars as React.CSSProperties} data-still={dr.still ? "" : undefined}>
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
            <Buttons press={v("press")} stop={look === "busdoor" || look === "freefall" ? v("a1") : undefined} story={v("q2")} pics={pics} zoom={zoom} more={more} edit={edit} p={p} />
          </div>
          {more && <Back it={it} l={l} edit={edit} p={p} list={ticks.length ? <TickList ticks={ticks} attrs={p("ticks")} /> : null} />}
        </div>
      </Box>
    </div>
  );
}
