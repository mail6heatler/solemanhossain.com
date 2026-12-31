import type { ScrapMotif } from "@/lib/scrapItem";
import type { PartAttrs } from "./cardParts";

/**
 * The drawings on Life's scrapbook pages (G7), picked by what each page is about (`scrapMotifOf` in lib/scrapItem.ts). Original drawings in one
 * style: bold dark ink over flat colours that are materials, the same in every theme, like a printed picture taped onto the page. Rugged things only
 * (the owner, 2026-12-22: "don't make it feminine, keep it masculine"): bricks and chalk, duct tape, a barbell, a time card, a tea stall, a survey map.
 * No gradients, patterns or ids, so a page can be drawn many times over.
 */
const K = "#1d1f22";
const ink = { stroke: K, strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const chalk = "#eef0e8";

/** mortar lines for a wall of bricks or blocks */
function bricks(w: number, h: number, bh: number, bw: number) {
  let d = "";
  for (let y = bh; y < h; y += bh) d += `M0 ${y}H${w}`;
  for (let r = 0; r * bh < h; r++) for (let x = r % 2 ? bw / 2 : bw; x < w; x += bw) d += `M${x} ${r * bh}v${Math.min(bh, h - r * bh)}`;
  return d;
}
/** a square grid inside a box */
function grid(x0: number, y0: number, x1: number, y1: number, step: number) {
  let d = "";
  for (let x = x0 + step; x < x1; x += step) d += `M${x} ${y0}V${y1}`;
  for (let y = y0 + step; y < y1; y += step) d += `M${x0} ${y}H${x1}`;
  return d;
}
/** points along a drooping string of lights */
function along(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n, u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1] as const;
  });
}
const steam = (xs: number[], y: number, o = 0.5) => <path d={xs.map((x) => `M${x} ${y}c-4-6 4-8 0-14`).join("")} stroke="#fff" strokeWidth="2.2" opacity={o} fill="none" strokeLinecap="round" />;

/** the campus windows still lit at the end of the day, by their place in the grid */
const LIT = new Set(["100-54", "144-38", "166-70", "122-102", "166-102", "33-82", "13-100"]);

/** a palm, drawn once and placed where it's needed */
const palm = (x: number, y: number, s: number) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0c3-16 2-28-3-40" stroke="#5a3f22" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M-3-40c-11-5-20 0-25 8 9-5 17-5 23-3-10 3-17 11-18 21 7-10 14-15 20-15-5 7-8 15-5 24 4-10 8-17 14-19 3 8 9 13 18 15-7-8-10-15-8-21 8 3 13 8 18 16-1-12-9-21-19-25 8-3 16-1 24 4-7-10-17-13-27-9z" fill="#36652f" stroke={K} strokeWidth="2" strokeLinejoin="round" />
  </g>
);

const SKY_TOWERS: [number, number, number][] = [[0, 30, 62], [28, 26, 88], [52, 38, 56], [88, 30, 78], [116, 42, 98], [156, 30, 64], [184, 56, 84]];

