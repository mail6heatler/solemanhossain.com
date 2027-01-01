import type { MascotSettings } from "@/lib/mascot";
import { headParts } from "./mascotPeek";
import { PAGE_H, PAGE_W, agedPage, inkOf, pageOf, runnerAt, type Runner } from "./growMoves";

/**
 * The drawings of G6's drawn cards (GrowthCard.tsx): how a paper works in four small pictures, a brain whose parts are as big as they're said to be, a gold seal
 * and its stamp, a real piece of the northern sky, old pages, and Mini Shourobh running. All original; no real crest, badge or logo anywhere. What moves them is
 * growthEngine.ts, by their `data-gw` and `data-r`.
 */
const still = { "aria-hidden": true, focusable: false } as const;
const INK = "#24160f";

/* --- a paper: data, a close look, a second look, the answer --- */
export function StepArt({ i }: { i: number }) {
  if (i === 0) return (
    <svg viewBox="0 0 64 48" {...still}>
      <rect x="22" y="2" width="35" height="35" rx="3" fill="#dfe5ec" stroke="#1b2430" strokeWidth="1.5" /><rect x="15" y="6" width="35" height="35" rx="3" fill="#b9c4d0" stroke="#1b2430" strokeWidth="1.5" /><rect x="8" y="10" width="35" height="35" rx="3" fill="#160c09" stroke="#1b2430" strokeWidth="1.5" />
      <circle cx="25.5" cy="27.5" r="14.5" fill="#d2561f" /><circle cx="25.5" cy="27.5" r="10" fill="#e06a2a" /><path d="M32 27C27 17 21 16 14 19M32 27C27 37 21 39 15 37M32 27C35 22 36 19 35 17M32 27C35 33 35 36 34 38M24 20C21 23 18 23 15 23" stroke="#7d1d10" strokeWidth="1.5" fill="none" strokeLinecap="round" /><circle cx="32" cy="27" r="3.4" fill="#ffdf96" />
    </svg>
  );
  if (i === 1) return (
    <svg viewBox="0 0 64 48" {...still}>
      <path d="M32 3L53 13 32 23 11 13Z" fill="#cfe0f7" /><path d="M11 13L32 23V46L11 36Z" fill="#6f9fdc" /><path d="M53 13L32 23V46L53 36Z" fill="#3d74bb" />
      <path d="M32 3L53 13V36L32 46 11 36V13ZM11 13L32 23 53 13M32 23V46M18 16.300V39.300M25 19.700V42.700M39 19.700V42.700M46 16.300V39.300M11 20.700L32 30.700 53 20.700M11 28.300L32 38.300 53 28.300M18 9.700L39 19.700M25 6.300L46 16.300M46 9.700L25 19.700M39 6.300L18 16.300" fill="none" stroke="#1b2430" strokeWidth="1.1" strokeLinejoin="round" />
      <path data-gw="kern" d="M32 23L39 19.700V27.300L32 30.700 25 27.300V19.700Z" fill="#ffc62e" stroke="#1b2430" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
  if (i === 2) return (
    <svg viewBox="0 0 64 48" {...still}>
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={8 + (k % 4) * 12.600} y={5 + Math.floor(k / 4) * 13.400} width="10.400" height="10.400" rx="1.800" fill={k === 5 ? "#ffc62e" : ["#bfe3cf", "#8fcbaa", "#d9efe3"][(k * 5) % 3]} stroke="#1b2430" strokeWidth="1.200" />)}
      <path d="M26 23.600Q19 14 13.500 10.500M26 23.600Q36 12 51 10.500M26 23.600Q40 30 51 37M26 23.600Q20 32 13.500 37M26 23.600Q32 22 38.500 23.600" fill="none" stroke="#a5281d" strokeWidth="1.500" strokeLinecap="round" />
    </svg>
  );
  return (
    <svg viewBox="0 0 64 48" {...still}>
      <path d="M9 4V44" stroke="#1b2430" strokeWidth="1.800" strokeLinecap="round" />
      {[13, 44, 20, 9, 16].map((w, k) => <rect key={k} data-gw="ans" x="10" y={5.500 + k * 7.900} width={w} height="5.600" rx="1.500" fill={k === 1 ? "#1f7a46" : "#a9b3be"} />)}
    </svg>
  );
}

