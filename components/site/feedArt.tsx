import { headParts } from "./mascotPeek";
import { CURL_BACK, CURL_FRONT, circles, type C3 } from "./mascotCurls";
import type { MascotSettings } from "@/lib/mascot";

/**
 * The drawings of G5's drawn cards (FeedCard.tsx, FeedPoll.tsx): original comic art with thick ink lines. Every scene is drawn in a box of 300 by 170 that always
 * shows whole (`meet`); its sky, ground and walls run far past the edges, so a wide, tall or low card gets more of them instead of a cut drawing.
 * Mini Shourobh is drawn from his own settings, with the same shapes as on the site (mascotPeek.ts).
 */
const BOX = { viewBox: "0 0 300 170", preserveAspectRatio: "xMidYMax meet", "aria-hidden": true, focusable: false } as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** his head's shapes, in the rig's own coordinates (240 by 310) */
const headOf = (m: MascotSettings, u: string, shocked = false) => { const h = headParts({ ...m, hat: "none" }, u, { shocked }); return `<defs>${h.defs}</defs>${h.shapes}`; };
const NECK = <><path className="zo zsk" d="M107 134H133V158Q120 164 107 158Z" /><path className="zsd" d="M107 144Q120 154 133 144V150Q120 160 107 150Z" /></>;
const SHIRT = "M84 156C92 150 100 148 108 148Q120 153 132 148C140 148 148 150 156 156C161 182 161 206 161 240H79C79 206 79 182 84 156Z";

/** his head alone, to put anywhere */
export const HeroHead = ({ m, u, shocked, className = "" }: { m: MascotSettings; u: string; shocked?: boolean; className?: string }) => (
  <svg className={`mz-svg fd-face ${className}`} viewBox="62 22 116 134" aria-hidden focusable={false} dangerouslySetInnerHTML={{ __html: headOf(m, u, shocked) }} />
);

/** him down to the chest, for a panel of the comic strip (tplFeed.tsx) */
export const HeroBust = ({ m, u, shocked }: { m: MascotSettings; u: string; shocked?: boolean }) => (
  <svg className="mz-svg" viewBox="67 24 106 146" aria-hidden focusable={false}><path className="zo" fill="var(--mz-shirt)" d={SHIRT} />{NECK}<g dangerouslySetInnerHTML={{ __html: headOf(m, u, shocked) }} /></svg>
);

/** him standing, head to shoes, for a door frame and a mountain (tplGrowth.tsx) */
export const HeroStand = ({ m, u }: { m: MascotSettings; u: string }) => (
  <svg className="mz-svg" viewBox="62 22 116 292" aria-hidden focusable={false}>
    <path className="zo" fill="#33486e" d="M87 232H120L118 298H92Z" /><path className="zo" fill="#33486e" d="M120 232H153L148 298H122Z" />
    <path className="zo" fill="#f4efe4" d="M92 295H118V309Q118 312.500 114 312.500H81Q77 312 78.500 306Q81 298 92 295Z" /><path className="zo" fill="#f4efe4" d="M148 295H122V309Q122 312.500 126 312.500H159Q163 312 161.500 306Q159 298 148 295Z" />
    <path className="zo" fill="var(--mz-shirt)" d={SHIRT} />
    {[1, -1].map((s) => <g key={s} transform={s < 0 ? "matrix(-1 0 0 1 240 0)" : undefined}><path d="M88 166Q73 190 76 216" fill="none" stroke="var(--mz-ink)" strokeWidth="16" strokeLinecap="round" /><path d="M88 166Q73 190 76 216" fill="none" stroke="var(--mz-skin)" strokeWidth="11.500" strokeLinecap="round" /><path d="M89 164Q80 177 77 192" fill="none" stroke="var(--mz-ink)" strokeWidth="22" strokeLinecap="round" /><path d="M89 164Q80 177 77 192" fill="none" stroke="var(--mz-shirt)" strokeWidth="17.500" strokeLinecap="round" /></g>)}
    {NECK}<g dangerouslySetInnerHTML={{ __html: headOf(m, u) }} />
  </svg>
);

/** him in the air, arms up and legs apart, for the bucket list's fall (fallArt.tsx) */
export const HeroFall = ({ m, u }: { m: MascotSettings; u: string }) => (
  <svg className="mz-svg" viewBox="14 10 212 298" aria-hidden focusable={false}>
    {[1, -1].map((s) => <g key={s} transform={s < 0 ? "matrix(-1 0 0 1 240 0)" : undefined}>
      <path className="zo" fill="#f4efe4" d="M66 272Q50 262 42 274Q34 288 44 298Q56 302 62 292Z" /><path d="M102 236Q94 262 68 280" fill="none" stroke="var(--mz-ink)" strokeWidth="33" strokeLinecap="butt" /><path d="M102 232Q94 262 70 278.500" fill="none" stroke="#33486e" strokeWidth="27.500" strokeLinecap="butt" />
    </g>)}
    <path className="zo" fill="#33486e" d="M86 226H154L150 250Q120 262 90 250Z" />
    {[1, -1].map((s) => <g key={s} transform={s < 0 ? "matrix(-1 0 0 1 240 0)" : undefined}><path d="M92 168Q44 184 34 132" fill="none" stroke="var(--mz-ink)" strokeWidth="17" strokeLinecap="round" /><path d="M92 168Q44 184 34 132" fill="none" stroke="var(--mz-skin)" strokeWidth="12" strokeLinecap="round" /><circle className="zo zsk" cx="33" cy="126" r="11" /><path d="M94 166Q76 176 60 172" fill="none" stroke="var(--mz-ink)" strokeWidth="23" strokeLinecap="round" /><path d="M94 166Q76 176 60 172" fill="none" stroke="var(--mz-shirt)" strokeWidth="18" strokeLinecap="round" /></g>)}
    <path className="zo" fill="var(--mz-shirt)" d={SHIRT} />{NECK}<g dangerouslySetInnerHTML={{ __html: headOf(m, u) }} />
  </svg>
);

