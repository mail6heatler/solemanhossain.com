import type { FallKind } from "@/lib/dreamFall";
import type { MascotSettings } from "@/lib/mascot";
import { HeroFall } from "./feedArt";

/**
 * What hangs in the sky of the bucket list's fall (lib/dreamFall.ts): a drawing per kind of dream, in a box of 220 by 180 that stands in the card's lower right
 * corner. Above the sea everything rides on a floating island, so he can fall past all of it. Flat colours and one ink, like Adventures' other drawings.
 */
const O = { stroke: "#15120f", strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const L = { fill: "none", strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** a piece of land in the air: its top's colour and its rock's */
const Isle = ({ top = "#63b04f", rock = "#8a5a35", dark = "#6b4226" }: { top?: string; rock?: string; dark?: string }) => (
  <g><path d="M14 126Q20 142 46 146Q56 163 88 166Q108 181 132 166Q166 163 176 147Q202 142 208 126Z" fill={rock} {...O} /><path d="M52 138l9 10M84 142l5 15M112 146v20M140 142l-4 14M168 137l-9 9" stroke={dark} strokeWidth="4" strokeLinecap="round" /><ellipse cx="111" cy="125" rx="98" ry="15" fill={top} {...O} /></g>
);
const Puff = ({ x, y, s = 1, c = "#fff", o = 1 }: { x: number; y: number; s?: number; c?: string; o?: number }) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M-30 10Q-42 9 -40 -1T-24 -9Q-20 -23 -5 -20T13 -12Q28 -18 32 -6T28 10Z" fill={c} opacity={o} />;
const Who = ({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-3.500 0L-4 -9H4L3.500 0" fill="#2b3a55" {...O} strokeWidth="1.500" /><path d="M-6 -8Q-6 -19 0 -19T6 -8Z" fill={c} {...O} strokeWidth="1.500" /><circle cy="-23.500" r="5" fill="#b97a52" {...O} strokeWidth="1.500" /><path d="M-5 -24.500Q-4 -30 0 -29.500T5 -24.500Q0 -27 -5 -24.500Z" fill="#1d1310" /></g>;
const Pine = ({ x, y, c = "#2f7a45", snow }: { x: number; y: number; c?: string; snow?: boolean }) => <g transform={`translate(${x} ${y})`}><path d="M0 0V-9" stroke="#4a2f18" strokeWidth="5" /><path d="M0 -50L12 -30H7L16 -8H-16L-7 -30H-12Z" fill={c} {...O} strokeWidth="1.800" />{snow && <path d="M0 -50L8 -37L2 -40L-3 -36L-8 -37ZM-13 -15L-4 -19L4 -14L13 -15L16 -8H-16Z" fill="#fff" />}</g>;

/** Bangladesh, from rough coordinates: [east, north] */
const LAND: [number, number][] = [[88.08, 24.5], [88.45, 25.2], [88.1, 25.8], [88.4, 26.6], [89, 26.35], [89.1, 26.1], [89.8, 25.95], [89.85, 25.3], [90.4, 25.15], [91.2, 25.2], [92, 25.18], [92.45, 24.95], [92.2, 24.5], [91.9, 24.2], [91.4, 24.05], [91.15, 23.6], [91.4, 23.05], [91.6, 22.95], [91.8, 23.5], [92.3, 23.7], [92.6, 22], [92.6, 21.3], [92.3, 20.75], [92.05, 21.2], [91.8, 22.1], [91.4, 22.7], [90.75, 22.65], [90.6, 22.1], [90.2, 21.85], [89.6, 21.7], [89.1, 21.7], [89, 22.3], [88.9, 23], [88.6, 23.3], [88.75, 23.9]];
const PINS: [number, number][] = [[89.25, 25.75], [90.4, 24.75], [91.87, 24.9], [88.6, 24.37], [90.4, 23.8], [89.55, 22.95], [90.37, 22.75], [91.8, 22.4]];
const put = ([e, n]: [number, number]) => [Number((26 + (e - 88) * 31).toFixed(1)), Number((10 + (26.7 - n) * 23).toFixed(1))] as const;
const SHAPE = `M${LAND.map((p) => put(p).join(" ")).join("L")}Z`;

const ART: Record<FallKind, React.ReactNode> = {
  rocket: <>
    <path d="M107 -81h.01M92 -21h.01M-129 94h.01M-106 -158h.01M-13 131h.01M-36 89h.01M72 106h.01M-6 -15h.01M126 -29h.01M-81 29h.01M12 21h.01M-128 -176h.01M-76 -108h.01M-85 -171h.01M-46 110h.01M193 20h.01M167 -21h.01M159 -125h.01M189 -52h.01M182 56h.01M-9 -79h.01M186 107h.01" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.75" /><path d="M95 110h.01M191 -26h.01M-134 -133h.01M-29 -150h.01M56 27h.01M36 -132h.01M34 -169h.01M-39 -109h.01M-28 -176h.01M-62 -67h.01M32 -25h.01M171 12h.01M111 -136h.01" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="1" /><path d="M95 84h.01M-39 -82h.01M188 -155h.01M179 -96h.01M-4 -172h.01M-90 -70h.01M164 71h.01M23 -60h.01" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity="1" /><path d="M-90 99h.01M66 55h.01M65 132h.01" stroke="#ffe9b0" strokeWidth="4.8" strokeLinecap="round" opacity="1" />
    <path d="M-260 236Q110 62 520 236V300H-260Z" fill="#8fd3ff" opacity=".28" /><path d="M-260 246Q110 76 520 246V300H-260Z" fill="#2c7fd6" />
    <path d="M26 168Q40 156 66 159T92 172Q70 182 44 190T20 184ZM150 166Q176 156 206 172T240 200H170Q148 188 150 166Z" fill="#58b565" /><path d="M-40 176q34 -12 70 -6M86 186q30 -6 58 2" stroke="#fff" strokeWidth="6" {...L} opacity=".75" />
    {[[112, 158, .5], [118, 143, .46], [124, 130, .4], [102, 166, .56], [122, 168, .5]].map(([x, y, s], i) => <Puff key={i} x={x} y={y} s={s} c={i % 2 ? "#e6ecf5" : "#fff"} />)}
    <g transform="rotate(16 142 70)">
      <path d="M128 110Q142 168 156 110Z" fill="#ff8a1f" /><path d="M134 110Q142 144 150 110Z" fill="#ffe27a" />
      <path d="M122 84L104 108L106 118L126 106ZM162 84L180 108L178 118L158 106Z" fill="#e2483d" {...O} /><path d="M142 2Q164 28 164 62L158 110H126L120 62Q120 28 142 2Z" fill="#f6f3ec" {...O} />
      <path d="M142 2Q155 16 160 36H124Q129 16 142 2Z" fill="#e2483d" {...O} /><circle cx="142" cy="57" r="10" fill="#7fd0f2" {...O} /><path d="M123 84H161M128 110h28" {...O} fill="none" /><path d="M130 44Q126 60 129 78" stroke="#fff" strokeWidth="4" {...L} />
    </g>
  </>,
  skydive: <>
    <Puff x={40} y={150} s={1.1} o={.85} /><Puff x={188} y={166} s={1.3} />
    <g transform="rotate(-7 140 48)"><path d="M62 34L50 8H68L88 32Z" fill="#e2483d" {...O} /><path d="M52 40Q60 28 92 27H176Q206 28 212 46Q206 62 176 64H98Q58 62 52 40Z" fill="#f6f3ec" {...O} /><path d="M56 47H211Q206 62 176 64H98Q66 62 56 47Z" fill="#ffb32e" {...O} /><path d="M182 30Q200 32 207 42H184Z" fill="#7fd0f2" {...O} /><path d="M110 33h28v28h-28z" fill="#1c2636" {...O} /><path d="M92 50L70 84H96L146 52Z" fill="#dcd6c8" {...O} /><path d="M214 24V68" stroke="#3b4550" strokeWidth="5" strokeLinecap="round" /><circle cx="214" cy="46" r="5" fill="#3b4550" /></g>
    <g><path d="M118 112Q122 82 156 82T194 112Q184 106 175 112Q166 106 156 112Q146 106 137 112Q128 106 118 112Z" fill="#3fbf8f" {...O} /><path d="M137 112Q140 90 156 82Q172 90 175 112Q166 106 156 112Q146 106 137 112Z" fill="#fff6dc" {...O} /><path d="M118 112L152 142M137 112L154 142M175 112L158 142M194 112L160 142" stroke="#15120f" strokeWidth="1.500" /><Who x={156} y={164} c="#3f6fd0" s={.95} /></g>
  </>,
  bungee: <>
    <Isle top="#7cb857" />
    <path d="M150 122L158 6H180L188 122" fill="none" {...O} strokeWidth="7" stroke="#15120f" /><path d="M150 122L158 6H180L188 122" fill="none" stroke="#ffb32e" strokeWidth="3.600" strokeLinejoin="round" /><path d="M157 24L181 42L156 60L183 80L153 98L186 118M181 24L157 42L182 60L155 80L185 98L152 118" stroke="#15120f" strokeWidth="2.600" />
    <path d="M150 0H196V16H150Z" fill="#e2483d" {...O} /><path d="M192 16v14h20V4h-20z" fill="#5a6470" {...O} /><path d="M140 98h22v24h-22z" fill="#f6f3ec" {...O} /><path d="M140 98h22l-3 -9h-16z" fill="#e2483d" {...O} /><Pine x={50} y={124} /><Pine x={84} y={127} c="#3c8c4f" /><Who x={116} y={124} c="#ff7a4f" s={.9} />
  </>,
  sunrise: <>
    <circle cx="96" cy="92" r="74" fill="#ffe9a8" opacity=".35" /><circle cx="96" cy="92" r="56" fill="#ffe28a" opacity=".6" /><circle cx="96" cy="92" r="40" fill="#fff3bf" />
    <path d="M110 190Q128 116 166 96Q206 84 250 120V200H110Z" fill="#3c7f57" {...O} /><path d="M166 96Q206 84 250 120V200H176Q196 140 166 96Z" fill="#2f6a49" />
    <path d="M160 96V72M200 92V72" stroke="#5f3b1e" strokeWidth="5" strokeLinecap="round" /><path d="M152 74H210V50H152Z" fill="#b8743a" {...O} /><path d="M144 52L181 26L218 52Z" fill="#8a4a24" {...O} /><path d="M176 74V58h12V74Z" fill="#ffe28a" {...O} /><path d="M146 76H216" {...O} strokeWidth="5" /><Who x={160} y={74} c="#3f6fd0" s={.72} />
    {[0, -479].map((x) => <g key={x} transform={`translate(${x} 0)`}><path d="M-220 200V150Q-180 120 -140 142Q-110 112 -66 136Q-30 108 6 138Q40 116 70 142Q104 120 132 148Q164 128 190 152Q222 134 260 150V220H-220Z" fill="#fff4ec" /><path d="M-220 210V174Q-170 150 -120 170Q-70 146 -24 168Q30 146 72 170Q120 150 160 172Q206 156 260 176V230H-220Z" fill="#ffd9cc" /></g>)}
  </>,
  snow: <>
    <Isle top="#f4f9ff" rock="#8796ab" dark="#64738a" /><Pine x={44} y={124} snow /><Pine x={176} y={128} snow c="#3c8c6a" /><Pine x={152} y={120} snow />
    <circle cx="102" cy="104" r="20" fill="#fff" {...O} /><circle cx="102" cy="74" r="14" fill="#fff" {...O} /><path d="M88 62h28v-4h-6v-14h-16v14h-6z" fill="#2b3a55" {...O} /><path d="M90 86q12 7 25 0l1 7q-13 6 -27 0z" fill="#e2483d" {...O} /><path d="M102 75l14 3l-14 3z" fill="#ff8a1f" {...O} strokeWidth="1.400" /><circle cx="97" cy="71" r="1.800" /><circle cx="107" cy="71" r="1.800" /><path d="M84 98L64 86M120 98L140 84" {...O} strokeWidth="3" stroke="#5f3b1e" />
    {[[20, 40], [60, 14], [130, 30], [176, 54], [200, 20], [30, 84], [146, 70], [78, 44]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 3 : 4.500} fill="#fff" />)}
  </>,
  peak: <>
    <Puff x={196} y={60} s={.9} o={.9} /><path d="M10 132L78 30L104 62L132 14L212 132Q180 148 112 148T10 132Z" fill="#4f9a4d" {...O} /><path d="M132 14L212 132Q190 145 150 147Q166 100 132 14ZM78 30L104 62Q100 100 84 146Q40 146 10 132L60 90Z" fill="#3b7d41" /><path d="M10 132L78 30L104 62L132 14L212 132Q180 148 112 148T10 132Z" fill="none" {...O} />
    <path d="M22 134Q28 150 54 152Q66 168 98 168Q114 178 134 167Q164 164 172 150Q198 146 202 134Q170 149 112 149T22 134Z" fill="#8a5a35" {...O} />
    <path d="M62 138Q118 132 138 116T98 94T120 70T128 36" stroke="#f0d7a2" strokeWidth="5" strokeDasharray="1 8" {...L} /><Who x={112} y={117} c="#ff7a4f" s={.8} /><Who x={88} y={132} c="#ffd23f" s={.9} /><path d="M101 103h6v10h-6z" fill="#3f6fd0" {...O} strokeWidth="1.400" /><Pine x={36} y={138} c="#2c6a39" /><Pine x={176} y={138} c="#2c6a39" />
  </>,
  balloon: <>
    <Puff x={30} y={150} s={1.1} /><Puff x={190} y={120} s={1.2} o={.9} />
    <path d="M60 62Q60 4 112 4T164 62Q164 96 126 126H98Q60 96 60 62Z" fill="#ff7a4f" {...O} /><path d="M86 62Q86 14 112 4Q138 14 138 62Q138 96 120 126H104Q86 96 86 62Z" fill="#fff6dc" {...O} /><path d="M112 36l7 15l16 2l-12 11l4 16l-15 -8l-15 8l4 -16l-12 -11l16 -2z" fill="#ffc62e" {...O} /><path d="M98 126L102 146M126 126L122 146" {...O} /><path d="M98 146H126L123 168H101Z" fill="#b8743a" {...O} /><path d="M100 154H125" stroke="#15120f" strokeWidth="1.600" />
  </>,
  stadium: <>
    {[24, 196].map((x) => <g key={x}><path d={`M${x} 118V34`} stroke="#15120f" strokeWidth="7" strokeLinecap="round" /><path d={`M${x} 118V34`} stroke="#c9d2db" strokeWidth="3.400" strokeLinecap="round" /><path d={`M${x - 15} 14h30v22h-30z`} fill="#3b4550" {...O} />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={x - 9 + (i % 3) * 9} cy={20 + Math.floor(i / 3) * 10} r="3.400" fill="#fff6cf" />)}</g>)}
    <path d="M24 34L60 112H130ZM196 34L90 112H160Z" fill="#fff6cf" opacity=".22" />
    <path d="M8 104Q8 166 110 170T212 104Z" fill="#8d99a8" {...O} /><path d="M34 132l6 22M62 142l4 20M94 148l2 21M126 148l-2 21M158 142l-4 20M186 132l-6 22" stroke="#5f6b7a" strokeWidth="4" /><ellipse cx="110" cy="104" rx="102" ry="35" fill="#d9523f" {...O} />
    {Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2, r = i % 2 ? 1 : 0.86; return <circle key={i} cx={(110 + Math.cos(a) * 92 * r).toFixed(1)} cy={(104 + Math.sin(a) * 30 * r).toFixed(1)} r="3" fill={["#ffe14d", "#fff", "#8fd0ec", "#ffb07a"][i % 4]} />; })}
    <ellipse cx="110" cy="106" rx="70" ry="21" fill="#4fae55" {...O} /><path d="M110 85V127M40 106H46M174 106H180" stroke="#fff" strokeWidth="2" /><ellipse cx="110" cy="106" rx="17" ry="6.500" fill="none" stroke="#fff" strokeWidth="2" />
    <path d="M70 104Q94 30 128 44" stroke="#fff" strokeWidth="3" strokeDasharray="2 8" {...L} /><circle cx="138" cy="50" r="13" fill="#fff" {...O} /><path d="M138 43l6 5l-2 7h-8l-2 -7zM138 37v6M150 47l-6 1M145 61l-3 -6M131 61l3 -6M126 47l6 1" fill="#15120f" stroke="#15120f" strokeWidth="1.600" />
  </>,
  stage: <>
    <Isle top="#4a3a6b" rock="#3b2f57" dark="#2a2140" /><path d="M34 122V28H188V122" fill="#1e1735" {...O} /><path d="M62 30L34 118H86ZM111 30L84 118H138ZM160 30L136 118H188Z" fill="#ffd84d" opacity=".3" /><path d="M30 18H192V34H30Z" fill="#5a6470" {...O} />{[62, 111, 160].map((x, i) => <circle key={x} cx={x} cy="34" r="7" fill={["#ff5170", "#ffe14d", "#35c9e0"][i]} {...O} />)}
    <path d="M40 84h22v38H40zM160 84h22v38h-22z" fill="#15120f" {...O} stroke="#5a6470" />{[51, 171].map((x) => <g key={x}><circle cx={x} cy="95" r="5" fill="#5a6470" /><circle cx={x} cy="110" r="8" fill="#5a6470" /></g>)}<Who x={111} y={122} c="#ff5170" s={1.500} /><path d="M104 104l26 -14" stroke="#15120f" strokeWidth="5" strokeLinecap="round" /><ellipse cx="103" cy="105" rx="9" ry="7" fill="#d98a3a" {...O} />
  </>,
  run: <>
    <Isle /><path d="M84 139Q96 128 74 120T98 111H132Q136 118 150 124T146 139Z" fill="#4d5560" {...O} /><path d="M112 137Q118 128 112 121T114 112" stroke="#ffe14d" strokeWidth="3" strokeDasharray="6 6" {...L} />
    <path d="M62 122V44M160 122V44" stroke="#15120f" strokeWidth="9" strokeLinecap="round" /><path d="M62 122V44M160 122V44" stroke="#ff7a4f" strokeWidth="4.600" strokeLinecap="round" /><path d="M48 30H174V60H48Z" fill="#fff6dc" {...O} /><text x="111" y="52.500" textAnchor="middle" fontFamily="Bungee, system-ui, sans-serif" fontSize="19" fill="#15120f">FINISH</text>
    {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${48 + i * 9} ${i % 2 ? 60 : 65}h9v5h-9z`} fill="#15120f" />)}<path d="M48 60H174V70H48Z" fill="none" {...O} /><Who x={100} y={126} c="#3f6fd0" s={1.100} /><Who x={126} y={121} c="#ffd23f" s={.85} /><Pine x={30} y={122} /><Pine x={190} y={122} c="#3c8c4f" /><path d="M62 44L62 20L80 26L62 33M160 44V20L178 26L160 33" fill="#e2483d" {...O} />
  </>,
  map: <>
    <Puff x={196} y={70} s={.8} o={.9} /><path transform="translate(0 15)" d={SHAPE} fill="#6b4226" {...O} /><path transform="translate(0 8)" d={SHAPE} fill="#8a5a35" {...O} /><path d={SHAPE} fill="#58b55b" {...O} /><path d="M78 26Q74 60 86 78T100 104M140 50Q116 70 108 86T100 104" stroke="#7fd0f2" strokeWidth="4.500" {...L} />
    {PINS.map((p, i) => { const [x, y] = put(p); return <g key={i} transform={`translate(${x} ${y})`}><path d="M0 0Q-9 -11 -9 -17A9 9 0 0 1 9 -17Q9 -11 0 0Z" fill={i === 4 ? "#ffc62e" : "#e2483d"} {...O} strokeWidth="1.700" /><circle cy="-17" r="3.200" fill="#fff" /></g>; })}
  </>,
  world: <>
    <Puff x={30} y={156} s={1} o={.9} /><Puff x={196} y={160} s={1.1} /><circle cx="110" cy="112" r="52" fill="#3f9be0" {...O} /><path d="M72 84Q92 76 104 88T92 112Q84 128 72 126T62 104ZM118 74Q142 70 154 92Q146 102 132 96T118 74ZM122 120Q146 112 154 128Q142 150 124 152Q114 138 122 120Z" fill="#58b565" {...O} strokeWidth="1.600" />
    <path d="M94 62L106 8L118 62M98 44H114M101 30H111" {...O} strokeWidth="4" fill="none" /><path d="M36 84L60 66L66 96Z" fill="#f0c463" {...O} /><path d="M150 66L158 54L172 76Z" fill="#e2483d" {...O} /><path d="M160 78L172 62L186 74L172 92Z" fill="#fff6dc" {...O} /><path d="M166 58L178 44L196 64L184 74Z" fill="#e2483d" {...O} />
    <path d="M14 60Q60 4 150 18" stroke="#fff" strokeWidth="3" strokeDasharray="3 8" {...L} /><path d="M150 12L178 18L154 28L156 20Z" fill="#fff" {...O} />
  </>,
  camp: <>
    <ellipse cx="111" cy="134" rx="112" ry="20" fill="#35b0b6" {...O} /><path d="M10 138Q20 158 56 160Q84 174 112 172Q150 172 168 160Q204 156 212 138Q176 154 111 154T10 138Z" fill="#1c8c9c" {...O} /><ellipse cx="111" cy="128" rx="88" ry="15" fill="#f3d79b" {...O} /><path d="M18 138q12 -5 24 0M180 140q12 -5 24 0" stroke="#d8fbf5" strokeWidth="3" {...L} />
    <path d="M178 126Q168 84 176 46" stroke="#15120f" strokeWidth="11" {...L} /><path d="M178 126Q168 84 176 46" stroke="#9a6a3a" strokeWidth="6.500" {...L} /><path d="M176 46Q150 30 130 48Q152 42 176 46Q152 46 144 72Q160 52 176 46Q178 20 206 22Q188 30 176 46Q202 38 214 60Q196 48 176 46Q198 56 200 80Q190 58 176 46Z" fill="#3c9a55" {...O} /><circle cx="172" cy="52" r="5" fill="#7a4a26" {...O} /><circle cx="181" cy="54" r="5" fill="#7a4a26" {...O} />
    <path d="M50 128L88 74L128 128Z" fill="#ff8a3d" {...O} /><path d="M88 74L128 128H104Z" fill="#d9692e" {...O} /><path d="M76 128L87 92L98 128Z" fill="#3a2314" {...O} /><path d="M140 130Q132 114 143 104Q142 112 149 112Q154 122 148 130Z" fill="#ff8a1f" {...O} strokeWidth="1.600" /><path d="M134 132L156 126M136 126L154 133" stroke="#5f3b1e" strokeWidth="5" strokeLinecap="round" />
  </>,
  boat: <>
    <ellipse cx="111" cy="128" rx="104" ry="18" fill="#35b0b6" {...O} /><path d="M7 130Q16 152 48 152Q58 168 92 166Q112 180 134 166Q168 166 174 152Q206 150 215 130Q180 146 111 146T7 130Z" fill="#1c8c9c" {...O} /><path d="M48 104H170Q164 128 146 132H76Q56 128 48 104Z" fill="#b8743a" {...O} /><path d="M52 112H167" stroke="#fff6dc" strokeWidth="4" /><path d="M108 104V12" stroke="#15120f" strokeWidth="6" strokeLinecap="round" /><path d="M114 16Q164 50 158 96H114Z" fill="#fff6dc" {...O} /><path d="M102 30Q66 62 64 96H102Z" fill="#ff7a4f" {...O} /><path d="M28 134q12 -6 24 0t24 0M150 138q12 -6 24 0t24 0" stroke="#d8fbf5" strokeWidth="3.400" {...L} />
  </>,
  scuba: <>
    {[0, -479].map((x) => <g key={x} transform={`translate(${x} 0)`}><path d="M-220 158Q-160 140 -90 156T40 150T160 154T260 158V210H-220Z" fill="#d9b271" /><path d="M-220 170Q-120 158 -20 168T180 164T260 170V210H-220Z" fill="#b98f52" /></g>)}
    <path d="M150 158V116M150 138L134 122V106M150 130L168 114V98M134 114L124 104M168 106L178 96" stroke="#15120f" strokeWidth="11" {...L} /><path d="M150 158V116M150 138L134 122V106M150 130L168 114V98M134 114L124 104M168 106L178 96" stroke="#ff6f7d" strokeWidth="6.500" {...L} />
    <path d="M192 160Q186 138 196 124T190 92M206 160Q212 140 204 128T212 104" stroke="#2f9a6a" strokeWidth="6" {...L} />
    <path d="M62 132h46v24H62z" fill="#8a4a24" {...O} /><path d="M60 132Q62 112 85 112T110 132Z" fill="#b8743a" {...O} /><path d="M60 132h50" stroke="#ffc62e" strokeWidth="5" /><circle cx="85" cy="137" r="5" fill="#ffc62e" {...O} /><circle cx="54" cy="156" r="5" fill="#ffc62e" {...O} strokeWidth="1.400" /><circle cx="116" cy="158" r="5" fill="#ffc62e" {...O} strokeWidth="1.400" />
    <g><path d="M92 62Q66 42 62 56Q70 66 88 72M134 66Q156 50 160 62Q152 72 138 76" fill="#6cbf72" {...O} /><path d="M140 62Q156 50 168 58T160 74Q148 76 140 72Z" fill="#6cbf72" {...O} /><ellipse cx="114" cy="66" rx="32" ry="20" fill="#3c8c5a" {...O} /><path d="M100 54L114 50L128 54L132 68L114 78L96 68ZM114 50V34" fill="#7fc98a" {...O} stroke="#1f5a36" /><circle cx="160" cy="62" r="2.200" /></g>
    {[[40, 90, "#ffc62e"], [186, 34, "#ff8a3d"], [20, 120, "#ff6f7d"]].map(([x, y, c], i) => <g key={i} transform={`translate(${x} ${y})`}><path d="M-10 0L-22 -8V8Z" fill={c as string} {...O} strokeWidth="1.700" /><ellipse rx="13" ry="8" fill={c as string} {...O} strokeWidth="1.700" /><circle cx="6" cy="-2" r="1.800" /></g>)}
  </>,
};
export const FallArt = ({ kind }: { kind: FallKind }) => <svg className="jnf-art" viewBox="0 0 220 180" aria-hidden focusable={false}>{ART[kind]}</svg>;

/** where a ticked dream's flag is planted, as a place on its drawing, and how big */
const PLANT: Record<FallKind, [x: number, y: number, size?: number]> = { rocket: [30, 166], skydive: [34, 142], balloon: [123, 150], bungee: [96, 126], sunrise: [130, 152], snow: [126, 130], peak: [132, 15, 0.7], world: [26, 152], stadium: [112, 108], stage: [136, 124], run: [176, 128], map: [124, 46, 0.85], camp: [26, 132], boat: [108, 14, 0.7], scuba: [34, 162] };
/** the flag of a dream that's ticked */
export const DoneFlag = ({ kind }: { kind: FallKind }) => <svg className="jnf-flag" data-lf="flag" style={{ "--fx": PLANT[kind][0], "--fy": PLANT[kind][1], "--fs": PLANT[kind][2] ?? 1 } as React.CSSProperties} viewBox="0 0 54 70" aria-hidden><path d="M7 68V4" {...O} strokeWidth="6" /><path d="M7 68V4" stroke="#fff6dc" strokeWidth="2.400" strokeLinecap="round" /><path d="M9 6Q24 0 34 6T52 7L46 21L52 35Q44 38 34 33T9 34Z" fill="#ffc62e" {...O} /><path d="M19 20l7 7l12 -14" stroke="#15120f" strokeWidth="4.600" {...L} /></svg>;

/** Mini Shourobh on his way down: everything he wears for it is drawn, and the zone he's in says which shows (app/travel.css) */
export const FallHim = ({ m, u }: { m: MascotSettings; u: string }) => (
  <>
    <svg className="jnf-chute" data-lf="chute" viewBox="0 0 200 150" aria-hidden><path d="M14 76L84 148M50 74L90 148M150 74L110 148M186 76L116 148" stroke="#15120f" strokeWidth="2.600" /><path d="M6 78Q12 8 100 6T194 78Q176 64 156 76Q138 64 120 76Q100 64 80 76Q62 64 44 76Q24 64 6 78Z" fill="#ff6a2b" {...O} strokeWidth="4" /><path d="M44 76Q50 20 100 6Q72 28 80 76Q62 64 44 76ZM156 76Q150 20 100 6Q128 28 120 76Q138 64 156 76Z" fill="#fff6dc" {...O} strokeWidth="3" /></svg>
    <i className="jnf-cord" data-lf="cord" aria-hidden />
    <span className="jnf-body" data-lf="body">
      <HeroFall m={m} u={u} />
      <svg className="jnf-helmet" viewBox="14 10 212 298" aria-hidden><circle cx="120" cy="90" r="76" fill="#bfe9ff" fillOpacity=".1" {...O} strokeWidth="5" stroke="#f4f7fb" /><path d="M66 66Q76 36 104 28" stroke="#fff" strokeWidth="9" {...L} /><path d="M70 152Q120 178 170 152V166Q120 190 70 166Z" fill="#f4f7fb" {...O} strokeWidth="4" /><circle cx="120" cy="196" r="13" fill="#e2483d" {...O} strokeWidth="4" /></svg>
      <svg className="jnf-mask" viewBox="14 10 212 298" aria-hidden><path d="M152 134Q196 142 194 104V40" stroke="#15120f" strokeWidth="17" {...L} /><path d="M152 134Q196 142 194 104V40" stroke="#ffc62e" strokeWidth="10" {...L} /><path d="M70 100H78M162 100H170" {...O} strokeWidth="9" /><path d="M78 92Q78 78 92 78H148Q162 78 162 92V106Q162 122 146 122Q134 122 128 113Q120 106 112 113Q106 122 94 122Q78 122 78 106Z" fill="#8fe9ff" fillOpacity=".42" {...O} strokeWidth="6.500" /><path d="M90 88l10 -2" stroke="#fff" strokeWidth="6" {...L} /></svg>
    </span>
  </>
);