/* --- a gold seal, and the brass stamp that presses it --- */
const STARRY = Array.from({ length: 48 }, (_, i) => { const a = (i * Math.PI) / 24, r = i % 2 ? 46 : 50; return `${(50 + Math.sin(a) * r).toFixed(1)},${(50 - Math.cos(a) * r).toFixed(1)}`; }).join(" ");
export const Seal = () => (
  <svg viewBox="0 0 100 100" {...still}>
    <polygon points={STARRY} fill="#a97c0f" transform="translate(0 1.6)" /><polygon points={STARRY} fill="#e8b93a" /><circle cx="50" cy="50" r="39" fill="#f3cf62" /><circle cx="50" cy="50" r="39" fill="none" stroke="#a97c0f" strokeWidth="2" /><circle cx="50" cy="50" r="34.500" fill="none" stroke="#a97c0f" strokeWidth="1.300" strokeDasharray="1.500 3" />
    <path d="M22 34Q50 8 78 34" fill="none" stroke="#fff6d6" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    <path data-gw="star" d="M50 27L56.700 41 72 43 60.900 53.700 63.700 69 50 61.600 36.300 69 39.100 53.700 28 43 43.300 41Z" fill="#c7951c" stroke="#a97c0f" strokeWidth="1.400" strokeLinejoin="round" />
  </svg>
);
export const Stamp = () => (
  <svg viewBox="0 0 60 84" {...still}>
    <path d="M30 2C42 2 45 13 41 22C38 29 38 36 41 46H19C22 36 22 29 19 22C15 13 18 2 30 2Z" fill="#7a3d1c" stroke={INK} strokeWidth="2.400" /><path d="M24 8C21 13 22 19 25 24" stroke="#c07a45" strokeWidth="3.200" fill="none" strokeLinecap="round" />
    <path d="M16 46H44L47 60H13Z" fill="#d9aa32" stroke={INK} strokeWidth="2.400" strokeLinejoin="round" /><path d="M8 60H52Q55 60 55 64V74Q55 78 51 78H9Q5 78 5 74V64Q5 60 8 60Z" fill="#f0ca5a" stroke={INK} strokeWidth="2.400" /><path d="M12 66H38" stroke="#fff3c6" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/* --- the northern sky: real stars, by how far they are from the pole and which way (the Dipper's front stars straight under the North Star) --- */
const STARS: [name: string, hour: number, dec: number, size: number, say: string][] = [
  ["Polaris", 2.530, 89.260, 2.600, "Polaris, the North Star. The whole sky turns around it."],
  ["Dubhe", 11.062, 61.750, 2.500, "Dubhe, the second of the two pointers."],
  ["Merak", 11.031, 56.380, 2.100, "Merak, the first of the two pointers."],
  ["Phecda", 11.897, 53.690, 2.100, "Phecda, the bottom corner of the bowl."],
  ["Megrez", 12.257, 57.030, 1.600, "Megrez, the faintest of the seven."],
  ["Alioth", 12.900, 55.960, 2.600, "Alioth, the brightest of the seven."],
  ["Mizar", 13.399, 54.930, 2.200, "Mizar. Look closely: it has a little friend, Alcor."],
  ["Alkaid", 13.792, 49.310, 2.500, "Alkaid, the end of the handle."],
  ["Kochab", 14.845, 74.150, 2.200, "Kochab, in the Little Dipper."],
  ["Pherkad", 15.345, 71.830, 1.700, "Pherkad, in the Little Dipper."],
];
const SMALL: [number, number][] = [[17.537, 86.590], [16.766, 82.040], [15.734, 77.790], [16.292, 75.760]]; // the rest of the Little Dipper
/** the drawn piece of sky is 33 by 42 degrees, the pole at 29.5, 3 */
export const SKY_W = 33, SKY_H = 42;
const place = (hour: number, dec: number): [number, number] => { const a = Math.PI + ((hour - 11.062) * Math.PI) / 12, r = 90 - dec; return [29.500 + r * Math.sin(a), 3 - r * Math.cos(a)]; };
const SPOTS = STARS.map(([, h, d]) => place(h, d)), REST = SMALL.map(([h, d]) => place(h, d));
const way = (ps: [number, number][]) => ps.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
export const Sky = ({ tab }: { tab: { tabIndex?: number } }) => (
  <div className="gw-sky" data-gw="sky">
    <svg viewBox={`0 0 ${SKY_W} ${SKY_H}`} {...still}>
      <path d={way([1, 2, 3, 4, 1].map((i) => SPOTS[i])) + way([4, 5, 6, 7].map((i) => SPOTS[i]))} fill="none" stroke="#a9c4ff" strokeOpacity=".75" strokeWidth=".3" />
      <path d={way([SPOTS[0], REST[0], REST[1], REST[2], REST[3], SPOTS[9], SPOTS[8], REST[2]])} fill="none" stroke="#a9c4ff" strokeOpacity=".32" strokeWidth=".24" />
      {REST.map(([x, y], i) => <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r=".34" fill="#dfe8ff" />)}
    </svg>
    {/* from the first front star, through the second, five steps on */}
    <i className="gw-ray" data-gw="ray" style={{ left: `${(SPOTS[0][0] / SKY_W) * 100}%`, top: `${(SPOTS[0][1] / SKY_H) * 100}%`, height: `${((SPOTS[2][1] - SPOTS[0][1]) / SKY_H) * 100}%` }} aria-hidden />
    {[1, 2, 3, 4].map((k) => <i key={k} className="gw-tickm" data-gw="tickm" style={{ left: `${(SPOTS[1][0] / SKY_W) * 100}%`, top: `${((SPOTS[1][1] - ((SPOTS[1][1] - SPOTS[0][1]) * k) / 5) / SKY_H) * 100}%` }} aria-hidden />)}
    {STARS.map(([name, , , size, say], i) => (
      <button key={name} type="button" className={`gw-star pj-hot${i ? "" : " pole"}`} data-gw="astar" data-say={say} aria-label={name} style={{ left: `${(SPOTS[i][0] / SKY_W) * 100}%`, top: `${(SPOTS[i][1] / SKY_H) * 100}%`, "--z": size } as React.CSSProperties} {...tab}><i data-gw={i ? undefined : "pole"} /></button>
    ))}
  </div>
);

/* --- a brain in slices: each part covers exactly its share of it --- */
const BRAIN = "M22 82C14 66 22 48 38 42C40 27 58 17 74 21C86 9 110 7 122 17C142 13 162 25 166 41C182 49 189 68 180 82C183 97 171 109 155 108C146 117 131 118 121 112L113 131C108 140 98 137 96 129L95 112C83 118 64 116 56 107C39 108 26 97 22 82Z";
const UPTO = [18.900, 35.900, 46, 54.500, 62.500, 70, 77.300, 84.400, 91.300, 97.800, 103.400, 109, 114.800, 121.500, 128.700, 135.700, 142.900, 150.300, 158.600, 168.300, 183.900]; // where each twentieth of its area ends
const cutAt = (share: number) => { const k = Math.min(19.999, Math.max(0, share * 20)), i = Math.floor(k); return UPTO[i] + (UPTO[i + 1] - UPTO[i]) * (k - i); };
export const BRAIN_INKS = ["#4aa8ff", "#ffc53d", "#ff6f61", "#5fd9a4"];
export function Brain({ parts, u }: { parts: number[]; u: string }) {
  const sum = parts.reduce((a, b) => a + b, 0) || 1;
  let at = 0;
  return (
    <svg className="gw-brain" viewBox="10 4 184 138" {...still}>
      <defs><clipPath id={`${u}b`}><path d={BRAIN} /></clipPath></defs>
      <path d={BRAIN} fill="#0b2236" />
      <g clipPath={`url(#${u}b)`}>{parts.map((n, i) => { const from = cutAt(at / sum), to = cutAt((at += n) / sum); return <rect key={i} data-gw="lobe" x={from.toFixed(1)} y="0" width={(to - from).toFixed(1)} height="146" fill={BRAIN_INKS[i % 4]} />; })}</g>
      <path d="M40 60C50 52 60 58 58 68M56 38C66 34 76 40 74 50C72 58 62 58 60 52M82 28C92 32 91 44 83 48M100 20C112 26 108 38 100 40C94 44 98 54 106 54M126 28C122 38 130 46 140 42M146 32C156 40 152 52 144 54M160 52C168 60 164 70 156 70M34 78C44 72 54 76 54 84M48 92C56 86 68 88 70 98M70 66C80 62 92 68 88 78C84 88 72 86 70 80M106 66C116 60 128 66 126 78C124 88 112 88 108 82M136 74C146 74 152 82 146 90C140 96 130 94 128 88M84 98C92 92 104 96 106 106M156 84C164 82 170 90 166 96M118 100C128 96 138 100 142 106" fill="none" stroke="#08192a" strokeOpacity=".62" strokeWidth="3" strokeLinecap="round" />
      <path d={BRAIN} fill="none" stroke="#d8f0ff" strokeWidth="2.600" strokeLinejoin="round" />
    </svg>
  );
}

/** the gold contacts on a card */
export const Chip = () => <svg className="gw-chip" viewBox="0 0 44 34" {...still}><rect x="1" y="1" width="42" height="32" rx="6" fill="#e8b93a" stroke="#7c5608" strokeWidth="1.500" /><path d="M1 12h13M1 22h13M43 12H30M43 22H30M14 1v32M30 1v32M14 17h16" fill="none" stroke="#7c5608" strokeWidth="1.300" /></svg>;

/** the badge of a school that doesn't exist */
export const Crest = () => (
  <svg viewBox="0 0 40 46" {...still}><path d="M20 2L37 7V22C37 33 30 40 20 44C10 40 3 33 3 22V7Z" fill="#fff" fillOpacity=".16" stroke="currentColor" strokeWidth="2.200" strokeLinejoin="round" /><path d="M20 17C16 13 11 13 8 14V29C11 28 16 28 20 31C24 28 29 28 32 29V14C29 13 24 13 20 17ZM20 17V31" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="20" cy="9" r="2.200" fill="currentColor" /></svg>
);
export const Waves = () => <svg viewBox="0 0 30 30" {...still} fill="none" stroke="currentColor" strokeWidth="3.200" strokeLinecap="round"><path d="M7 11a7 7 0 0 1 0 8" /><path d="M13 7a13 13 0 0 1 0 16" /><path d="M19 3a19 19 0 0 1 0 24" /></svg>;

/* --- old pages --- */
export const PageInk = ({ seed, old }: { seed: number; old?: boolean }) => {
  const aged = old ? agedPage(seed) : null, marks = aged ? aged.marks : pageOf(seed);
  return (
    <svg viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} {...still}>
      <g data-gw="stain" fill="#8a5a22" fillOpacity=".34">{aged?.stains.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
      <path data-gw="ink1" d={inkOf(marks, 1)} fill="#3b2816" /><path data-gw="ink2" d={inkOf(marks, 2)} fill="#a8371f" />
    </svg>
  );
};

/* --- Mini Shourobh on a run --- */
const LIMBS: [keyof Runner, number, string][][] = [
  [["armF", 9.600, INK], ["armF", 6, "var(--mz-skin)"], ["sleeveF", 11.600, INK], ["sleeveF", 8, "var(--mz-shirt-dk)"], ["handF", 10.400, INK], ["handF", 6.800, "var(--mz-skin)"], ["legF", 11, INK], ["legF", 7.400, "var(--mz-skin)"], ["shortF", 14.400, INK], ["shortF", 10.800, "#1a2233"], ["shoeF", 10, INK], ["shoeF", 6.400, "#e8582c"]],
  [["legN", 11, INK], ["legN", 7.400, "var(--mz-skin)"], ["shortN", 15, INK], ["shortN", 11.400, "#27314a"], ["shoeN", 10, INK], ["shoeN", 6.400, "#ff6f3c"]],
  [["armN", 9.600, INK], ["armN", 6, "var(--mz-skin)"], ["sleeveN", 11.800, INK], ["sleeveN", 8.200, "var(--mz-shirt)"], ["handN", 10.400, INK], ["handN", 6.800, "var(--mz-skin)"]],
];
/** he stands at the finish with both arms up and his medal on; the engine runs him from there */
export function RunnerArt({ m, u, num }: { m: MascotSettings; u: string; num: string }) {
  const r = runnerAt(0, 1), head = headParts({ ...m, hat: "none" }, u), size = Math.min(6.4, Math.round(256 / Math.max(1, num.length)) / 10);
  const limbs = (g: number) => LIMBS[g].map(([key, w, c], i) => <path key={i} data-r={key} d={r[key] as string} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />);
  return (
    <svg className="mz-svg gw-run" data-gw="run" viewBox="0 0 100 120" {...still}>
      {limbs(0)}
      <g data-gw="hips">{limbs(1)}</g>
      <g data-gw="body">
        <path d="M50 73V47" stroke={INK} strokeWidth="24" strokeLinecap="round" /><path d="M50 73V47" stroke="var(--mz-shirt)" strokeWidth="20" strokeLinecap="round" />
        <rect x="42" y="56" width="17" height="11" rx="1.500" fill="#fff" stroke={INK} strokeWidth="1.200" /><text x="50.500" y={61.5 + size * 0.44} textAnchor="middle" fontSize={size} fontWeight="800" fontFamily="system-ui, sans-serif" fill={INK}>{num}</text>
        <g data-gw="medal"><path d="M43 41L50.500 57 58 41" fill="none" stroke="#c8202a" strokeWidth="3" strokeLinejoin="round" /><circle cx="50.500" cy="60" r="6.200" fill="#f0c24a" stroke={INK} strokeWidth="1.500" /><path d="M50.500 56.600l1.200 2.400 2.600.3-1.900 1.800.5 2.600-2.400-1.300-2.400 1.300.5-2.600-1.900-1.800 2.600-.3z" fill="#a97c0f" /></g>
        <svg x="31.500" y="3" width="38" height="43.900" viewBox="62 22 116 134" dangerouslySetInnerHTML={{ __html: `<defs>${head.defs}</defs>${head.shapes}` }} />
      </g>
      {limbs(2)}
    </svg>
  );
}
