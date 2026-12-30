import { readFile } from "fs/promises";
import { join } from "path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { ReactNode } from "react";
import { queryOne } from "./db";
import { MOODS, SKIN_INFO, type SiteSettings, type Skin } from "./settings";
import { PREVIEW, siteOrigin } from "./preview";
import { GROTESK, SYNE } from "./previewWidths";

// Draws the 1200 × 630 pictures apps show under a shared link (see lib/preview.ts). The words are set by next/og, which knows only
// flexbox and has no blur, so every photo is prepared with sharp first: turned the right way up, sized, softened for the background.
// The owner's rules hold here too: a photo is always whole, as a print with a white edge on a soft copy of itself, with nothing over it.

const { w: W, h: H } = PREVIEW;
type Look = { bg: string; fg: string; sub: string; line: string; mint: string; on: string };
/** The classic themes' hero colours (app/site.css). A theme without its own accent wears the Mood's. */
const LOOKS: Partial<Record<Skin, Omit<Look, "mint" | "on"> & { mint?: string; on?: string }>> = {
  day: { bg: "#1a1a1a", fg: "#f5f2ee", sub: "#b8b3ac", line: "#3a3a37" },
  night: { bg: "#060a08", fg: "#e7f3ec", sub: "#a9bdb1", line: "#1f2e26" },
  techy: { bg: "#05070a", fg: "#c9d4e2", sub: "#95a3b6", line: "#1b2431" },
  playful: { bg: "#2a1840", fg: "#fff6e6", sub: "#d9cdea", line: "#4a3566" },
  sunset: { bg: "#1d0d22", fg: "#fff1e8", sub: "#f1cfc4", line: "#4d2840", mint: "#ff8a5b", on: "#1b1020" },
  ocean: { bg: "#041019", fg: "#e3f4fb", sub: "#b2d0de", line: "#15384f", mint: "#3fd8d0", on: "#04161f" },
  forest: { bg: "#1d2a1c", fg: "#f1efe4", sub: "#cfd6c3", line: "#374634", mint: "#6fa645", on: "#10180d" },
  paper: { bg: "#f6f3ea", fg: "#141414", sub: "#33312d", line: "#cfc9ba", mint: "#c8341f", on: "#ffffff" },
  retro: { bg: "#0d0020", fg: "#fbefff", sub: "#e4d0fa", line: "#3f1a72", mint: "#ff3cac", on: "#12002a" },
  candy: { bg: "#ffe9f4", fg: "#3b2a4a", sub: "#5a4868", line: "#f0c9df", mint: "#ff8fc7", on: "#3b2a4a" },
};
export function lookFor(s: SiteSettings): Look {
  const own = LOOKS[s.defaultTheme], l = own ?? LOOKS.day!;
  return { bg: l.bg, fg: l.fg, sub: l.sub, line: l.line, mint: l.mint ?? (own ? undefined : SKIN_INFO[s.defaultTheme]?.c[1]) ?? MOODS[s.mood]?.color ?? "#7ee8a2", on: l.on ?? "#1a1a1a" };
}