/** in a cape with a dhol: the hero of a film cut to a song */
export const DholHero = ({ m, u }: { m: MascotSettings; u: string }) => (
  <span className="fd-dhol">
    <svg className="mz-svg" viewBox="8 18 224 214" aria-hidden focusable={false}>
      <path className="zo" fill="#e3262e" d="M88 152Q120 142 152 152L226 238Q200 222 178 238Q150 222 120 238Q92 222 62 238Q40 222 14 238Z" />
      <path d="M96 160Q70 198 50 228M144 160Q170 198 190 228" stroke="#9d1219" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path className="zo" fill="var(--mz-shirt)" d={SHIRT} />
      {NECK}
      <path className="zo" fill="#ffd23f" d="M120 161L141 168Q142 188 120 199Q98 188 99 168Z" /><text x="120" y="187" textAnchor="middle" fontSize="20" fontWeight="700" fill="#17110d">শ</text>
      <g dangerouslySetInnerHTML={{ __html: headOf(m, u) }} />
      <path d="M90 166C66 176 46 190 46 212M150 166C174 176 194 190 194 212" fill="none" stroke="#24160f" strokeWidth="24" strokeLinecap="round" />
      <path d="M90 166C66 176 46 190 46 212M150 166C174 176 194 190 194 212" fill="none" stroke="var(--mz-shirt)" strokeWidth="19" strokeLinecap="round" />
      <rect className="zo" x="62" y="199" width="116" height="46" rx="17" fill="#c9722a" /><path d="M71 203L85 240L99 203L113 240L127 203L141 240L155 203L169 240" stroke="#ffe7b8" strokeWidth="2.8" fill="none" strokeLinejoin="round" />
      <ellipse className="zo" cx="62" cy="222" rx="9" ry="22" fill="#f6e6c6" /><ellipse className="zo" cx="178" cy="222" rx="9" ry="22" fill="#f6e6c6" />
    </svg>
    <svg className="mz-svg fd-hands" viewBox="8 18 224 214" aria-hidden focusable={false}><circle className="zo zsk" cx="49" cy="214" r="12" /><circle className="zo zsk" cx="191" cy="214" r="12" /></svg>
  </span>
);

const ROBOT = (
  <g>
    <path className="fd-o" fill="#8ea1b6" d="M6 190V136Q8 104 42 98H76Q108 104 110 134V190Z" /><path className="fd-o" fill="#5d7088" d="M46 84H74V102H46Z" />
    <rect className="fd-o" x="26" y="30" width="68" height="58" rx="13" fill="#c6d2df" /><path d="M34 38Q60 32 86 38" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
    <rect className="fd-o" x="34" y="43" width="52" height="22" rx="9" fill="#14202d" /><g className="fd-reye"><circle cx="49" cy="54" r="6" fill="#35e0ff" /><circle cx="71" cy="54" r="6" fill="#35e0ff" /></g>
    <path className="fd-rout" d="M44 49l10 10m0-10l-10 10M66 49l10 10m0-10l-10 10" stroke="#ff6a5c" strokeWidth="3" strokeLinecap="round" />
    <path className="fd-o" fill="#14202d" d="M44 72H76V80H44Z" /><path d="M52 72V80M60 72V80M68 72V80" stroke="#c6d2df" strokeWidth="2" />
    <path className="fd-o" d="M60 30V16" fill="none" /><circle className="fd-o" cx="60" cy="12" r="6" fill="#ff4a3d" />
    <rect className="fd-o" x="17" y="48" width="9" height="20" rx="4" fill="#5d7088" /><rect className="fd-o" x="94" y="48" width="9" height="20" rx="4" fill="#5d7088" />
    <circle className="fd-o" cx="52" cy="132" r="14" fill="#14202d" /><path d="M52 132L60 123" stroke="#ff4a3d" strokeWidth="3.4" strokeLinecap="round" /><path d="M43 137a11 11 0 0 1 3-14" stroke="#35e0ff" strokeWidth="2.6" fill="none" />
    <path d="M78 122h18M78 129h18M78 136h12" stroke="#14202d" strokeWidth="3" strokeLinecap="round" />
  </g>
);
/** the robot, the table and Mini Shourobh behind it; their arms are a drawing of their own (feedArms.tsx), so they can move and shake */
export const WrestleBack = ({ m, u, shocked }: { m: MascotSettings; u: string; shocked?: boolean }) => (
  <svg className="mz-svg fd-scene" {...BOX}>
    {ROBOT}
    <g transform="translate(172 11) scale(.53)">
      <path className="zo" fill="var(--mz-shirt)" strokeWidth="4" d="M66 178C72 156 92 149 106 148Q120 153 134 148C150 149 172 158 178 182L186 320H70Z" />
      <path d="M150 170Q158 200 156 300" stroke="var(--mz-shirt-dk)" strokeWidth="5" fill="none" />{NECK}
      <g dangerouslySetInnerHTML={{ __html: headOf(m, u, shocked) }} />
    </g>
    <path className="fd-o" fill="#c47a3a" d="M-500 146H800V164H-500Z" /><path className="fd-o" fill="#8a4b22" d="M-500 163H800V420H-500Z" />
    <path d="M-500 152H800" stroke="#e8a765" strokeWidth="3" opacity=".8" /><path d="M-40 176H70M110 184H240M250 172H360" stroke="#5f2f12" strokeWidth="3" strokeLinecap="round" opacity=".6" />
  </svg>
);
/** a crowd in one colour; two of these lie over each other and the line between them moves */
export const Crowd = ({ u, a, b }: { u: string; a: string; b: string }) => {
  const skin = ["#c58a62", "#8a5535", "#e0aa80", "#6d422a"], fan = (x: number, y: number, i: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
      {i % 3 === 0 && <path d="M-9 16L-14 -4M9 16L15 -5" stroke="#17110d" strokeWidth="8" strokeLinecap="round" />}{i % 3 === 0 && <path d="M-9 16L-14 -4M9 16L15 -5" stroke={skin[i % 4]} strokeWidth="4.6" strokeLinecap="round" />}
      <path d="M-12 32V16Q-11 8 0 8Q11 8 12 16V32Z" fill={i % 2 ? a : b} stroke="#17110d" strokeWidth="2" />{i % 2 === 0 && <path d="M-4 9V32M5 9V32" stroke={a} strokeWidth="4" />}
      <circle r="8.5" fill={skin[i % 4]} stroke="#17110d" strokeWidth="2" /><path d="M-8.5 -1Q-8 -11 0 -10.5Q8 -11 8.5 -1Q4 -6 0 -5Q-5 -6 -8.5 -1Z" fill="#1d1310" />
      {i % 4 === 1 ? <ellipse cy="4" rx="3" ry="3.4" fill="#4a1512" /> : <path d="M-3 3.5Q0 6 3 3.5" stroke="#17110d" strokeWidth="1.6" fill="none" />}
    </g>
  );
  return (
    <svg className="fd-scene" {...BOX}>
      <defs><pattern id={`fdc-${u}`} width="124" height="54" patternUnits="userSpaceOnUse"><rect width="124" height="54" fill="#2a1d18" />{[0, 1, 2, 3].map((i) => fan(16 + i * 31, 12, i))}{[0, 1, 2, 3, 4].map((i) => fan(i * 31, 39, i + 1))}</pattern></defs>
      <rect x="-500" y="-300" width="1300" height="800" fill={`url(#fdc-${u})`} />
    </svg>
  );
};

