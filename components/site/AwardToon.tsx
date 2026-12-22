import { headParts } from "./mascotPeek";
import { MZ_SHIRTS, type MascotSettings } from "@/lib/mascot";

/**
 * The photo on a staff card or a student card that has none of its own (the owner, 2026-12-22: "use any cartoon figure or animation that suits
 * that both card and it will be default with option to upload picture"): Mini Shourobh, head and shoulders like an ID photo, his head drawn from
 * his own settings (hair, beard, skin, glasses; never a hat on an ID card) with the same shapes as on the site (mascotPeek.ts `headParts`).
 * A staff card has him in a navy blazer, white shirt and tie; a student card in a hoodie in his shirt's colour, with a backpack's straps.
 * The picture or Staff card photo uploaded in the dashboard takes his place. Drawn in the rig's own coordinates (240 × 310), cut to his bust.
 * What moves is app/site.css "the ID photo's cartoon", under `awardfx`: only the card the spotlight is at.
 */
const NECK = `<path class="zo zsk" d="M107,134 H133 V162 Q120,170 107,162 Z"/><path class="zsd" d="M107,144 Q120,156 133,144 V151 Q120,162 107,151 Z"/>`;

const OFFICE = `${NECK}
<path class="zo" fill="#fbfbf8" d="M100,154 Q120,164 140,154 L152,246 H88 Z"/>
<path class="zo" fill="#b8323a" stroke-width="1.8" d="M116,169 H124 L129,214 L120,226 L111,214 Z"/>
<path d="M115.6,186 L124.6,181 M114.6,200 L125.8,194" stroke="#fff" stroke-opacity=".35" stroke-width="2.2"/>
<path class="zo" fill="#243556" d="M36,246 C36,204 44,186 63,176 C77,168 90,162 101,157 L120,214 L122,246 Z"/>
<path class="zo" fill="#243556" d="M204,246 C204,204 196,186 177,176 C163,168 150,162 139,157 L120,214 L120,246 Z"/>
<path class="zo" fill="#18233c" stroke-width="1.8" d="M101,157 L120,214 L104,186 L91,170 L98,164 Z"/>
<path class="zo" fill="#18233c" stroke-width="1.8" d="M139,157 L120,214 L136,186 L149,170 L142,164 Z"/>
<path class="zo" fill="#fbfbf8" stroke-width="1.8" d="M106,152 L118,167 L109,172 L100,159 Z"/><path class="zo" fill="#fbfbf8" stroke-width="1.8" d="M134,152 L122,167 L131,172 L140,159 Z"/>
<path class="zo" fill="#b8323a" stroke-width="1.8" d="M115,161 H125 L123,170 H117 Z"/>
<circle cx="120" cy="230" r="2.6" fill="#0d1424"/>
<path d="M146,198 H166" stroke="rgba(0,0,0,.4)" stroke-width="1.8"/><path class="zo" fill="#fbfbf8" stroke-width="1.4" d="M149,198 L163,198 L161,190 L157,194 L153,189 Z"/>
<path d="M52,190 Q60,184 70,182 M188,190 Q180,184 170,182" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none" stroke-linecap="round"/>`;

const STUDENT = `<path class="zo" style="fill:var(--mz-shirt-dk)" d="M84,170 C86,150 102,140 120,140 C138,140 154,150 156,170 Q138,160 120,160 Q102,160 84,170 Z"/>
${NECK}
<path class="zo" style="fill:var(--mz-shirt)" d="M36,246 C36,204 44,186 63,176 C79,168 94,161 105,158 Q120,168 135,158 C146,161 161,168 177,176 C196,186 204,204 204,246 Z"/>
<path d="M105,159 Q120,172 135,159" style="stroke:var(--mz-shirt-dk)" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M112,168 Q110,182 111,198 M128,168 Q130,182 129,198" stroke="#f4f1e8" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M111,199 v6 M129,199 v6" stroke="#c9ced8" stroke-width="3.4" stroke-linecap="round"/>
<path d="M90,236 Q120,229 150,236" style="stroke:var(--mz-shirt-dk)" stroke-width="2.4" fill="none"/>
<path class="zo" fill="#2e3340" d="M57,181 Q66,172 77,174 L87,246 H70 Z"/><path class="zo" fill="#2e3340" d="M183,181 Q174,172 163,174 L153,246 H170 Z"/>
<rect x="72" y="208" width="13" height="8" rx="2" fill="#c9ced8" stroke="#24160f" stroke-width="1.4"/><rect x="155" y="208" width="13" height="8" rx="2" fill="#c9ced8" stroke="#24160f" stroke-width="1.4"/>
<circle cx="142" cy="214" r="7.5" fill="#ffc23a" stroke="#24160f" stroke-width="1.4"/><text x="142" y="216.6" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="7" fill="#24160f">&lt;/&gt;</text>`;

export default function AwardToon({ m, kind, u }: { m: MascotSettings; kind: "office" | "student"; /** makes the drawing's ids its own on the page */ u: string }) {
  const head = headParts({ ...m, hat: "none" }, u);
  const shirt = MZ_SHIRTS[m.shirt] ?? MZ_SHIRTS.teal;
  const vars = { "--mz-skin": m.skin, "--mz-hair": "#2a1b15", "--mz-beard": "#6b3b26", "--mz-ink": "#24160f", "--mz-acc": "#ff5a46", "--mz-shirt": shirt[0], "--mz-shirt-dk": shirt[1] } as React.CSSProperties;
  const svg = `<svg class="mz-svg aw-toon-svg" viewBox="34 12 172 232" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><defs>${head.defs}</defs>${kind === "office" ? OFFICE : STUDENT}${head.shapes}</svg>`;
  return (
    <span className={`aw-toon ${kind}`} style={vars} aria-hidden="true">
      <span className="aw-toon-fig" dangerouslySetInnerHTML={{ __html: svg }} />
      <i className="aw-flash" />
    </span>
  );
}