const SCENES: Record<ScrapMotif, React.ReactNode> = {
  // the village years: the tin-roofed house behind the trees, palms, the paddy field and the path everyone walks down
  village: <>
    <rect width="240" height="150" fill="#bcd9e8" />
    <path d="M186 30c3-3 5-3 8 0M202 22c3-3 5-3 8 0" stroke={K} strokeWidth="2" fill="none" />
    <g fill="#2f5a2c">{[6, 26, 46, 66, 150, 172, 194, 216, 236].map((x) => <circle key={x} cx={x} cy="76" r="13" />)}</g>
    <rect y="80" width="240" height="8" fill="#2f5a2c" />
    <path d="M16 62h86l-11-19H27z" fill="#8f979d" {...ink} />
    <path d="M24 58h70M29 52h58M34 47h48" stroke="#6c757b" strokeWidth="1.800" />
    <rect x="26" y="62" width="66" height="26" fill="#cbb38c" {...ink} />
    <rect x="44" y="70" width="14" height="18" fill="#6a4a2a" {...ink} strokeWidth={2} />
    <rect x="70" y="68" width="14" height="11" fill="#89a9bb" {...ink} strokeWidth={2} />
    <rect y="86" width="240" height="64" fill="#5d9a40" />
    <path d="M0 86H240" stroke={K} strokeWidth="2.500" />
    <path d="M0 98h240M0 112h240M0 128h240M0 144h240" stroke="#4a7f33" strokeWidth="2.500" />
    <path d="M52 86h22l40 64H16z" fill="#c9a86d" {...ink} />
    <path d="M36 140h60M44 124h42M52 110h28" stroke="#b08f55" strokeWidth="2" strokeLinecap="round" />
    {palm(150, 90, 1)}
    {palm(214, 86, 0.8)}
  </>,

  // para cricket: stumps chalked on a brick wall, a bat leaning on it, a tennis ball wrapped in tape, the score in tally marks
  cricket: <>
    <rect width="240" height="150" fill="#a4472f" />
    <path d={bricks(240, 110, 12, 34)} stroke="#7a3221" strokeWidth="2" />
    <rect y="110" width="240" height="40" fill="#cf9f62" />
    <path d="M0 110H240" stroke={K} strokeWidth="2.5" />
    <path d="M22 20v18M28 20v18M34 20v18M40 20v18M18 34l28-10M60 20v18M66 20v18" stroke={chalk} strokeWidth="2.6" strokeLinecap="round" opacity=".9" />
    <path d="M92 60v48M106 60v48M120 60v48M88 57h36" stroke={chalk} strokeWidth="3.4" strokeLinecap="round" opacity=".92" />
    <path d="M70 130h80" stroke={chalk} strokeWidth="2" strokeDasharray="5 4" opacity=".55" />
    <path d="M150 118c6 2 10 0 14 2M30 140c5-2 9 1 13-1" stroke="#a87a43" strokeWidth="2" strokeLinecap="round" />
    <g transform="rotate(16 190 100)">
      <rect x="181" y="20" width="9" height="40" rx="3" fill="#24262a" {...ink} />
      <path d="M182 28h7M182 36h7M182 44h7M182 52h7" stroke="#5a5e64" strokeWidth="1.5" />
      <path d="M175 60h21l-1 70q-9.500 6-19 0z" fill="#e6c387" {...ink} />
      <path d="M185.500 66v58" stroke="#c9a36a" strokeWidth="2" />
    </g>
    <ellipse cx="146" cy="139" rx="12" ry="3" fill="#000" opacity=".2" />
    <circle cx="146" cy="128" r="10" fill="#d6df4b" {...ink} />
    <path d="M136.500 125q9.500-3.500 19 0v5q-9.500-3.500-19 0z" fill="#c62828" stroke={K} strokeWidth="1.5" />
  </>,

  // college: a stack of textbooks, a pencil and a backpack on a desk, a clock and a window on the wall
  campus: <>
    <rect width="240" height="150" fill="#34495e" />
    <rect x="92" y="12" width="64" height="42" fill="#86acc6" {...ink} />
    <path d="M124 12v42M92 33h64" stroke={K} strokeWidth="2.5" />
    <circle cx="40" cy="32" r="16" fill="#f4f1e8" {...ink} />
    <path d="M40 32v-9M40 32l7 4" stroke={K} strokeWidth="2.200" strokeLinecap="round" />
    <rect y="108" width="240" height="42" fill="#8a5a2e" />
    <path d="M0 108H240" stroke={K} strokeWidth="2.5" />
    <path d="M14 124h50M100 138h60M176 124h50" stroke="#6f4622" strokeWidth="2" strokeLinecap="round" />
    <rect x="34" y="92" width="102" height="16" rx="2" fill="#2e5e3e" {...ink} /><rect x="121" y="95" width="12" height="10" fill="#efe6cf" />
    <rect x="44" y="76" width="88" height="16" rx="2" fill="#7b2d26" {...ink} /><rect x="117" y="79" width="12" height="10" fill="#efe6cf" />
    <rect x="38" y="62" width="96" height="14" rx="2" fill="#1f3a68" {...ink} /><rect x="119" y="65" width="12" height="8" fill="#efe6cf" />
    <path d="M52 100h34M60 84h26M54 69h30" stroke="#d9c79a" strokeWidth="2" strokeLinecap="round" />
    <path d="M58 128l44-7" stroke={K} strokeWidth="7.5" strokeLinecap="round" /><path d="M58 128l44-7" stroke="#e0a800" strokeWidth="4" strokeLinecap="round" />
    <path d="M164 108V64a27 27 0 0 1 54 0v44z" fill="#4b5a34" {...ink} />
    <path d="M179 41a12 10 0 0 1 24 0" fill="none" stroke={K} strokeWidth="3" />
    <rect x="173" y="76" width="36" height="26" rx="7" fill="#5d6e40" {...ink} />
    <path d="M177 84h28" stroke={K} strokeWidth="1.800" strokeDasharray="2 2" />
    <circle cx="191" cy="94" r="4" fill="#c9a227" stroke={K} strokeWidth="1.5" />
  </>,

  // the university years: the campus blocks at the end of the day with the windows still lit, the flag on the roof, the signboard, and the
  // gate everyone walks through. The place itself, so a page about the whole NSU years doesn't look like the one about its classes.
  uni: <>
    <rect width="240" height="150" fill="#43637f" />
    <rect y="96" width="240" height="54" fill="#3a586f" />
    <path d="M214 118V86" stroke="#5a3f22" strokeWidth="7" strokeLinecap="round" />
    <path d="M214 92c-17 0-25-11-18-21s10-13 18-13 14 5 18 13 0 21-18 21z" fill="#3f6b3a" {...ink} strokeWidth={2} />
    <rect x="6" y="64" width="72" height="54" fill="#bcc6cc" {...ink} />
    <path d="M6 77h72" stroke={K} strokeWidth="2" />
    {[82, 100].map((y) => [13, 33, 53].map((x) => <rect key={`l${x}-${y}`} x={x} y={y} width="14" height="11" fill={LIT.has(`${x}-${y}`) ? "#f2c75c" : "#2f4a60"} />))}
    <rect x="90" y="18" width="106" height="100" fill="#d9e1e6" {...ink} />
    <rect x="90" y="18" width="106" height="13" fill="#aeb9c0" {...ink} />
    {[38, 54, 70, 86, 102].map((y) => [100, 122, 144, 166].map((x) => <rect key={`t${x}-${y}`} x={x} y={y} width="18" height="11" fill={LIT.has(`${x}-${y}`) ? "#f2c75c" : "#2f4a60"} />))}
    <path d="M120 18V3" stroke={K} strokeWidth="3" />
    <path d="M121 5h22l-5 6 5 6h-22z" fill="#2e7d5b" {...ink} strokeWidth={2} />
    <rect x="152" y="102" width="48" height="16" rx="2" fill="#ece9dd" {...ink} strokeWidth={2} />
    <path d="M158 108h36M158 113h22" stroke="#6b6b63" strokeWidth="2" strokeLinecap="round" />
    <rect y="118" width="96" height="14" fill="#a98b60" {...ink} />
    <rect x="150" y="118" width="90" height="14" fill="#a98b60" {...ink} />
    <path d="M96 110v22M150 110v22" stroke={K} strokeWidth="4" strokeLinecap="round" />
    <path d="M98 115h50" stroke={K} strokeWidth="3" />
    <path d="M105 115v17M113 115v17M121 115v17M129 115v17M137 115v17M145 115v17" stroke={K} strokeWidth="2" />
    <rect y="132" width="240" height="18" fill="#3b4046" /><path d="M0 132H240" stroke={K} strokeWidth="2.5" />
    <path d="M8 142h18M38 142h18M68 142h18M98 142h18M128 142h18M158 142h18M188 142h18M218 142h18" stroke="#d9d2bd" strokeWidth="2.200" opacity=".75" strokeLinecap="round" />
    <g fill={K}>
      <circle cx="108" cy="115" r="3.200" /><path d="M104.500 119h7l1.500 7-2 7h-2.500l-.500-5-.500 5H105l-2-7z" />
      <circle cx="124" cy="116" r="3.200" /><path d="M120.500 120h7l1.500 7-2 6h-2.500l-.500-4.500-.500 4.500H121l-2-6z" />
      <rect x="128" y="121" width="5" height="7" rx="1.500" />
    </g>
  </>,

  // a lecture's chalkboard: an equation, a graph, someone dozing, and a paper plane that's flown off it
  class: <>
    <rect width="240" height="150" fill="#cdbf9f" />
    <rect x="12" y="8" width="216" height="112" rx="3" fill="#7a4e2a" {...ink} />
    <rect x="20" y="16" width="200" height="96" fill="#2e4a3b" />
    <path d="M30 90c30-6 60 4 90-2M140 30c20 4 40-2 70 2" stroke="#fff" strokeWidth="9" opacity=".05" strokeLinecap="round" />
    <text x="30" y="42" fill={chalk} fontFamily="'Permanent Marker', 'Segoe Print', cursive" fontSize="17">E = mc²</text>
    <path d="M34 104V60M34 104h52" stroke={chalk} strokeWidth="2" opacity=".85" />
    <path d="M37 100c14-2 22-30 46-34" stroke={chalk} strokeWidth="2" fill="none" opacity=".85" />
    <path d="M98 92c14-30 34-6 40-24s18-18 30-24" stroke={chalk} strokeWidth="2" strokeDasharray="4 4" fill="none" opacity=".8" />
    <text x="180" y="100" fill={chalk} fontFamily="'Permanent Marker', 'Segoe Print', cursive" fontSize="13" opacity=".85">z Z z</text>
    <rect x="20" y="112" width="200" height="6" fill="#5e3b1f" />
    <rect x="50" y="108" width="14" height="4" rx="1.5" fill="#f4f1e8" />
    <rect x="158" y="103" width="26" height="9" rx="1.5" fill="#3a3a3a" stroke={K} strokeWidth="1.5" /><rect x="158" y="103" width="26" height="3.5" fill="#a0703c" />
    <path d="M168 44 212 28 186 58 182 49z" fill="#f7f7f2" {...ink} strokeWidth={2} />
    <path d="M182 49 212 28" stroke={K} strokeWidth="1.5" />
    <rect y="132" width="240" height="18" fill="#8a5a2e" /><path d="M0 132H240" stroke={K} strokeWidth="2.5" />
  </>,

  // a wedding night: the house in strings of lights, and the pot of kacchi under its red cloth
  feast: <>
    <rect width="240" height="150" fill="#18202f" />
    <rect y="30" width="240" height="96" fill="#111827" />
    <rect x="22" y="50" width="30" height="36" fill="#4a3a1c" /><rect x="188" y="50" width="30" height="36" fill="#4a3a1c" />
    {([[-6, 6, 120, 44, 246, 6], [-6, 30, 120, 70, 246, 30]] as const).map(([x0, y0, cx, cy, x1, y1], s) => (
      <g key={s}>
        <path d={`M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`} stroke="#3a3a3a" strokeWidth="1.2" fill="none" />
        {along(x0, y0, cx, cy, x1, y1, 14).map(([x, y], i) => {
          const c = ["#ffd36b", "#ff8a3d", "#fff3c4"][(i + s) % 3];
          return <g key={i}><circle cx={x} cy={y + 3} r="6" fill={c} opacity=".2" /><circle cx={x} cy={y + 3} r="2.6" fill={c} /></g>;
        })}
      </g>
    ))}
    <rect y="124" width="240" height="26" fill="#2a2016" />
    <ellipse cx="120" cy="146" rx="58" ry="5" fill="#000" opacity=".35" />
    <path d="M72 144C60 124 70 100 94 96h52c24 4 34 28 22 48z" fill="#a8733b" {...ink} />
    <path d="M84 114c4-8 12-11 20-12" stroke="#d9a466" strokeWidth="3" fill="none" strokeLinecap="round" />
    <rect x="88" y="88" width="64" height="10" rx="4" fill="#7d5226" {...ink} />
    <path d="M82 90c6-24 70-24 76 0-18 6-58 6-76 0z" fill="#b3261e" {...ink} />
    <path d="M86 92l-6 12 12-6zM154 92l6 12-12-6z" fill="#b3261e" {...ink} strokeWidth={1.800} />
    <path d="M84 93c16 6 56 6 72 0" stroke="#f1eee4" strokeWidth="2.200" fill="none" />
    {steam([104, 120, 136], 64, 0.45)}
  </>,

  // a tea stall: a kettle on a clay stove, two glasses of milk tea, a jar of biscuits, bananas hanging off the tin wall
  tea: <>
    <rect width="240" height="150" fill="#7f8b8c" />
    <path d={Array.from({ length: 24 }, (_, i) => `M${i * 10 + 5} 0V104`).join("")} stroke="#6a7576" strokeWidth="3" />
    <path d={Array.from({ length: 24 }, (_, i) => `M${i * 10 + 8} 0V104`).join("")} stroke="#99a5a6" strokeWidth="1" />
    <ellipse cx="200" cy="30" rx="16" ry="9" fill="#8a5a3a" opacity=".35" /><ellipse cx="140" cy="16" rx="8" ry="5" fill="#8a5a3a" opacity=".3" />
    <path d="M36 0v12" stroke={K} strokeWidth="2" />
    <g fill="#e8c547" stroke={K} strokeWidth="2" strokeLinejoin="round">
      <path d="M36 14c-10 4-14 16-10 28 3-10 8-18 14-22z" />
      <path d="M36 14c-4 8-4 22 2 32 0-12 2-22 4-30z" />
      <path d="M36 14c4 8 10 18 8 30-2-10-6-20-10-26z" />
      <path d="M36 14c10 2 18 12 18 24-4-8-10-16-16-20z" />
    </g>
    <rect x="33" y="9" width="6" height="7" rx="2" fill="#6b4f2a" stroke={K} strokeWidth="1.5" />
    <rect y="104" width="240" height="46" fill="#6b4423" /><rect y="104" width="240" height="8" fill="#855a33" />
    <path d="M0 104H240M0 112H240" stroke={K} strokeWidth="2" />
    <path d="M46 104l6-24h60l6 24z" fill="#9c4f2c" {...ink} />
    <path d="M72 104V92a10 10 0 0 1 20 0v12z" fill="#2a1a10" {...ink} strokeWidth={2} />
    <path d="M76 104c0-6 4-8 6-12 2 4 6 6 6 12z" fill="#ff9f1c" /><path d="M79 104c0-4 2-5 3-8 1 3 3 4 3 8z" fill="#ffd23f" />
    <path d="M104 68l18-16 4 4-20 20" fill="#c3c9ce" {...ink} strokeWidth={2} />
    <path d="M58 80c-2-18 8-30 24-30s26 12 24 30z" fill="#c3c9ce" {...ink} />
    <path d="M66 54c0-20 32-20 32 0" fill="none" stroke={K} strokeWidth="3" />
    <rect x="76" y="44" width="12" height="7" rx="3" fill="#8f979d" {...ink} strokeWidth={1.800} />
    <path d="M62 74c8 4 32 4 40 0" stroke="#666d72" strokeWidth="2" fill="none" />
    {[146, 176].map((x) => (
      <g key={x}>
        <path d={`M${x} 78l4 26h14l4-26z`} fill="#ffffff" fillOpacity=".3" {...ink} strokeWidth={2} />
        <path d={`M${x + 1.6} 88l2.400 16h14l2.400-16z`} fill="#c98b4f" />
        <path d={`M${x + 1.6} 88h18.800`} stroke="#ead2ad" strokeWidth="2.5" />
      </g>
    ))}
    {steam([154, 184], 72, 0.6)}
    <rect x="206" y="70" width="28" height="34" rx="6" fill="#ffffff" fillOpacity=".25" {...ink} strokeWidth={2} />
    <rect x="204" y="64" width="32" height="8" rx="2" fill="#b3261e" {...ink} strokeWidth={2} />
    <circle cx="214" cy="93" r="5" fill="#d9a35a" /><circle cx="226" cy="86" r="5" fill="#d9a35a" /><circle cx="221" cy="98" r="5" fill="#d9a35a" />
  </>,

  // a turf at night: floodlights, the cage net, the goal and the ball
  football: <>
    <rect width="240" height="150" fill="#0f1a24" />
    {[18, 222].map((x) => <g key={x}><circle cx={x} cy="8" r="36" fill="#fff6d6" opacity=".1" /><circle cx={x} cy="8" r="14" fill="#fff6d6" opacity=".3" /></g>)}
    <path d={grid(0, 0, 240, 86, 12)} stroke="#cfd8dc" strokeWidth=".8" opacity=".14" />
    <rect y="84" width="240" height="66" fill="#2e7d32" />
    <path d="M0 96h240v14H0zM0 124h240v14H0z" fill="#38913d" />
    <path d={grid(62, 40, 178, 86, 8)} stroke="#eef2f4" strokeWidth="1" opacity=".4" />
    <path d="M62 86V40h116v46" stroke="#eef2f4" strokeWidth="4" fill="none" strokeLinejoin="round" />
    <path d="M0 102h240" stroke="#eef2f4" strokeWidth="2.5" opacity=".85" />
    <path d="M84 102a36 18 0 0 0 72 0" stroke="#eef2f4" strokeWidth="2.5" fill="none" opacity=".85" />
    <ellipse cx="120" cy="143" rx="16" ry="4" fill="#000" opacity=".3" />
    <circle cx="120" cy="126" r="16" fill="#fbfbf8" {...ink} />
    <path d="M120 119l6.500 4.700-2.500 7.600h-8l-2.500-7.600z" fill={K} />
    <path d="M120 119v-9M126.500 123.700l8.500-3M124 131.300l5 7M116 131.300l-5 7M113.500 123.700l-8.500-3" stroke={K} strokeWidth="1.800" />
  </>,

  // a concert: spotlights, the truss, speaker stacks, the mic, and the crowd's hands up
  music: <>
    <rect width="240" height="150" fill="#121319" />
    <path d="M60 0 20 116h90z" fill="#ffb347" opacity=".14" />
    <path d="M180 0 130 116h90z" fill="#9fd3ff" opacity=".12" />
    <path d="M120 0 84 116h72z" fill="#fff" opacity=".07" />
    <path d="M0 6H240M0 14H240" stroke="#5a5d66" strokeWidth="2" />
    <path d={Array.from({ length: 30 }, (_, i) => `M${i * 8} ${i % 2 ? 6 : 14}L${i * 8 + 8} ${i % 2 ? 14 : 6}`).join("")} stroke="#5a5d66" strokeWidth="1.2" />
    {[54, 114, 174].map((x) => <rect key={x} x={x} y="14" width="12" height="10" rx="2" fill="#2a2c33" stroke="#000" strokeWidth="1.5" />)}
    <rect y="104" width="240" height="14" fill="#2a2c33" /><path d="M0 104H240" stroke="#000" strokeWidth="2" />
    {[10, 190].map((x) => (
      <g key={x}>
        <rect x={x} y="54" width="40" height="50" rx="3" fill="#1b1c21" stroke="#4d5059" strokeWidth="2" />
        <circle cx={x + 20} cy="86" r="11" fill="#2b2d34" stroke="#5d606a" strokeWidth="2" /><circle cx={x + 20} cy="86" r="4" fill="#0e0f13" />
        <circle cx={x + 20} cy="64" r="5" fill="#2b2d34" stroke="#5d606a" strokeWidth="1.5" />
      </g>
    ))}
    <path d="M120 104V64M110 104h20" stroke="#9aa1a8" strokeWidth="3" strokeLinecap="round" />
    <rect x="115" y="50" width="10" height="16" rx="5" fill="#7d838a" stroke="#000" strokeWidth="1.5" />
    <path d="M46 140 38 112M142 140l8-30M206 140l-4-28" stroke="#000" strokeWidth="6" strokeLinecap="round" />
    <circle cx="37" cy="109" r="4.5" fill="#000" /><rect x="146" y="102" width="8" height="12" rx="1.5" fill="#cfe8ff" stroke="#000" strokeWidth="1.5" /><circle cx="202" cy="110" r="4.5" fill="#000" />
    <path d={`M0 150V140${[12, 34, 58, 82, 106, 130, 154, 178, 202, 226].map((x, i) => `L${x - 9} 140a10 10 0 1 1 18 0`).join("")}L240 140V150z`} fill="#000" />
  </>,

  // a night out: the moon, lit windows, a street lamp and a rickshaw parked under it
  night: <>
    <rect width="240" height="150" fill="#0f1830" />
    <circle cx="196" cy="28" r="14" fill="#f3e6b5" /><circle cx="191" cy="24" r="3" fill="#dccf9c" /><circle cx="201" cy="33" r="2" fill="#dccf9c" />
    {[[20, 14], [60, 30], [100, 10], [140, 26], [160, 8], [226, 50], [80, 46]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.300" fill="#fff" opacity=".8" />)}
    {SKY_TOWERS.map(([x, w, h], b) => (
      <g key={x}>
        <rect x={x} y={118 - h} width={w} height={h} fill="#0a1020" stroke="#26365a" strokeWidth="1.5" />
        {Array.from({ length: Math.floor((h - 10) / 12) }, (_, r) => Array.from({ length: Math.floor((w - 6) / 9) }, (_, c) => (
          <rect key={`${r}-${c}`} x={x + 5 + c * 9} y={118 - h + 6 + r * 12} width="4.5" height="6" fill={(r * 3 + c * 5 + b) % 4 === 0 ? "#ffd36b" : "#1a2542"} />
        )))}
      </g>
    ))}
    <rect y="118" width="240" height="32" fill="#1a1e27" />
    <path d="M0 136h240" stroke="#c9a227" strokeWidth="2.5" strokeDasharray="12 10" />
    <ellipse cx="61" cy="123" rx="28" ry="5" fill="#ffd36b" opacity=".14" />
    <path d="M42 118V64q0-6 8-6h10" stroke="#3a4152" strokeWidth="3" fill="none" />
    <path d="M56 56h10l-2 6h-6z" fill="#3a4152" />
    <circle cx="61" cy="64" r="16" fill="#ffd36b" opacity=".18" /><circle cx="61" cy="63" r="3" fill="#ffe39a" />
    <path d="M156 140 196 128M156 140l4-22h-8" stroke="#3a4152" strokeWidth="3" fill="none" strokeLinecap="round" />
    <rect x="184" y="114" width="22" height="12" rx="2" fill="#1c2233" stroke="#3a4152" strokeWidth="1.5" />
    <path d="M182 116q4-22 26-18v18z" fill="#b3261e" stroke={K} strokeWidth="1.800" strokeLinejoin="round" />
    <circle cx="196" cy="138" r="9" fill="none" stroke="#5a6378" strokeWidth="2.5" /><circle cx="156" cy="140" r="7" fill="none" stroke="#5a6378" strokeWidth="2.5" />
  </>,

  // the gym: a barbell loaded on the rubber floor, chalk on the wall
  gym: <>
    <rect width="240" height="150" fill="#50555c" />
    <path d={bricks(240, 112, 22, 48)} stroke="#454a50" strokeWidth="2" />
    <g fill="#fff" opacity=".3">
      <ellipse cx="196" cy="40" rx="10" ry="12" />
      {[[187, 22], [193, 19], [199, 19], [205, 22]].map(([x, y]) => <rect key={x} x={x - 2.5} y={y - 6} width="5" height="14" rx="2.5" />)}
      <rect x="183" y="34" width="5" height="12" rx="2.5" transform="rotate(-35 185 40)" />
    </g>
    <rect y="112" width="240" height="38" fill="#26282b" />
    <path d="M0 112H240M60 112v38M120 112v38M180 112v38" stroke="#1b1c1f" strokeWidth="2" />
    <path d="M8 100H232" stroke={K} strokeWidth="9" strokeLinecap="round" /><path d="M8 100H232" stroke="#a4abb2" strokeWidth="4.5" strokeLinecap="round" />
    {[[30, 13, 68, "#c62828"], [45, 11, 56, "#1e4fa3"], [58, 9, 40, "#e0a800"]].map(([x, w, h, c]) => (
      <g key={x as number}>
        <rect x={x as number} y={100 - (h as number) / 2} width={w as number} height={h as number} rx="3" fill={c as string} {...ink} />
        <rect x={240 - (x as number) - (w as number)} y={100 - (h as number) / 2} width={w as number} height={h as number} rx="3" fill={c as string} {...ink} />
      </g>
    ))}
    <rect x="69" y="94" width="6" height="12" rx="1" fill="#c3c9ce" {...ink} strokeWidth={1.5} /><rect x="165" y="94" width="6" height="12" rx="1" fill="#c3c9ce" {...ink} strokeWidth={1.5} />
  </>,

  // the office: a laptop with the charts, a mug of coffee, blinds on the window
  work: <>
    <rect width="240" height="150" fill="#cdd5db" />
    <rect x="172" y="10" width="56" height="56" fill="#e9eef1" {...ink} strokeWidth={2} />
    <path d="M172 18h56M172 26h56M172 34h56M172 42h56M172 50h56M172 58h56" stroke="#aab4bb" strokeWidth="1.5" />
    <rect y="112" width="240" height="38" fill="#6d4c33" /><path d="M0 112H240" stroke={K} strokeWidth="2.5" />
    <rect x="42" y="34" width="116" height="74" rx="5" fill="#20262e" {...ink} />
    <rect x="49" y="41" width="102" height="60" fill="#0f2a3f" />
    <path d={`${grid(49, 41, 151, 101, 10)}`} stroke="#fff" strokeOpacity=".08" />
    <rect x="58" y="78" width="10" height="20" fill="#43a047" /><rect x="74" y="66" width="10" height="32" fill="#1e88e5" /><rect x="90" y="72" width="10" height="26" fill="#43a047" /><rect x="106" y="56" width="10" height="42" fill="#fbc02d" />
    <path d="M122 92 132 80l8 4 8-22" stroke="#ef5350" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M30 108h140l-6 8H36z" fill="#9aa3ab" {...ink} />
    <path d="M188 86h26v22a6 6 0 0 1-6 6h-14a6 6 0 0 1-6-6z" fill="#263238" {...ink} />
    <path d="M214 92h4a6 6 0 0 1 0 12h-4" stroke={K} strokeWidth="3" fill="none" />
    {steam([196, 206], 80, 0.75)}
  </>,

  // home in the hills by the sea: hills, the sun, a ship on the water
  hills: <>
    <rect width="240" height="150" fill="#9ec4da" />
    <circle cx="70" cy="32" r="13" fill="#f6d37a" />
    <path d="M0 150V90c30-6 60 6 92 16v44z" fill="#3f7fa6" />
    <path d="M8 116q6-3 12 0t12 0M30 132q6-3 12 0t12 0" stroke="#d8ecf5" strokeWidth="1.800" fill="none" />
    <path d="M14 96h40l-6 9H20z" fill="#6b6f73" {...ink} strokeWidth={2} /><rect x="24" y="88" width="12" height="8" fill="#c3c9ce" {...ink} strokeWidth={1.5} />
    <path d="M18 102h32" stroke="#b3261e" strokeWidth="2" />
    <path d="M60 150v-40c30-50 60-60 90-34 20-24 50-38 90-6v80z" fill="#3d6b2c" {...ink} />
    <path d="M90 150c30-46 70-58 150-50v50z" fill="#2f5622" {...ink} />
    <path d="M122 124h12v-8l-6-6-6 6z" fill="#e8e0cc" stroke={K} strokeWidth="1.800" strokeLinejoin="round" />
  </>,

  // the city by day: blocks of flats with water tanks, and a red double-decker bus
  city: <>
    <rect width="240" height="150" fill="#a9c7dd" />
    {SKY_TOWERS.map(([x, w, h], b) => (
      <g key={x}>
        <rect x={x} y={116 - h} width={w} height={h} fill={["#8a8f96", "#a1886b", "#6f757d", "#b7a48a", "#7d8590"][b % 5]} {...ink} strokeWidth={2} />
        {b % 2 === 0 && <rect x={x + 6} y={116 - h - 7} width="10" height="7" fill="#3a4048" stroke={K} strokeWidth="1.5" />}
        {Array.from({ length: Math.floor((h - 10) / 12) }, (_, r) => Array.from({ length: Math.floor((w - 6) / 9) }, (_, c) => (
          <rect key={`${r}-${c}`} x={x + 5 + c * 9} y={116 - h + 6 + r * 12} width="4.5" height="6" fill="#e3ecf1" opacity=".8" />
        )))}
      </g>
    ))}
    <rect y="116" width="240" height="34" fill="#3b3f45" />
    <path d="M0 134h240" stroke="#e8e0cc" strokeWidth="2" strokeDasharray="12 10" />
    <rect x="132" y="94" width="72" height="36" rx="5" fill="#c62828" {...ink} />
    <path d="M136 100h64v8h-64zM136 114h46v8h-46z" fill="#cfe3ee" stroke={K} strokeWidth="1.5" />
    <rect x="186" y="114" width="12" height="16" fill="#cfe3ee" stroke={K} strokeWidth="1.5" />
    {[148, 188].map((x) => <g key={x}><circle cx={x} cy="132" r="6.5" fill={K} /><circle cx={x} cy="132" r="2.5" fill="#9aa1a8" /></g>)}
  </>,

  // snapshots: an old film camera on a strip of negatives
  camera: <>
    <rect width="240" height="150" fill="#2b2420" />
    <g transform="rotate(-12 120 75)">
      <rect x="-30" y="104" width="300" height="32" fill="#111" />
      <path d={Array.from({ length: 30 }, (_, i) => `M${i * 10 - 26} 107h5v4h-5zM${i * 10 - 26} 129h5v4h-5z`).join("")} fill="#2b2420" />
      <path d={Array.from({ length: 7 }, (_, i) => `M${i * 44 - 20} 114h38v12h-38z`).join("")} fill="#5a4a3a" />
    </g>
    <rect x="56" y="46" width="128" height="72" rx="8" fill="#1f2023" {...ink} />
    <rect x="56" y="46" width="128" height="18" rx="6" fill="#c0c4c8" {...ink} />
    <rect x="72" y="36" width="26" height="12" rx="2" fill="#c0c4c8" {...ink} strokeWidth={2} />
    <rect x="150" y="38" width="16" height="8" rx="2" fill="#8f979d" {...ink} strokeWidth={1.5} />
    <path d="M62 74h28M62 82h24M62 90h28M150 74h28M154 82h24M150 90h28" stroke="#33353a" strokeWidth="2" />
    <circle cx="120" cy="88" r="27" fill="#2a2b2f" stroke="#9aa1a8" strokeWidth="3" />
    <circle cx="120" cy="88" r="18" fill="#0d0e10" /><circle cx="120" cy="88" r="9" fill="#2d4a6b" /><circle cx="115" cy="83" r="3" fill="#fff" opacity=".6" />
  </>,

  // an explorer's page: an old map with a dashed route to an X, and a compass
  compass: <>
    <rect width="240" height="150" fill="#d8c08a" />
    <rect x="6" y="6" width="228" height="138" fill="none" stroke="#a88a52" strokeWidth="2" />
    <path d={grid(6, 6, 234, 144, 30)} stroke="#a88a52" strokeOpacity=".35" />
    <path d="M20 128c30-28 20-58 60-64s30-34-10-40" stroke="#7a4e2a" strokeWidth="2.200" strokeDasharray="5 5" fill="none" />
    <path d="M64 16l12 12M76 16 64 28" stroke="#b3261e" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="164" cy="80" r="40" fill="#8a6a3a" {...ink} />
    <circle cx="164" cy="80" r="31" fill="#f0e4c4" {...ink} strokeWidth={2} />
    <path d="M164 51v6M164 103v6M135 80h6M187 80h6" stroke={K} strokeWidth="2" />
    <path d="M164 54l7 26-7 26-7-26z" fill="#f0e4c4" {...ink} strokeWidth={2} />
    <path d="M164 54l7 26h-14z" fill="#b3261e" stroke={K} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="164" cy="80" r="3.5" fill={K} />
    <text x="164" y="47" fill="#f0e4c4" fontFamily="'JetBrains Mono', monospace" fontSize="8" fontWeight="700" textAnchor="middle">N</text>
  </>,
};

/** The drawing that stands where a photo would go, filling its box like a print. */
export const Scene = ({ motif }: { motif: ScrapMotif }) => (
  <svg className="sb-scene" viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{SCENES[motif]}</svg>
);

/** A place you've lived drawn as a map: a blueprint street plan for a city, a survey map of contours for anywhere else. */
export const MapArt = ({ city }: { city: boolean }) => (
  <svg className="sb-mapart" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {city ? <>
      <rect width="240" height="120" fill="#1e4b82" />
      <path d={grid(0, 0, 240, 120, 10)} stroke="#fff" strokeOpacity=".07" />
      <path d={grid(0, 0, 240, 120, 40)} stroke="#fff" strokeOpacity=".16" />
      <path d="M0 34H240M0 80H240M44 0V120M108 0V120M172 0V120" stroke="#e8f1fb" strokeWidth="7" opacity=".85" />
      <path d="M0 34H240M0 80H240M44 0V120M108 0V120M172 0V120" stroke="#1e4b82" strokeWidth="3.600" />
      <path d="M0 118 240 4" stroke="#e8f1fb" strokeWidth="10" opacity=".85" /><path d="M0 118 240 4" stroke="#1e4b82" strokeWidth="5.5" />
      <rect x="116" y="88" width="48" height="26" fill="none" stroke="#e8f1fb" strokeWidth="1.2" opacity=".7" />
      <path d="M118 112l20-22M128 112l24-22M140 112l22-20M152 112l10-10" stroke="#e8f1fb" strokeWidth="1" opacity=".5" />
      <path d="M54 44h14v12H54zM76 44h20v18H76zM54 64h10v10H54zM180 44h16v14h-16zM204 90h22v20h-22zM120 42h18v10h-18zM10 88h24v16H10zM52 90h18v22H52z" fill="none" stroke="#e8f1fb" strokeWidth="1.2" opacity=".6" />
      <path d="M222 24l5-14 5 14-5-4z" fill="#e8f1fb" />
    </> : <>
      <rect width="240" height="120" fill="#ddd3ab" />
      <path d="M0 0h38c8 24-8 44 6 66 10 18-8 34 2 54H0z" fill="#a9c9d3" />
      <path d="M8 16h18M6 40h20M10 64h22M8 90h20M6 110h24" stroke="#7fa9b8" strokeWidth="1.2" />
      <path d="M60 0v120M120 0v120M180 0v120M0 40h240M0 80h240" stroke="#6b5b3a" strokeOpacity=".22" />
      {([[150, 48, [1.45, 1.1, 0.75, 0.42], 0], [212, 96, [1, 0.62, 0.3], 40]] as const).map(([x, y, rings, turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          {rings.map((s, i) => <path key={s} d="M0-26c28 0 46 18 40 36S6 34-16 26-38-26 0-26z" transform={`scale(${s})`} fill={i === rings.length - 1 ? "#cdbb8a" : "none"} stroke="#8a6a3e" strokeWidth={i === 1 ? 2 : 1.300} vectorEffect="non-scaling-stroke" />)}
        </g>
      ))}
      <path d="M0 108c40-8 70-12 96-28s54 16 144-50" stroke="#b3261e" strokeWidth="2.200" strokeDasharray="7 4" fill="none" />
      <path d="M147 51l3-5 3 5z" fill="#5a3f22" />
      <path d="M222 24l5-14 5 14-5-4z" fill={K} />
    </>}
  </svg>
);

/** The small icon on each page's sew-on patch. */
const PATCH: Record<ScrapMotif, React.ReactNode> = {
  gym: <path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" />,
  work: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18" /></>,
  class: <><rect x="3" y="4" width="18" height="12" rx="1" /><path d="M8 20l4-4 4 4M7 9h4M7 12h7" /></>,
  music: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></>,
  football: <><circle cx="12" cy="12" r="9" /><path d="M12 8l3.500 2.500-1.500 4h-4l-1.500-4zM12 8V3M15.500 10.500 20 9M14 14.500l3 4M10 14.500l-3 4M8.500 10.500 4 9" /></>,
  feast: <path d="M4 10h16M5 10c0 6 2.500 9 7 9s7-3 7-9M8 10c1-3 7-3 8 0M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2" />,
  campus: <path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6" />,
  uni: <path d="M3 21h18M6 21V9h11v12M9 13h2M13 13h2M9 17h2M13 17h2M11.500 9V3l5 2-5 2" />,
  village: <path d="M2 20h20M4 12l8-7 8 7M7 11v9M17 11v9M10 20v-6h4v6" />,
  cricket: <><path d="M3 21l3-3M6 18l2 2 11-11-2-2z" /><circle cx="6" cy="7" r="2.500" /></>,
  night: <path d="M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500zM17 3v3M15.500 4.500h3" />,
  tea: <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.500a2.500 2.500 0 0 1 0 5H16M8 3c0 1.500 1 1.500 1 3M12 3c0 1.500 1 1.500 1 3" />,
  hills: <path d="M3 20l6-10 4 6 3-4 5 8zM15 6a2 2 0 1 0 0-.1" />,
  city: <path d="M3 21h18M5 21V8l5-3v16M10 21V10h9v11M13 13h1M16 13h1M13 16h1M16 16h1M7 11h1M7 14h1" />,
  camera: <><path d="M4 8h4l2-3h4l2 3h4v11H4z" /><circle cx="12" cy="13" r="3.500" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.500 8.500l-2 5-5 2 2-5z" /></>,
};
/** The same icon by itself, for a card that draws its own badge. */
export const MotifIcon = ({ motif }: { motif: ScrapMotif }) => <svg className="mtf-i" viewBox="0 0 24 24" aria-hidden="true">{PATCH[motif]}</svg>;
export const Patch = ({ motif, attrs }: { motif: ScrapMotif; attrs?: PartAttrs }) => (
  <span className="sb-patch" aria-hidden="true" {...attrs}><svg viewBox="0 0 24 24">{PATCH[motif]}</svg></span>
);

/** Silver duct tape with torn ends. */
export const Tape = ({ className = "" }: { className?: string }) => (
  <svg className={`sb-tape${className ? ` ${className}` : ""}`} viewBox="0 0 90 24" preserveAspectRatio="none" aria-hidden="true">
    <path d="M2 4 88 2l-2 4 3 3-3 3 3 4-3 3 2 4-85-1-2-4 3-3-3-3 3-3-3-3z" fill="#000" opacity=".18" transform="translate(0 1.500)" />
    <path d="M2 3 88 1l-2 4 3 3-3 3 3 4-3 3 2 4-85-1-2-4 3-3-3-3 3-3-3-3z" fill="#a7adb3" />
    <path d="M4 8h82M4 12.500h82M4 17h82" stroke="#fff" strokeOpacity=".22" />
  </svg>
);

/** A black binder clip, holding a pile of photos. */
export const BinderClip = () => (
  <svg className="sb-clip" viewBox="0 0 28 44" aria-hidden="true">
    <path d="M7 22 4 4h20l-3 18" fill="none" stroke="#b8bec4" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M2 42h24l-3-20H5z" fill="#1d1f22" stroke="#000" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M6 26h16" stroke="#3a3d42" strokeWidth="1.5" />
  </svg>
);