/** a flag on a pole; its cloth moves while the crowd is up */
export const Flag = ({ a, b, className }: { a: string; b: string; className: string }) => (
  <svg className={`fd-flag ${className}`} viewBox="0 0 74 96" aria-hidden><path d="M8 4V94" stroke="#17110d" strokeWidth="5" strokeLinecap="round" /><g className="fd-cloth"><path className="fd-o" fill={a} d="M9 8Q26 0 42 8T70 8V48Q56 56 40 48T9 48Z" /><path d="M10 21Q26 13 42 21T69 21V34Q56 42 40 34T10 34Z" fill={b} /></g></svg>
);

const NIGHT = "M-500 170V104H-40V92H-14V104H8V78H34V66H46V78H60V104H70Z";
/** a room in Dhaka at night: window, fan, a bulb, the router on its shelf, and Mini Shourobh on the sofa with a laptop */
export const Room = ({ m, u }: { m: MascotSettings; u: string }) => (
  <svg className="mz-svg fd-scene" {...BOX}>
    <rect x="-500" y="-400" width="1300" height="548" fill="#2f9a8f" /><path d="M-500 118H800V148H-500Z" fill="#237b72" /><path d="M-500 118H800" stroke="#17110d" strokeWidth="2.6" />
    <rect x="-500" y="147" width="1300" height="300" fill="#a5512c" stroke="#17110d" strokeWidth="2.6" /><path d="M-60 158H40M120 160H210M240 156H380" stroke="#7b3818" strokeWidth="3" strokeLinecap="round" />
    <rect className="fd-o" x="14" y="26" width="78" height="66" rx="3" fill="#1b2146" /><clipPath id={`fdw-${u}`}><rect x="16" y="28" width="74" height="62" /></clipPath>
    <g clipPath={`url(#fdw-${u})`}><circle cx="74" cy="42" r="8" fill="#ffe9a8" /><path d={NIGHT} transform="translate(8 2) scale(.9)" fill="#0c1130" /><path className="fd-lit" d="M24 82h5v5h-5zM34 82h5v5h-5zM48 70h5v5h-5zM56 70h5v5h-5zM48 80h5v5h-5zM66 82h5v5h-5z" fill="#ffd25a" /></g>
    <path d="M53 26V92M14 58H92" stroke="#17110d" strokeWidth="3" /><path className="fd-o" fill="#f4e3c1" d="M8 90H98V97H8Z" />
    <path className="fd-o" fill="#8a4b22" d="M210 78H282V85H210Z" /><path className="fd-o" fill="#26252d" d="M222 62H270V78H222Z" /><path d="M230 62L224 40M262 62L268 40" stroke="#17110d" strokeWidth="4.4" strokeLinecap="round" />
    <g className="fd-leds"><circle cx="232" cy="70" r="2.8" /><circle cx="241" cy="70" r="2.8" /><circle cx="250" cy="70" r="2.8" /></g>
    <g className="fd-waves" fill="none" strokeWidth="4" strokeLinecap="round"><path d="M237 32Q246 24 255 32" /><path d="M230 23Q246 10 262 23" /></g>
    <path className="fd-o" fill="#c6372c" d="M96 170V122Q96 106 112 106H196Q212 106 212 122V170Z" /><path className="fd-o" fill="#e0503f" d="M84 170V136Q84 126 94 126T104 136V150H204V136Q204 126 214 126T224 136V170Z" />
    <g transform="translate(91 38) scale(.52)">
      <path className="zo" fill="var(--mz-shirt)" strokeWidth="4" d="M70 176C78 156 94 149 106 148Q120 153 134 148C146 149 162 156 170 176L178 232H62Z" />{NECK}<g dangerouslySetInnerHTML={{ __html: headOf(m, u) }} />
    </g>
    <path className="fd-o" fill="#c9d0da" d="M124 126H184L190 158H118Z" /><path d="M150 140h8" stroke="#6b7686" strokeWidth="4" strokeLinecap="round" /><path className="fd-o" fill="#8d97a6" d="M110 156H198V162H110Z" />
    <circle className="zo zsk" cx="117" cy="150" r="6.5" strokeWidth="2.6" /><circle className="zo zsk" cx="191" cy="150" r="6.5" strokeWidth="2.6" />
  </svg>
);
/** what's left of him with the lights off */
export const DarkEyes = () => (
  <svg className="fd-scene fd-eyes" {...BOX}><g fill="#fff" stroke="#17110d" strokeWidth="2"><ellipse cx="144.6" cy="90" rx="6.4" ry="7.4" /><ellipse cx="162.2" cy="90" rx="6.4" ry="7.4" /></g><circle cx="146" cy="91" r="3" fill="#140b07" /><circle cx="163.6" cy="91" r="3" fill="#140b07" /></svg>
);
export const Fan = () => (
  <span className="fd-fan" aria-hidden><i /><span><svg viewBox="0 0 120 120"><g fill="#f4e3c1" stroke="#17110d" strokeWidth="2.6" strokeLinejoin="round">{[0, 120, 240].map((d) => <path key={d} transform={`rotate(${d} 60 60)`} d="M56 52L50 6Q60 -2 70 6L64 52Z" />)}</g><circle cx="60" cy="60" r="13" fill="#b8792f" stroke="#17110d" strokeWidth="2.6" /></svg></span></span>
);

