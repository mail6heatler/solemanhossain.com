import { headParts } from "./mascotPeek";
import { MZ_SHIRTS, type MascotSettings } from "@/lib/mascot";

/**
 * The photo on a staff card or a student card that has none of its own (the owner, 2026-12-22: "use any cartoon figure or animation that suits
 * that both card and it will be default with option to upload picture"): Mini Shourobh, head and shoulders like an ID photo, his head drawn from
 * his own settings (hair, beard, skin, glasses; never a hat on an ID card) with the same shapes as on the site (mascotPeek.ts `headParts`).
 * A staff card has him in a navy blazer, white shirt and tie, and he salutes; a student card has him in a hoodie in his shirt's colour with a
 * backpack's straps, and he waves (the owner, the same day: bigger, "with a wave or salute animation").
 *
 * Drawn in the rig's own coordinates (240 × 310), cut close to his head and shoulders (`VB`). The arm is a drawing of its own laid exactly over
 * him (`.aw-fig` has the cut's shape): one curved sleeve with no joints, and a cartoon hand (a flat salute, or an open hand with spread fingers)
 * at its wrist. It has no shape at rest; AwardToonFx.tsx bends it into place frame by frame when the spotlight reaches the card (the owner:
 * stiff pieces looked "partitioned", 2026-12-22).
 */
const VB = "22 16 196 170";
const SVG = (cls: string, inner: string) => `<svg class="mz-svg ${cls}" viewBox="${VB}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">${inner}</svg>`;
const INK = "#24160f";

/** his neck; his face on the sign-in page has it too (components/admin/loginArt.ts) */
export const NECK = `<path class="zo zsk" d="M107,134 H133 V158 Q120,164 107,158 Z"/><path class="zsd" d="M107,144 Q120,154 133,144 V150 Q120,160 107,150 Z"/>`;

/** his blazer, shirt and tie; the guard at the sign-in page wears it too (components/admin/loginArt.ts) */
export const OFFICE = `${NECK}
<path class="zo" fill="#fbfbf8" d="M101,151 Q120,160 139,151 L152,200 H88 Z"/>
<path class="zo" fill="#b8323a" stroke-width="1.8" d="M116,165 H124 L130,200 H110 Z"/>
<path d="M115.4,180 L124.8,175 M114,192 L126.6,186" stroke="#fff" stroke-opacity=".35" stroke-width="2.2"/>
<path class="zo" fill="#243556" d="M20,204 C22,182 32,171 53,165 C71,159 88,155 100,152 L118,198 L121,204 Z"/>
<path class="zo" fill="#243556" d="M220,204 C218,182 208,171 187,165 C169,159 152,155 140,152 L122,198 L120,204 Z"/>
<path class="zo" fill="#18233c" stroke-width="1.8" d="M100,152 L118,198 L104,177 L92,166 L99,160 Z"/>
<path class="zo" fill="#18233c" stroke-width="1.8" d="M140,152 L122,198 L136,177 L148,166 L141,160 Z"/>
<path class="zo" fill="#fbfbf8" stroke-width="1.8" d="M106,149 L118,163 L109,168 L100,155 Z"/><path class="zo" fill="#fbfbf8" stroke-width="1.8" d="M134,149 L122,163 L131,168 L140,155 Z"/>
<path class="zo" fill="#b8323a" stroke-width="1.8" d="M115,157 H125 L123,166 H117 Z"/>
<path d="M151,183 H167" stroke="rgba(0,0,0,.4)" stroke-width="1.8"/><path class="zo" fill="#fbfbf8" stroke-width="1.4" d="M154,183 L166,183 L164,176 L160,179 L157,175 Z"/>
<path d="M36,180 Q44,172 54,169 M204,180 Q196,172 186,169" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none" stroke-linecap="round"/>`;