// ---------- words ----------
/** Scripts whose letters join or stack (Bangla, Arabic, Hindi…) can't be drawn here properly; the app shows them under the picture anyway. */
const words = (t: string) => (/[\u0590-\u08ff\u0900-\u0dff\u0e00-\u0fff\u1000-\u109f\u1780-\u17ff]/.test(t) ? "" : t.replace(/[*_`]+/g, "").replace(/\s+/g, " ").trim());
const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n).replace(/\s\S*$/, "").replace(/[\s.,;:·—-]+$/, "") + "…" : t);
const FONTS = { Syne: SYNE, Grotesk: GROTESK };
/** A word's width at size 1. Emojis are drawn a full size wide. */
const wide = (t: string, font: keyof typeof FONTS) => { const f = FONTS[font]; let n = 0; for (const ch of t) { const c = ch.codePointAt(0)!; n += c > 0x2fff ? 1000 : f.w[c - f.from] || f.d; } return n / 1000; };
/** The biggest size at which the words fit `width` in `lines` lines, with the longest word whole. */
function fit(text: string, font: keyof typeof FONTS, width: number, lines: number, max: number, min: number, room = 999) {
  for (let size = max; size > min; size -= 2) {
    const used = rows(text, font, width, size);
    if (used <= lines && used * size * 1.08 <= room) return size;
  }
  return min;
}
/** How many lines the words take; none at all (Infinity) if one of them is wider than a line. */
function rows(text: string, font: keyof typeof FONTS, width: number, size: number) {
  const list = text.split(" ").map((x) => wide(x, font)), gap = wide(" ", font), per = (width * 0.985) / size;
  if (list.some((x) => x > per)) return Infinity;
  let used = 1, at = 0;
  for (const x of list) { if (at && at + gap + x > per) { used++; at = x; } else at += (at ? gap : 0) + x; }
  return used;
}
/** The height left for a title between the label at the top and the address at the bottom, once the line under it has its place. */
const roomFor = (sub: string, width: number, extra = 0) => 394 - extra - (sub ? 20 + Math.min(6, rows(sub, "Grotesk", width, 28)) * 28 * 1.34 : 0);

/** A title in the wide display font, or in the narrower one when it's long or one of its words wouldn't fit well. */
function heading(text: string, long: number, width: number, lines: number, max: number, room: number) {
  const big = fit(text, "Syne", width, lines, max, 24, room);
  return text.length <= long && big >= 36 ? { font: "Syne" as const, size: big } : { font: "Grotesk" as const, size: fit(text, "Grotesk", width, text.length > 80 ? lines + 2 : lines, max, 24, room) };
}

// ---------- pictures ----------
async function load(url: string): Promise<Buffer | null> {
  try {
    const mine = /^\/media\/([0-9a-f]{32})$/.exec(url);
    if (mine) {
      const f = await queryOne("SELECT data, mime FROM files WHERE id = $1", [mine[1]]);
      return f && String(f.mime).startsWith("image/") ? Buffer.from(f.data as Uint8Array) : null;
    }
    const own = url.startsWith("/projects/"); // the project cards' pictures, which come with the site itself
    if (!own && !/^https:\/\//i.test(url)) return null;
    const r = await fetch(own ? siteOrigin() + url : url, { signal: AbortSignal.timeout(9000) });
    if (!r.ok || Number(r.headers.get("content-length") ?? 0) > 25_000_000) return null;
    return Buffer.from(await r.arrayBuffer());
  } catch { return null; }
}
const open = (b: Buffer) => sharp(b, { limitInputPixels: 80_000_000, failOn: "none" }).rotate();
const uri = (b: Buffer, mime: string) => `data:${mime};base64,${b.toString("base64")}`;
type Pic = { src: string; w: number; h: number };
async function shape(b: Buffer) {
  const m = await sharp(b, { limitInputPixels: 80_000_000, failOn: "none" }).metadata();
  const turned = (m.orientation ?? 1) >= 5;
  return { w: (turned ? m.height : m.width) || 1, h: (turned ? m.width : m.height) || 1, alpha: !!m.hasAlpha };
}
/** A photo at exactly this size. The size is always worked out from its own shape, so nothing is cut. */
async function sized(b: Buffer, w: number, h: number): Promise<Pic> {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  return { src: uri(await open(b).resize(w, h, { fit: "fill" }).flatten({ background: "#ffffff" }).jpeg({ quality: 90 }).toBuffer(), "image/jpeg"), w, h };
}
const soft = async (b: Buffer, dim: number) => uri(await open(b).resize(300, 158, { fit: "cover" }).flatten({ background: "#777777" }).blur(9).modulate({ brightness: dim }).resize(W, H).jpeg({ quality: 78 }).toBuffer(), "image/jpeg");

/** The owner's photo: a cut-out loses its empty edges and stands on the picture's floor; any other photo is a print. */
async function person(url: string, maxW: number, maxH: number) {
  const b = url ? await load(url) : null;
  if (!b) return null;
  let src = b, info = await shape(b);
  if (info.alpha) {
    const clear = !(await sharp(b).stats()).isOpaque;
    if (clear) { src = await open(b).trim({ threshold: 12 }).png().toBuffer(); info = { ...(await shape(src)), alpha: true }; } else info.alpha = false;
  }
  const k = Math.min(maxW / info.w, maxH / info.h), w = Math.round(info.w * k), h = Math.round(info.h * k);
  if (!info.alpha) return { cutout: false, pic: await sized(src, w * 0.86, h * 0.86) };
  return { cutout: true, pic: { src: uri(await sharp(src).resize(w, h).png().toBuffer(), "image/png"), w, h } };
}

/** Up to three photos beside each other or in rows, whole and never over one another: the arrangement that shows them biggest. */
function collage(shapes: number[], w: number, h: number, gap: number) {
  type Box = { x: number; y: number; w: number; h: number };
  const rows = (sets: number[][]): Box[] => {
    const hs = sets.map((r) => (w - gap * (r.length - 1)) / r.reduce((a, i) => a + shapes[i], 0));
    const k = Math.min(1, (h - gap * (sets.length - 1)) / hs.reduce((a, b) => a + b, 0)), out: Box[] = [];
    let y = (h - hs.reduce((a, b) => a + b * k, 0) - gap * (sets.length - 1)) / 2;
    sets.forEach((r, n) => {
      const rh = hs[n] * k, tot = r.reduce((a, i) => a + shapes[i] * rh, 0) + gap * (r.length - 1);
      let x = (w - tot) / 2;
      for (const i of r) { out[i] = { x, y, w: shapes[i] * rh, h: rh }; x += shapes[i] * rh + gap; }
      y += rh + gap;
    });
    return out;
  };
  // the first on its own beside the other two, one above the other
  const side = (): Box[] => {
    const [a, b, c] = shapes, inv = 1 / b + 1 / c;
    // both columns the same height t: t·a + gap + (t − gap)/inv = w
    const t = Math.min(h, (w - gap + gap / inv) / (a + 1 / inv)), cw = (t - gap) / inv, x = (w - t * a - gap - cw) / 2, y = (h - t) / 2;
    return [{ x, y, w: t * a, h: t }, { x: x + t * a + gap, y, w: cw, h: cw / b }, { x: x + t * a + gap, y: y + cw / b + gap, w: cw, h: cw / c }];
  };
  const tries = shapes.length === 1 ? [rows([[0]])] : shapes.length === 2 ? [rows([[0, 1]]), rows([[0], [1]])] : [rows([[0, 1, 2]]), rows([[0], [1, 2]]), rows([[0, 1], [2]]), side()];
  const worth = (b: Box[]) => Math.min(...b.map((x) => x.w * x.h)) * 2 + b.reduce((a, x) => a + x.w * x.h, 0);
  return tries.sort((a, b) => worth(b) - worth(a))[0];
}

// ---------- pieces ----------
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 800; style: "normal" }[]> | null = null;
const loadFonts = () => (fonts ??= Promise.all([
  readFile(join(process.cwd(), "assets/preview/syne-800.ttf")), readFile(join(process.cwd(), "assets/preview/space-grotesk-500.ttf")), readFile(join(process.cwd(), "assets/preview/space-grotesk-700.ttf")),
]).then(([a, b, c]) => [{ name: "Syne", data: a, weight: 800 as const, style: "normal" as const }, { name: "Grotesk", data: b, weight: 500 as const, style: "normal" as const }, { name: "Grotesk", data: c, weight: 700 as const, style: "normal" as const }])
  .catch((e) => { fonts = null; throw e; }));

const Rings = ({ x, y, l }: { x: number; y: number; l: Look }) => (<>
  {[330, 420, 520, 630].map((r, i) => <div key={r} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, border: `2px solid ${l.mint}`, opacity: [0.34, 0.22, 0.14, 0.08][i] }} />)}
</>);
const Sticker = ({ e, x, y, s, turn, l }: { e: string; x: number; y: number; s: number; turn: number; l: Look }) => (
  <div style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s * 0.28, background: "#fffdf8", border: `${Math.max(3, Math.round(s * 0.04))}px solid ${l.on}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: s * 0.52, transform: `rotate(${turn}deg)` }}>{e}</div>
);
const Address = ({ host, l }: { host: string; l: Look }) => (
  <div style={{ display: "flex", alignItems: "center", fontSize: 25, fontWeight: 700, color: l.fg }}>
    <div style={{ width: 14, height: 14, borderRadius: 7, background: l.mint, marginRight: 13 }} />{host}
  </div>
);
const Print = ({ p, x, y, edge }: { p: Pic; x: number; y: number; edge: number }) => (
  <div style={{ position: "absolute", left: x, top: y, width: p.w + edge * 2, height: p.h + edge * 2, background: "#ffffff", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 18px 44px rgba(0,0,0,.42)" }}>
    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
    <img src={p.src} width={p.w} height={p.h} style={{ borderRadius: 3 }} />
  </div>
);
const Chip = ({ emoji, label, l }: { emoji: string; label: string; l: Look }) => (
  <div style={{ display: "flex", alignItems: "center", alignSelf: "flex-start", background: l.mint, color: l.on, borderRadius: 99, padding: "9px 22px", fontSize: 25, fontWeight: 700 }}>
    {emoji ? <div style={{ display: "flex", marginRight: label ? 11 : 0 }}>{emoji}</div> : null}{label}
  </div>
);
/** The column of words: a chip on top, the title and its line in the middle, the address at the bottom. */
function Column({ w, top, title, font, size, sub, host, l, children }: { w: number; top: ReactNode; title: string; font: "Syne" | "Grotesk"; size: number; sub: string; host: string; l: Look; children?: ReactNode }) {
  return (
    <div style={{ position: "absolute", left: 66, top: 56, width: w, height: H - 112, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex" }}>{top}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {title ? <div style={{ display: "flex", fontFamily: font, fontWeight: font === "Syne" ? 800 : 700, fontSize: size, lineHeight: 1.08, letterSpacing: "-0.015em", color: l.fg }}>{title}</div> : null}
        {sub ? <div style={{ display: "flex", marginTop: 20, fontSize: 28, lineHeight: 1.34, fontWeight: 500, color: l.sub }}>{sub}</div> : null}
        {children}
      </div>
      <Address host={host} l={l} />
    </div>
  );
}

/** Draws it as a JPEG: WhatsApp skips pictures much over 300 KB. */
async function draw(l: Look, body: ReactNode) {
  const png = await new ImageResponse(<div style={{ width: W, height: H, display: "flex", position: "relative", overflow: "hidden", background: l.bg, fontFamily: "Grotesk", fontWeight: 500 }}>{body}</div>, { width: W, height: H, fonts: await loadFonts() }).arrayBuffer();
  const b = Buffer.from(png);
  let out = await sharp(b).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  if (out.length > 290_000) out = await sharp(b).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
  return out;
}

// ---------- the pictures ----------
/** The owner's own picture: filling the shape if it nearly has it, otherwise whole on a soft copy of itself. */
export async function drawOwn(url: string) {
  const b = await load(url);
  if (!b) return null;
  const s = await shape(b), r = s.w / s.h;
  if (Math.abs(r / (W / H) - 1) < 0.06) return open(b).resize(W, H, { fit: "cover" }).flatten({ background: "#ffffff" }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  const back = await open(b).resize(300, 158, { fit: "cover" }).flatten({ background: "#777777" }).blur(9).modulate({ brightness: 0.6 }).resize(W, H).toBuffer();
  const front = await open(b).resize(W, H, { fit: "inside" }).toBuffer();
  return sharp(back).composite([{ input: front, gravity: "centre" }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

export async function drawHome(s: SiteSettings, host: string, stickers: string[]) {
  const l = lookFor(s), me = await person(s.avatarUrl, 590, 574), cx = 872;
  const name = words(s.fullName || s.nickname), colW = 520, size = fit(name, "Syne", colW, 2, 92, 44);
  const lines = [words(s.headline1), words(s.headline2)].filter(Boolean), spots = [[588, 96, 88, -10], [1078, 74, 96, 9], [1096, 318, 80, -7], [560, 352, 78, 8]];
  return draw(l, <>
    <Rings x={cx} y={400} l={l} />
    <div style={{ position: "absolute", left: cx - 252, top: 400 - 252, width: 504, height: 504, borderRadius: 252, background: l.mint }} />
    {stickers.slice(0, 4).map((e, i) => <Sticker key={i} e={e} x={spots[i][0]} y={spots[i][1]} s={spots[i][2]} turn={spots[i][3]} l={l} />)}
    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
    {me ? (me.cutout ? <img src={me.pic.src} width={me.pic.w} height={me.pic.h} style={{ position: "absolute", left: cx - me.pic.w / 2, top: H - me.pic.h }} /> : <Print p={me.pic} edge={12} x={cx - me.pic.w / 2 - 12} y={(H - me.pic.h) / 2 - 12} />) : null}
    <Column w={colW} l={l} host={host} top={<Chip emoji="" label={cut(words(s.siteTitle), 34)} l={l} />} title={name} font="Syne" size={size} sub="">
      <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
        {lines.map((t, i) => <div key={i} style={{ display: "flex", fontSize: fit(t, "Grotesk", colW, 1, 33, 20), lineHeight: 1.35, fontWeight: i ? 700 : 500, color: i ? l.mint : l.sub }}>{t}</div>)}
      </div>
    </Column>
  </>);
}

export async function drawSection(s: SiteSettings, host: string, sec: { title: string; subtitle: string; nav_label: string; nav_emoji: string; chat: boolean }, urls: string[]) {
  const l = lookFor(s), files = (await Promise.all(urls.map(load))).filter((b): b is Buffer => !!b);
  const me = sec.chat || !files.length ? await person(sec.chat ? s.connect.face || s.avatarUrl : "", 560, 560) : null;
  const colW = files.length || me ? 500 : 760, title = words(sec.title), sub = cut(words(sec.subtitle), 120), size = fit(title, "Syne", colW, 3, 78, 36, roomFor(sub, colW)), cx = 872, edge = 9, area = { x: 620, y: 48, w: 532, h: H - 96 };
  let prints: ReactNode = null;
  if (files.length && !me) {
    const shapes = await Promise.all(files.map(shape)), boxes = collage(shapes.map((x) => x.w / x.h), area.w, area.h, 20);
    // each cell loses its white edge evenly, and the photo keeps its own shape inside it
    const pics = await Promise.all(files.map((b, i) => { const k = Math.min((boxes[i].w - edge * 2) / shapes[i].w, (boxes[i].h - edge * 2) / shapes[i].h); return sized(b, shapes[i].w * k, shapes[i].h * k); }));
    prints = pics.map((p, i) => <Print key={i} p={p} edge={edge} x={area.x + boxes[i].x + (boxes[i].w - p.w) / 2 - edge} y={area.y + boxes[i].y + (boxes[i].h - p.h) / 2 - edge} />);
  }
  return draw(l, <>
    <Rings x={cx} y={315} l={l} />
    {me?.cutout ? <div style={{ position: "absolute", left: cx - 240, top: 150, width: 480, height: 480, borderRadius: 240, background: l.mint }} /> : null}
    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
    {me ? (me.cutout ? <img src={me.pic.src} width={me.pic.w} height={me.pic.h} style={{ position: "absolute", left: cx - me.pic.w / 2, top: H - me.pic.h }} /> : <Print p={me.pic} edge={12} x={cx - me.pic.w / 2 - 12} y={(H - me.pic.h) / 2 - 12} />) : null}
    {prints}
    {!files.length && !me ? <Sticker e={sec.nav_emoji || "✨"} x={850} y={190} s={250} turn={8} l={l} /> : null}
    <Column w={colW} l={l} host={host} top={<Chip emoji={sec.nav_emoji} label={words(sec.nav_label)} l={l} />} title={title} font="Syne" size={size} sub={sub} />
  </>);
}

export async function drawItem(s: SiteSettings, host: string, sec: { nav_label: string; nav_emoji: string }, it: { title: string; subtitle: string; text: string; options: string[] }, urls: string[]) {
  const l = lookFor(s);
  let b: Buffer | null = null;
  for (const u of urls.slice(0, 3)) if ((b = await load(u))) break;
  // a title that can't be drawn here (Bangla) leaves the section's name, never an empty picture
  const title = cut(words(it.title) || words(sec.nav_label), 140), chip = <Chip emoji={sec.nav_emoji} label={words(sec.nav_label)} l={l} />;
  if (b) {
    const f = await shape(b), edge = 12, k = Math.min((630 - edge * 2) / f.w, (534 - edge * 2) / f.h), p = await sized(b, f.w * k, f.h * k);
    const x = W - 56 - p.w - edge * 2, colW = Math.min(620, x - 66 - 44), sub = cut(words(it.subtitle), title.length > 80 ? 60 : 96), t = heading(title, 44, colW, 4, 66, roomFor(sub, colW));
    // white words on the photo's own colours, darkened: the same on every theme
    const on: Look = { ...l, fg: "#ffffff", sub: "rgba(255,255,255,.86)" };
    return draw(l, <>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={await soft(b, 0.5)} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "linear-gradient(90deg, rgba(8,8,10,.74), rgba(8,8,10,.5) 45%, rgba(8,8,10,.16))" }} />
      <Print p={p} edge={edge} x={x} y={(H - p.h) / 2 - edge} />
      <Column w={colW} l={on} host={host} top={chip} title={title} font={t.font} size={t.size} sub={sub} />
    </>);
  }
  const colW = 780, opts = it.options.map(words).filter(Boolean).slice(0, 4), sub = cut(words(it.subtitle) || (opts.length ? "" : words(it.text)), 170), t = heading(title, 60, colW, 4, 74, roomFor(sub, colW, opts.length ? 84 : 0));
  return draw(l, <>
    <Rings x={1010} y={315} l={l} />
    <Sticker e={sec.nav_emoji || "✨"} x={898} y={204} s={222} turn={8} l={l} />
    <Column w={colW} l={l} host={host} top={chip} title={title} font={t.font} size={t.size} sub={sub}>
      {opts.length ? <div style={{ display: "flex", flexWrap: "wrap", marginTop: 24 }}>{opts.map((o, i) => <div key={i} style={{ display: "flex", border: `3px solid ${l.mint}`, borderRadius: 99, padding: "9px 24px", fontSize: 27, fontWeight: 700, color: l.fg, marginRight: 14, marginBottom: 12 }}>{cut(o, 34)}</div>)}</div> : null}
    </Column>
  </>);
}