const BACK_CURLS: C3 = [[90, 92, 14], [106, 90, 15], [122, 94, 16], [138, 91, 15], [152, 88, 13], [86, 107, 12], [100, 110, 14], [116, 112, 15], [132, 111, 15], [148, 106, 13], [102, 125, 10], [119, 127, 11], [136, 124, 10]];
/** his back: what he looks like when he watches the sky with us */
const heroBack = (m: MascotSettings) => (m.hair === "curly"
  ? <g dangerouslySetInnerHTML={{ __html: [CURL_BACK, CURL_FRONT, BACK_CURLS].map((c) => circles(c, "zhro") + circles(c, "zhr")).join("") }} />
  : <><path className="zo zhr" d="M75 104C68 62 92 36 120 36C148 36 172 62 165 104C164 124 146 132 120 132C94 132 76 124 75 104Z" /><path className="zhi" d="M96 58Q118 44 142 54M92 78Q118 62 148 74" /></>);
const STONES: [number, number, number][] = [[47, 112, 0], [64, 108, 1], [80, 113, 2], [55, 97, 3], [72, 96, 4], [63, 84, 5], [80, 99, 6]];
const stone = (k: number) => (k % 2 ? "M-11 3L-7 -8L4 -10L11 -2L8 8L-5 9Z" : "M-10 -4L0 -10L10 -5L11 5L1 9L-9 6Z");
export const RoofBack = ({ m }: { m: MascotSettings }) => (
  <svg className="mz-svg fd-scene" {...BOX}>
    <rect x="-500" y="-600" width="1300" height="650" fill="#2a2152" /><path d="M-500 40Q-60 20 150 42T800 34V240H-500Z" fill="#6d3470" /><path d="M-500 74Q0 56 170 76T800 70V240H-500Z" fill="#c9506a" />
    <path d="M-500 101Q60 88 190 103T800 97V240H-500Z" fill="#f58a4b" /><path d="M-500 124Q40 113 200 126T800 120V240H-500Z" fill="#ffc45c" />
    <g fill="#ffe08a" opacity=".55">{range(9).map((i) => <path key={i} transform={`rotate(${-80 + i * 20} 226 124)`} d="M221 92L226 16L231 92Z" />)}</g><circle cx="226" cy="124" r="28" fill="#fff4cf" stroke="#17110d" strokeWidth="2.6" />
    <path fill="#3b2148" stroke="#17110d" strokeWidth="2.6" strokeLinejoin="round" d="M-500 230V122H-70V108H-44V122H-20V104H4V122H46V112a17 17 0 0 1 34 0V122H78V72h2l5 -16 5 16h2V122H188V108H206V100h14V108H232V128H262V104H286V96H300V104H316V126H352V112H800V230Z" />
    <path d="M85 46a5 5 0 1 0 4.6 7a4.2 4.2 0 0 1-4.6-7z" fill="#ffd25a" /><path d="M-10 112h5v5h-5zM268 112h5v5h-5zM276 112h5v5h-5zM196 116h4v4h-4zM304 112h4v5h-4z" fill="#ffd25a" />
    <path className="fd-o" fill="#241a3d" d="M-500 148H800V420H-500Z" /><path d="M-500 148H800V156H-500Z" fill="#46345f" stroke="#17110d" strokeWidth="2.6" />
    <g transform="translate(6 88)"><path className="fd-o" fill="#6a3c1e" d="M8 40V62M58 40V62" /><rect className="fd-o" x="2" y="8" width="62" height="40" rx="2" fill="#9c5a2b" /><path className="fd-o" fill="#c22a1e" d="M-4 10L33 -6L70 10Z" />
      <g fill="#17110d"><path d="M10 26v-5a7 7 0 0 1 14 0v5zM27 26v-5a7 7 0 0 1 14 0v5zM44 26v-5a7 7 0 0 1 14 0v5zM10 44v-5a7 7 0 0 1 14 0v5zM27 44v-5a7 7 0 0 1 14 0v5zM44 44v-5a7 7 0 0 1 14 0v5z" /></g>
      <circle cx="17" cy="22" r="4" fill="#fff" /><circle cx="51" cy="41" r="4" fill="#fff" /><circle cx="35" cy="40" r="4" fill="#e6e2f2" /></g>
    <g transform="translate(92 11.9) scale(.46)"><g className="fd-him">
      <g className="zo" fill="var(--mz-jeans, #8fb3dc)" strokeWidth="6"><path d="M94 226H120V292H94ZM120 226H146V292H120Z" /></g><path className="zo" fill="#fbfbf8" strokeWidth="6" d="M88 288H119V302H88ZM121 288H152V302H121Z" />
      <path d="M150 168C180 160 196 134 200 104" stroke="#24160f" strokeWidth="29" fill="none" strokeLinecap="round" /><path d="M150 168C180 160 196 134 200 104" stroke="var(--mz-shirt)" strokeWidth="20" fill="none" strokeLinecap="round" /><circle className="zo zsk" cx="201" cy="94" r="14" strokeWidth="6" />
      <path className="zo" fill="var(--mz-shirt)" strokeWidth="6" d="M80 160C92 150 104 148 110 148H130C138 148 150 150 160 160C166 186 164 212 160 236H80C76 212 74 186 80 160Z" /><path d="M120 154V234" stroke="var(--mz-shirt-dk)" strokeWidth="5" />
      <path className="zo zsk" strokeWidth="6" d="M106 130H134V152H106Z" /><ellipse className="zo zsk" cx="75" cy="104" rx="9" ry="12" strokeWidth="5" /><ellipse className="zo zsk" cx="165" cy="104" rx="9" ry="12" strokeWidth="5" />{heroBack(m)}
      <path d="M86 168C58 176 40 172 40 142" stroke="#24160f" strokeWidth="29" fill="none" strokeLinecap="round" /><path d="M86 168C58 176 40 172 40 142" stroke="var(--mz-shirt)" strokeWidth="20" fill="none" strokeLinecap="round" />
      <g transform="translate(-24 -60) scale(1.22)">
        <g className="fd-pile">{STONES.map(([x, y, i]) => <g key={i} className="fd-stone" data-i={i} style={i > 2 ? { opacity: 0 } : undefined}><path transform={`translate(${x} ${y})`} d={stone(i)} fill={i % 2 ? "#8d8aa6" : "#75728f"} stroke="#24160f" strokeWidth="4.4" strokeLinejoin="round" /></g>)}</g>
        <path className="zo" fill="#b9782f" strokeWidth="5" d="M30 116H98L88 152Q64 160 40 152Z" /><path d="M34 128Q64 136 94 128M37 140Q64 148 91 140M48 118L54 154M64 118V156M80 118L74 154" stroke="#7c4a17" strokeWidth="3.4" fill="none" />
      </g><circle className="zo zsk" cx="42" cy="134" r="13" strokeWidth="6" />
    </g></g>
  </svg>
);
/** a white pigeon; the wing is a part of its own */
export const Pigeon = () => (
  <svg viewBox="-4 -16 52 46" aria-hidden><path d="M2 20L-3 27L10 23Z" fill="#fff" stroke="#17110d" strokeWidth="2.2" strokeLinejoin="round" /><path d="M2 21Q8 9 22 11L31 6Q37 5 39 11L45 13L39 16Q36 23 24 24Q12 26 2 21Z" fill="#fff" stroke="#17110d" strokeWidth="2.4" strokeLinejoin="round" /><circle cx="35" cy="10.5" r="1.5" fill="#17110d" /><path className="fd-wing" d="M13 14Q6 -8 22 -14Q30 0 26 13Z" fill="#eef0fb" stroke="#17110d" strokeWidth="2.4" strokeLinejoin="round" /></svg>
);