const STUDENT = `<path class="zo" style="fill:var(--mz-shirt-dk)" d="M84,166 C86,148 102,139 120,139 C138,139 154,148 156,166 Q138,157 120,157 Q102,157 84,166 Z"/>
${NECK}
<path class="zo" style="fill:var(--mz-shirt)" d="M20,204 C22,182 32,171 53,165 C73,159 92,155 104,153 Q120,163 136,153 C148,155 167,159 187,165 C208,171 218,182 220,204 Z"/>
<path d="M104,154 Q120,167 136,154" style="stroke:var(--mz-shirt-dk)" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M112,163 Q110,175 111,190 M128,163 Q130,175 129,190" stroke="#f4f1e8" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path class="zo" fill="#2e3340" d="M42,171 Q53,162 66,163 L75,204 H56 Z"/><path class="zo" fill="#2e3340" d="M198,171 Q187,162 174,163 L165,204 H184 Z"/>
<circle cx="146" cy="179" r="7.5" fill="#ffc23a" stroke="${INK}" stroke-width="1.4"/><text x="146" y="181.6" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="7" fill="${INK}">&lt;/&gt;</text>`;

/**
 * The arm: its ink and its sleeve are the same curve (AwardToonFx.tsx writes it from the shoulder to the wrist), and the hand is drawn with
 * its wrist at 0,0 pointing along +x, so it can be placed and turned at the end of the curve. The cuff covers where the sleeve ends.
 */
const arm = (sleeve: string, w: number, hand: string) => SVG("aw-arm", `<path class="aw-a-ink" fill="none" stroke="${INK}" stroke-width="${w + 4.8}" stroke-linecap="round"/><path class="aw-a-sl" fill="none" style="stroke:${sleeve}" stroke-width="${w}" stroke-linecap="round"/><g class="aw-a-hand">${hand}</g>`);

/** a flat hand, fingers together, its shirt's white cuff at the wrist */
const SALUTE = arm("#243556", 19, `<ellipse class="zo" fill="#fbfbf8" cx="-3" cy="0" rx="6" ry="10.5" stroke-width="1.8"/>
<path class="zo zsk" d="M-2,-7.5 C7,-9.5 18,-9 25,-6.5 C30.5,-4.5 30.5,4.5 25,6.5 C18,9 7,9.5 -2,7.5 Z"/>
<path d="M13,-2.6 L26.5,-2.2 M13,2.4 L26.5,2.2" stroke="rgba(90,35,15,.4)" stroke-width="1.4" stroke-linecap="round"/>`);

/** an open hand, fingers spread and the thumb toward his head, the hoodie's ribbed cuff at the wrist */
const FINGERS = "M15,-5 L25,-15 M17,-2 L30,-6 M17,2 L30,5 M15,5 L25,13 M6,-7 L1,-17";
const WAVE = arm("var(--mz-shirt)", 18, `<ellipse class="zo" style="fill:var(--mz-shirt-dk)" cx="-3" cy="0" rx="6" ry="10" stroke-width="1.8"/>
<path d="${FINGERS}" fill="none" stroke="${INK}" stroke-width="8.6" stroke-linecap="round"/><ellipse class="zo zsk" cx="11" cy="0" rx="11" ry="10.5"/><path d="${FINGERS}" fill="none" style="stroke:var(--mz-skin)" stroke-width="4.6" stroke-linecap="round"/>`);

/** his colours, for any drawing made of these shapes */
export const toonVars = (m: MascotSettings) => { const shirt = MZ_SHIRTS[m.shirt] ?? MZ_SHIRTS.teal; return { "--mz-skin": m.skin, "--mz-hair": "#2a1b15", "--mz-beard": "#6b3b26", "--mz-ink": INK, "--mz-acc": "#ff5a46", "--mz-shirt": shirt[0], "--mz-shirt-dk": shirt[1] } as React.CSSProperties; };

export default function AwardToon({ m, kind, u }: { m: MascotSettings; kind: "office" | "student"; /** makes the drawing's ids its own on the page */ u: string }) {
  const head = headParts({ ...m, hat: "none" }, u);
  const fig = SVG("aw-toon-svg", `<defs>${head.defs}</defs>${kind === "office" ? OFFICE : STUDENT}${head.shapes}`) + (kind === "office" ? SALUTE : WAVE);
  return (
    <span className={`aw-toon ${kind}`} style={toonVars(m)} aria-hidden="true">
      <span className="aw-fig" dangerouslySetInnerHTML={{ __html: fig }} />
      <i className="aw-flash" />
    </span>
  );
}