/* ---------- a village road, in layers that pass at their own speed ---------- */
export const RoadSky = () => (
  <svg className="fd-scene" {...BOX}><rect x="-500" y="-600" width="1300" height="1000" fill="#0f1a3c" /><path d="M-500 96Q40 74 180 92T800 88V300H-500Z" fill="#1a2a58" />
    <g fill="#fff6d0">{range(30).map((i) => <circle key={i} cx={-120 + ((i * 97) % 540)} cy={-90 + ((i * 53) % 176)} r={i % 4 ? 1.1 : 2} />)}</g><path d="M262 6a20 20 0 1 0 14 34a16 16 0 1 1-14-34z" fill="#fff1bf" stroke="#17110d" strokeWidth="2.2" /></svg>
);
export const RoadDawn = () => (
  <svg className="fd-scene" {...BOX}><rect x="-500" y="-600" width="1300" height="660" fill="#e9765a" /><path d="M-500 28Q-20 8 150 30T800 22V300H-500Z" fill="#f79a56" /><path d="M-500 68Q20 52 190 70T800 62V300H-500Z" fill="#ffc666" /><path d="M-500 100Q60 88 210 102T800 96V300H-500Z" fill="#ffe49a" /></svg>
);
export const RoadSun = () => <svg className="fd-scene" {...BOX}><g fill="#fff3c4" opacity=".6">{range(9).map((i) => <path key={i} transform={`rotate(${-80 + i * 20} 214 112)`} d="M209 78L214 14L219 78Z" />)}</g><circle cx="214" cy="112" r="28" fill="#fff8dd" stroke="#17110d" strokeWidth="2.6" /></svg>;
const palm = (x: number, y: number, s: number, i: number) => <g key={`p${i}`} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0Q6 -34 2 -66" stroke="#0a1126" strokeWidth="6" fill="none" strokeLinecap="round" />{[-64, -30, 0, 34, 68, 104].map((a) => <path key={a} transform={`translate(2 -66) rotate(${a - 20})`} d="M0 0Q14 -14 34 -4Q18 -4 0 0Z" fill="#0a1126" />)}</g>;
const hut = (x: number, i: number) => <g key={`h${i}`} transform={`translate(${x} 128)`}><path d="M0 0V-20H44V0Z" fill="#141c3c" stroke="#0a1126" strokeWidth="2.4" /><path d="M-8 -18L22 -40L52 -18Z" fill="#0a1126" /><path d="M16 0V-13H28V0Z" fill="#ffc24a" /></g>;
export const RoadFar = () => (
  <svg className="fd-scene" {...BOX}><path d={`M-500 200V124${range(34).map((i) => `Q${-480 + i * 50} ${112 - ((i * 7) % 5) * 3} ${-450 + i * 50} 124`).join("")}V200Z`} fill="#111b3d" />{[-60, 70, 214, 330, 470, 640, 790, 930].map((x, i) => (i % 3 === 1 ? hut(x, i) : palm(x, 130, 0.72 + ((i * 3) % 4) * 0.12, i)))}</svg>
);
export const RoadNear = () => (
  <svg className="fd-scene" {...BOX}><path d="M-500 126H2200V420H-500Z" fill="#1c2f2a" stroke="#17110d" strokeWidth="2.6" /><path d="M-500 142H2200V420H-500Z" fill="#8c6a44" stroke="#17110d" strokeWidth="2.6" />
    <g stroke="#6d5030" strokeWidth="3" strokeLinecap="round">{range(26).map((i) => <path key={i} d={`M${-200 + i * 78} ${152 + (i % 3) * 7}h${20 + (i % 4) * 9}`} />)}</g>
    <g stroke="#2f5a3a" strokeWidth="3.4" strokeLinecap="round" fill="none">{range(44).map((i) => { const x = -240 + i * 46; return <path key={i} d={`M${x} 142q-3 -9 -8 -12M${x + 2} 142v-14M${x + 4} 142q3 -9 8 -12`} />; })}</g></svg>
);
/** someone walking alone, from the side: a shawl, a stick, curls */
export const Walker = () => (
  <svg className="fd-walker" viewBox="0 0 84 128" aria-hidden>
    <g className="fd-leg b"><path className="fd-o" fill="#cfc6b2" d="M33 80H44L43 114H33Z" /><path className="fd-o" fill="#3a2416" d="M31 112H46Q53 114 52 120H31Z" /></g>
    <g className="fd-leg a"><path className="fd-o" fill="#f1ead9" d="M34 80H46L44 114H34Z" /><path className="fd-o" fill="#52331d" d="M32 112H47Q54 114 53 120H32Z" /></g>
    <path className="fd-o" fill="#f1ead9" d="M28 66H50L52 92H27Z" />
    <g className="fd-stick"><path d="M66 50L74 121" stroke="#17110d" strokeWidth="5.4" strokeLinecap="round" /><path d="M66 50L74 121" stroke="#9a6a34" strokeWidth="2.4" strokeLinecap="round" /></g>
    <path className="fd-o" fill="#8e2f3c" d="M25 40Q36 31 51 39Q60 46 66 54L60 62L52 58L54 86Q38 94 22 86Q18 60 25 40Z" /><path d="M30 44Q26 64 29 86M41 46Q50 54 60 58M40 60Q42 76 40 88" stroke="#5c1822" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <circle cx="64" cy="56" r="5" fill="#a36b45" stroke="#17110d" strokeWidth="2.4" />
    <path d="M33 34H46V44H33Z" fill="#a36b45" stroke="#17110d" strokeWidth="2.4" /><path d="M26 22Q26 6 41 6Q54 7 54 18L59 25L54 27V34Q50 40 40 39Q27 36 26 22Z" fill="#c58a62" stroke="#17110d" strokeWidth="2.6" strokeLinejoin="round" /><path d="M54 29V35Q49 42 38 40Q34 34 36 28Q44 33 54 29Z" fill="#3b2217" />
    <circle cx="49" cy="19" r="1.9" fill="#17110d" /><g fill="#1d1310">{[[25, 20, 7], [24, 11, 7.5], [32, 5, 8], [41, 3.5, 8], [49, 7, 6.5], [30, 14, 7]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
  </svg>
);

/* ---------- outside a bus window on a winter morning ---------- */
export const Street = () => (
  <svg className="fd-street" viewBox="0 0 300 190" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <rect width="300" height="190" fill="#bcd0d6" /><circle cx="232" cy="46" r="22" fill="#ffd27a" /><circle cx="232" cy="46" r="32" fill="#ffd27a" opacity=".35" />
    <path d="M0 122V62H34V48H66V74H92V36H130V70H156V56H186V84H214V60H252V78H300V122Z" fill="#93aab2" /><path d="M100 46h8v8h-8zM114 46h8v8h-8zM100 60h8v8h-8zM10 72h8v8h-8zM40 58h8v8h-8zM222 70h8v8h-8z" fill="#dbe7ea" />
    <path d="M150 122V18M136 28H166M138 38H164" stroke="#4d6068" strokeWidth="5" strokeLinecap="round" /><path d="M0 34Q80 58 138 28Q220 60 300 30M0 44Q80 68 140 38Q220 72 300 42M0 40Q90 74 162 30" stroke="#4d6068" strokeWidth="1.8" fill="none" />
    <rect y="120" width="300" height="70" fill="#8b8f8c" /><path d="M0 120H300" stroke="#17110d" strokeWidth="2.6" /><path d="M0 168H60M90 168H150M180 168H240M270 168H300" stroke="#e9e3cf" strokeWidth="4" />
    <g stroke="#17110d" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M18 146V82M104 146V82" /><path d="M8 84L20 62H102L114 84Z" fill="#d2342a" /><path d="M8 84Q17 94 26 84Q35 94 44 84Q53 94 62 84Q71 94 80 84Q89 94 98 84Q106 94 114 84" fill="#ffd23f" />
      <path d="M12 112H110V146H12Z" fill="#8a4f24" /><path d="M12 124H110" /><path d="M24 112V100Q24 96 30 96H38Q44 96 44 100V112Z" fill="#dfe6e8" /><path d="M44 102Q52 100 52 94" fill="none" /><path d="M30 96a5 5 0 0 1 8 0" fill="none" />
      <path d="M60 112V102H67V112ZM71 112V102H78V112ZM82 112V102H89V112Z" fill="#e7a24a" /><path d="M118 150V122Q118 104 132 104T146 122V150Z" fill="#2f5f46" /><path d="M120 126Q132 134 146 124" fill="none" /><circle cx="132" cy="95" r="9" fill="#a36b45" /><path d="M122 92Q124 82 133 83T142 92Q132 88 122 92Z" fill="#7a2530" /><path d="M126 103Q132 109 140 102L142 108Q132 114 124 108Z" fill="#7a2530" /><path d="M144 122L152 118" /><path d="M150 112H158V120H150Z" fill="#f4e7cf" />
    </g>
    <g className="fd-steam" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85"><path d="M52 90Q46 82 53 75T52 60" /><path d="M154 106Q149 100 155 95T154 85" /></g>
    <g stroke="#17110d" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="214" cy="152" r="15" fill="none" /><circle cx="272" cy="152" r="15" fill="none" /><path d="M214 137V167M199 152H229M203 141L225 163M225 141L203 163M272 137V167M257 152H287M261 141L283 163M283 141L261 163" strokeWidth="1.4" />
      <path d="M206 142V118Q206 92 232 92Q240 92 240 104L236 142Z" fill="#d3307c" /><path d="M208 118Q220 124 238 116M210 106Q222 112 240 104" stroke="#ffd23f" fill="none" /><path d="M204 142H242V150H204Z" fill="#1f8a63" /><path d="M242 146H272L262 122H250" fill="none" /><path d="M250 122H268" />
      <path d="M244 142V122Q244 112 253 112T262 122L264 134L272 150" fill="#33507c" /><circle cx="254" cy="103" r="8.5" fill="#8a5535" /><path d="M245 101Q246 92 254 92T263 100Z" fill="#17110d" /><path d="M247 110Q254 116 262 109" stroke="#e08a3c" strokeWidth="5" fill="none" />
    </g>
  </svg>
);

/* ---------- a cassette ---------- */
export const CassetteBody = () => (
  <svg className="fd-cbody" viewBox="0 0 280 178" aria-hidden>
    <rect x="3" y="3" width="274" height="172" rx="13" fill="#23202b" stroke="#17110d" strokeWidth="5" /><path d="M14 10H266" stroke="#4b4659" strokeWidth="4" strokeLinecap="round" />
    <rect x="19" y="17" width="242" height="112" rx="7" fill="#fbeed3" stroke="#17110d" strokeWidth="3.4" /><path d="M21 104H259V127H21Z" fill="#e2432f" /><path d="M21 104H259V110H21Z" fill="#ffb52e" /><path d="M21 110H259V116H21Z" fill="#f27b2a" />
    <path d="M32 40H248M32 58H248" stroke="#c9b58c" strokeWidth="1.6" /><rect x="68" y="63" width="144" height="46" rx="23" fill="#17110d" stroke="#17110d" strokeWidth="4" />
    <path d="M58 174L70 141H210L222 174Z" fill="#35303f" stroke="#17110d" strokeWidth="3.4" strokeLinejoin="round" /><g fill="#0c0a10"><circle cx="92" cy="160" r="6" /><circle cx="188" cy="160" r="6" /><rect x="116" y="155" width="10" height="10" rx="2" /><rect x="154" y="155" width="10" height="10" rx="2" /></g>
    <g fill="#8d879c" stroke="#17110d" strokeWidth="2"><circle cx="13" cy="14" r="5" /><circle cx="267" cy="14" r="5" /><circle cx="13" cy="164" r="5" /><circle cx="267" cy="164" r="5" /></g>
  </svg>
);
export const Reel = () => <svg viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="17" fill="#f7f3ea" stroke="#17110d" strokeWidth="3" /><circle cx="20" cy="20" r="9.6" fill="#17110d" /><g fill="#f7f3ea">{range(6).map((i) => <rect key={i} x="18.2" y="9" width="3.6" height="6" transform={`rotate(${i * 60} 20 20)`} />)}</g></svg>;
export const Pencil = () => (
  <svg viewBox="0 0 150 34" aria-hidden><g stroke="#17110d" strokeWidth="3" strokeLinejoin="round"><path d="M4 17L26 6H128V28H26Z" fill="#ffc62e" /><path d="M4 17L26 6V28Z" fill="#f3d6a6" /><path d="M4 17L12 13V21Z" fill="#17110d" /><path d="M118 6H130V28H118Z" fill="#b9c2cc" /><path d="M130 6H140Q147 6 147 17T140 28H130Z" fill="#ee6a76" /></g><path d="M28 13H116M28 21H116" stroke="#d98f12" strokeWidth="2" /></svg>
);

/* ---------- paper ---------- */
export const PaperBall = ({ k = 0 }: { k?: number }) => (
  <svg viewBox="0 0 48 48" aria-hidden style={{ transform: `rotate(${k * 67}deg)` }}><path d="M10 12L20 4L31 6L41 13L45 25L39 37L28 44L15 42L5 33L4 20Z" fill="#fdf8ea" stroke="#17110d" strokeWidth="2.8" strokeLinejoin="round" /><path d="M10 12L19 17L31 6M19 17L16 29L4 20M16 29L28 27L41 13M28 27L39 37M28 27L25 38L15 42M16 29L15 42M19 17L28 27" fill="none" stroke="#8c8064" strokeWidth="1.9" strokeLinejoin="round" /><path d="M31 6L41 13L28 27L19 17Z" fill="#fff" opacity=".8" /></svg>
);
export const BinBack = () => <svg className="fd-binb" viewBox="0 0 92 104" aria-hidden><ellipse cx="46" cy="14" rx="40" ry="10" fill="#1d2a3a" stroke="#17110d" strokeWidth="3.4" /></svg>;
export const BinFront = () => <svg className="fd-binf" viewBox="0 0 92 104" aria-hidden><path d="M6 14L18 98Q46 106 74 98L86 14Q46 34 6 14Z" fill="#3c4f66" fillOpacity=".72" stroke="#17110d" strokeWidth="3.4" strokeLinejoin="round" /><path d="M20 21L30 101M34 24L40 102M48 24L48 103M62 24L56 102M74 21L64 101M10 40Q46 58 82 40M13 62Q46 78 79 62M16 82Q46 96 76 82" stroke="#17110d" strokeWidth="2" fill="none" /><path d="M6 14Q46 34 86 14" stroke="#8ea6c2" strokeWidth="4" fill="none" /></svg>;

/* ---------- a pinball table inside a head ---------- */
/** where its bumpers are and how big, for 1 to 6 words, in the table's own 300 by 236 */
export const BUMPERS: Record<number, [number, number, number][]> = {
  1: [[150, 104, 34]], 2: [[112, 100, 31], [188, 100, 31]], 3: [[150, 74, 29], [104, 126, 29], [196, 126, 29]], 4: [[110, 78, 28], [190, 78, 28], [104, 140, 27], [196, 140, 27]],
  5: [[104, 78, 27], [196, 78, 27], [150, 112, 27], [92, 144, 25], [208, 144, 25]], 6: [[96, 76, 26], [150, 66, 26], [204, 76, 26], [84, 134, 25], [150, 126, 27], [216, 134, 25]],
};
export const HeadTable = ({ m, words, title }: { m: MascotSettings; words: string[]; title?: React.SVGProps<SVGGElement> }) => {
  const at = BUMPERS[words.length] ?? [], cols = ["#ff4f8b", "#31d3ff", "#ffc93c", "#8dff5a", "#ff7a3c", "#c58bff"];
  return (
    <svg className="mz-svg fd-ptable" viewBox="0 0 300 236" preserveAspectRatio="xMidYMid meet" aria-hidden>
      {m.hair === "curly"
        ? <g fill="var(--mz-hair)" stroke="#17110d" strokeWidth="6">{([[62, 58, 22], [84, 34, 24], [114, 20, 25], [150, 15, 27], [186, 20, 25], [216, 34, 24], [238, 58, 22]] as C3).map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
        : <path fill="var(--mz-hair)" stroke="#17110d" strokeWidth="6" d="M46 92Q36 4 150 0Q264 4 254 92Z" />}
      <ellipse cx="38" cy="126" rx="17" ry="24" fill="var(--mz-skin)" stroke="#17110d" strokeWidth="5" /><ellipse cx="262" cy="126" rx="17" ry="24" fill="var(--mz-skin)" stroke="#17110d" strokeWidth="5" />
      <path d="M150 20C218 20 254 58 254 112C254 176 214 230 150 230S46 176 46 112C46 58 82 20 150 20Z" fill="var(--mz-skin)" stroke="#17110d" strokeWidth="6" />
      <path d="M150 34C208 34 240 66 240 112C240 166 206 216 150 216S60 166 60 112C60 66 92 34 150 34Z" fill="#1b0f33" stroke="#17110d" strokeWidth="4" />
      <g fill="none" stroke="#3b2468" strokeWidth="3"><path d="M150 44C202 44 230 72 230 112" /><path d="M150 44C98 44 70 72 70 112" /><path d="M82 172Q150 214 218 172" /></g><g fill="#6a48b8">{range(12).map((i) => <circle key={i} cx={(150 + 82 * Math.cos((i * Math.PI) / 6)).toFixed(1)} cy={(124 + 82 * Math.sin((i * Math.PI) / 6)).toFixed(1)} r="2.4" />)}</g>
      <g {...title}>
        {at.map(([x, y, r], i) => { const n = Array.from(words[i]).length, f = Math.min(15, (r * 2 - 5) / (n * 0.5)); return (
          <g key={i} className="fd-bump" data-i={i} style={{ transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r={r} fill={cols[i % 6]} stroke="#17110d" strokeWidth="4" /><circle cx={x} cy={y} r={r - 6} fill="none" stroke="#fff" strokeWidth="2" opacity=".55" /><text x={x} y={y + f * 0.36} textAnchor="middle" fontSize={f.toFixed(1)} fill="#17110d">{words[i]}</text></g>
        ); })}
      </g>
      <g stroke="#17110d" strokeWidth="3.4" strokeLinejoin="round"><path className="fd-flip l" d="M98 184Q98 176 106 176L138 194Q142 200 136 201L104 193Q98 191 98 184Z" fill="#ffc93c" /><path className="fd-flip r" d="M202 184Q202 176 194 176L162 194Q158 200 164 201L196 193Q202 191 202 184Z" fill="#ffc93c" /></g>
    </svg>
  );
};
