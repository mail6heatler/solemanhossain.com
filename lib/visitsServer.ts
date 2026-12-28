// The visitor log's server side (2026-12-27; lib/visits.ts has the shared parts). The recorder on the site (components/site/visitLogEngine.ts)
// checks in at /api/visit; reactions, comments, votes and messages are noted here by the server itself (noteAct), so nothing about them has to
// be trusted from a browser. Reading and deleting is for the dashboard only: app/visitorActions.ts calls requireAdmin first.
import { cookies } from "next/headers";
import { after } from "next/server";
import { gunzipSync, gzipSync } from "zlib";
import { query, queryOne, type Row } from "@/lib/db";
import { getSections, getSettings } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { layoutIcon, type SiteSettings } from "@/lib/settings";
import { avSay } from "@/lib/avatars";
import { linkBrand } from "@/lib/connectLook";
import { RESERVED_SLUGS, SLUG_RE } from "@/lib/ops";
import { getSecret, ipOf, telegram, toBin } from "@/lib/opsServer";
import {
  nearTown, NO_DEVICE, readDevice, shortId, sourceOf, srcSay, VLOG_MAX,
  type VSure, type VAlike, type VBox, type VCharts, type VChunk, type VDevice, type VFilter, type VFull, type VKind, type VLinks, type VList, type VPlay, type VRow, type VStep, type VVisit,
} from "@/lib/visits";

const ID = /^[a-f0-9]{16,32}$/, VISIT = /^[a-f0-9]{16}$/, PL = /^[a-f0-9]{8}$/, SLUG = /^[\w-]{1,80}$/;
const BOT = /bot|crawl|spider|preview|headless|lighthouse|facebookexternalhit|slurp|python|curl|wget/i;
/** the visitor's id again, in a cookie only the server can read: Safari forgets localStorage after a week, this lasts about a year */
export const VISITOR_COOKIE = "lc_v";
export const YEAR = 60 * 60 * 24 * 400;
/** someone counts as here while the page checked in this lately (it does every 20 s) */
const HERE = "open AND last_at > NOW() - INTERVAL '50 seconds'";

const iso = (v: unknown) => new Date(v as string).toISOString();
const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
const one = (s: unknown, max: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const country = (cc: string) => { try { return cc ? new Intl.DisplayNames(["en"], { type: "region" }).of(cc) ?? "" : ""; } catch { return ""; } };

// ---------- recording ----------
const busy = new Map<string, { t: number; n: number }>();
/** a page open in one tab checks in about 3 times a minute; far more than that from one address is a script */
export function flooding(ip: string) {
  const now = Date.now(), b = busy.get(ip);
  if (!b || now - b.t > 60_000) { if (busy.size > 5000) busy.clear(); busy.set(ip, { t: now, n: 1 }); return false; }
  return ++b.n > 240;
}

export const isBot = (h: Headers) => BOT.test((h.get("user-agent") ?? "").slice(0, 600));
/** asked by the site's own pages, not by another website */
export function fromHere(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === (req.headers.get("host") ?? ""); } catch { return false; }
}
/** what a browser tells about itself when asked */
export type Hints = { id?: unknown; dev?: { model?: unknown; plat?: unknown; platver?: unknown; w?: unknown; h?: unknown; langs?: unknown; touch?: unknown } | unknown };
type Seen = SiteSettings["ops"]["vlog"];
/**
 * Which browser this is (its cookie, else the id it sent, else `spare`), and what it says about itself, with whatever is switched off left out.
 * `keep` writes that into its row. Shared by the recorder and the Terms box, so both know it by the same id. `anew`: someone the owner deleted, who
 * starts over as a new visitor, whatever their browser says it was called.
 */
export async function browserOf(req: Request, b: Hints, cfg: Seen, spare = "", anew = false) {
  const h = req.headers, jar = await cookies(), kept = jar.get(VISITOR_COOKIE)?.value ?? "";
  const id = !anew && ID.test(kept) ? kept : !anew && ID.test(String(b.id)) ? String(b.id) : spare || Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join("");
  if (kept !== id) jar.set(VISITOR_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: YEAR, secure: process.env.NODE_ENV === "production" });
  const was = await queryOne("SELECT id, main, me, notme, device FROM visitors WHERE id=$1", [id]);
  const cc = cfg.ip ? (h.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2) : "";
  const at = { ip: cfg.ip ? ipOf(h).slice(0, 60) : "", city: cfg.ip ? one(dec(h.get("x-vercel-ip-city") ?? ""), 60) : "", country: country(cc) };
  let device: VDevice | null = null;
  if (b.dev && typeof b.dev === "object" && cfg.device) {
    const d = b.dev as Record<string, unknown>, num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);
    device = readDevice({ ua: (h.get("user-agent") ?? "").slice(0, 600), model: one(d.model, 60), plat: one(d.plat, 30), platver: one(d.platver, 20), w: num(d.w), h: num(d.h), langs: Array.isArray(d.langs) ? d.langs.slice(0, 6).map((x) => one(x, 20)) : [], touch: num(d.touch) });
  }
  const keep = async () => {
    await query(
      `INSERT INTO visitors (id, device, ip, city, country) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (id) DO UPDATE SET last_at = NOW(), device = CASE WHEN EXCLUDED.device = '{}' THEN visitors.device ELSE EXCLUDED.device END,
         ip = CASE WHEN EXCLUDED.ip = '' THEN visitors.ip ELSE EXCLUDED.ip END, city = CASE WHEN EXCLUDED.ip = '' THEN visitors.city ELSE EXCLUDED.city END,
         country = CASE WHEN EXCLUDED.ip = '' THEN visitors.country ELSE EXCLUDED.country END`,
      [id, device ? JSON.stringify(device) : "{}", at.ip, at.city, at.country]);
    // someone whose row was deleted, back again: they keep the name and face from their agreement (the Terms box, lib/termsServer.ts)
    if (!was) await query("UPDATE visitors v SET funny=a.funny, av=a.av, auto_name=CASE WHEN a.name=a.funny OR NOT $2::boolean THEN '' ELSE a.name END FROM (SELECT name, funny, av FROM agreements WHERE vid=$1 ORDER BY id DESC LIMIT 1) a WHERE v.id=$1", [id, cfg.names]);
  };
  return { id, was, at, device, keep };
}

type Beat = Hints & {
  visit?: unknown; pl?: unknown; end?: unknown; here?: unknown; ref?: unknown; q?: unknown; link?: unknown;
  /** [number, kind, what (a section's slug or an entry's id), how long ago it began in ms, seconds] */ steps?: unknown;
  /** the light replay: which page, how long ago it began, and what was noted since */ page?: unknown; age?: unknown; rep?: unknown;
};

/**
 * Whether this browser has to go through the Terms box before anything about it is kept: the owner deleted it or its agreement (terms_again), or it
 * has no agreement at all. Deleting never ends in quietly writing the same visitor down again.
 */
export async function mustAgree(id: string) {
  const r = await queryOne("SELECT EXISTS (SELECT 1 FROM terms_again WHERE vid=$1) AS again, EXISTS (SELECT 1 FROM agreements WHERE vid=$1) AS has", [id]);
  return !!r?.again || !r?.has;
}
/** they're asked again from now on: `gone` for a visitor who was deleted, who then starts over with a new name */
async function askAgain(vids: string[], gone: boolean) {
  const all = [...new Set(vids)].filter((v) => ID.test(v));
  for (let i = 0; i < all.length; i += 400) {
    const part = all.slice(i, i + 400);
    await query(`INSERT INTO terms_again (vid, gone) VALUES ${part.map((_, n) => `($${n + 1}, ${gone})`).join(",")} ON CONFLICT (vid) DO ${gone ? "UPDATE SET gone=true" : "NOTHING"}`, part);
  }
}
/** the owner deleted someone's agreement: without another one, they're asked again */
export async function agreementGone(vid: string) { if (!(await queryOne("SELECT 1 AS x FROM agreements WHERE vid=$1 LIMIT 1", [vid]))) await askAgain([vid], false); }

/** One check-in from a page. Answers `on: false` when this browser isn't to be recorded, so it stops asking; `again` when it has to agree first. */
export async function recordVisit(req: Request): Promise<{ on: boolean; id?: string; need?: boolean; again?: boolean }> {
  const settings = await getSettings(), cfg = settings.ops.vlog, h = req.headers;
  const ua = (h.get("user-agent") ?? "").slice(0, 600);
  if (!cfg.on || BOT.test(ua)) return { on: false };
  const host = h.get("host") ?? "";
  if (!fromHere(req)) return { on: false };
  const raw = await req.text();
  if (raw.length > 60_000) return { on: true };
  let b: Beat;
  try { b = JSON.parse(raw) as Beat; } catch { return { on: true }; }
  const visit = String(b.visit ?? ""), pl = String(b.pl ?? "");
  if (!VISIT.test(visit) || !PL.test(pl)) return { on: true };
  const ip = ipOf(h);
  if (flooding(ip)) return { on: true };
  const boss = await isAdmin().catch(() => false);

  const { id, was, at, device, keep } = await browserOf(req, b, cfg, visit + pl);
  // signed in to the dashboard on this device: the visit is kept, marked "me" (2026-12-28, the owner asked). Every chart says NOT me, so it never
  // reaches their numbers; the rows themselves are in every list, tinted and tagged "You" (2026-12-28, round two). The mark comes from isAdmin,
  // never from a cookie a stranger could copy, and once set it stays — unless the owner pressed "they're a visitor again" (`notme`), which must
  // stick, or this line would mark the device back on its next check-in.
  if (boss && !was?.me && !was?.notme) await query("UPDATE visitors SET me=true WHERE id=$1 OR main=$1", [String(was?.main || id)]);
  if (settings.terms.on && (await mustAgree(id))) return { on: false, again: true };
  const vid = String(was?.main || id);
  const need = cfg.device && !device && (!was || !String(was.device ?? "").includes("model"));
  await keep();
  if (vid !== id) await query("UPDATE visitors SET last_at = NOW() WHERE id=$1", [vid]);

  // the steps: sections and entries get their names here, never from the browser
  const now = Date.now();
  type S = { n: number; k: VKind; ref: string; label: string; at: string; secs: number };
  const steps: S[] = [];
  for (const x of Array.isArray(b.steps) ? (b.steps as unknown[]).slice(0, 80) : []) {
    if (!Array.isArray(x)) continue;
    const n = Number(x[0]), k = String(x[1]), ref = String(x[2] ?? ""), ago = Number(x[3]), secs = Number(x[4]);
    if (!Number.isInteger(n) || n < 0 || n > 600 || !isFinite(ago) || !isFinite(secs)) continue;
    if (k === "s" ? !SLUG.test(ref) : k === "o" ? !/^\d{1,9}$/.test(ref) : k === "l" ? !cfg.clicks || ref.length > 600 || !/^(https?:\/\/|mailto:|tel:)/i.test(ref) : true) continue;
    const hit = k === "l" ? clickOf(ref, settings, host) : null;
    steps.push({ n, k: hit?.k ?? (k as VKind), ref: hit ? ref.slice(0, 300) : ref, label: hit?.label ?? "", at: new Date(now - Math.min(Math.max(ago, 0), 12 * 3600_000)).toISOString(), secs: Math.min(Math.max(secs, 0), 6 * 3600) });
  }
  const opened = [...new Set(steps.filter((s) => s.k === "o").map((s) => Number(s.ref)))].slice(0, 5);
  if (opened.length) {
    const t = new Map((await query(`SELECT id, title FROM items WHERE id IN (${opened.map((_, i) => `$${i + 1}`).join(",")})`, opened)).map((r) => [String(r.id), one(r.title, 160)]));
    for (const s of steps) if (s.k === "o") s.label = t.get(s.ref) ?? "a page";
  }
  const here = String(b.here ?? ""), [hk, hr] = [here.slice(0, 1), here.slice(2)];
  const hereIs = hk === "s" && SLUG.test(hr) ? here : hk === "o" && /^\d{1,9}$/.test(hr) ? `o:${steps.find((s) => s.k === "o" && s.ref === hr)?.label ?? ""}` : "";
  const open = b.end !== true;
  // a personal link says whose it was; its name comes from the list, never from the browser
  const slug = String(b.link ?? ""), own = cfg.links && SLUG_RE.test(slug) ? await queryOne("SELECT slug, name FROM vlinks WHERE slug=$1", [slug]) : null;
  const src = own ? `your link for ${String(own.name)}` : sourceOf(one(b.ref, 500), one(b.q, 300), ua, host);
  const dev = device ? [device.model, device.br].filter(Boolean).join(", ") : "";
  const [row] = await query(
    `INSERT INTO visits (id, vid, bid, started_at, src, ip, city, country, dev, here, pl, open, link) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET last_at = NOW(), vid = EXCLUDED.vid, src = CASE WHEN EXCLUDED.link = '' THEN visits.src ELSE EXCLUDED.src END, link = CASE WHEN EXCLUDED.link = '' THEN visits.link ELSE EXCLUDED.link END, dev = CASE WHEN EXCLUDED.dev = '' THEN visits.dev ELSE EXCLUDED.dev END,
       here = CASE WHEN EXCLUDED.here IN ('', 'o:') THEN visits.here ELSE EXCLUDED.here END,
       pl = CASE WHEN EXCLUDED.open THEN EXCLUDED.pl ELSE visits.pl END,
       open = CASE WHEN EXCLUDED.open THEN TRUE WHEN visits.pl = EXCLUDED.pl THEN FALSE ELSE visits.open END
     RETURNING (xmax = 0) AS fresh`,
    [visit, vid, id, steps[0]?.at ?? new Date(now).toISOString(), src, at.ip, at.city, at.country, dev, hereIs, pl, open, own ? slug : ""]);
  if (row?.fresh && cfg.alerts) after(async () => { const p = townOf(await truths(), vid, at.ip, at.city); await tellOwner(vid, !was, cfg, { dev, place: [p.city, at.country].filter(Boolean).join(", ") + (p.city && p.sure === "guess" ? " (a guess)" : ""), src }); });
  if (steps.length) {
    const vals: unknown[] = [visit, pl];
    const rows = steps.map((s) => { const i = vals.length; vals.push(s.n, s.k, s.label, s.ref, s.at, s.secs); return `($1,$2,$${i + 1},$${i + 2},$${i + 3},$${i + 4},$${i + 5},$${i + 6})`; });
    await query(`INSERT INTO visit_steps (visit, pl, n, kind, label, ref, at, secs) VALUES ${rows.join(",")} ON CONFLICT (visit, pl, n) DO UPDATE SET secs = GREATEST(visit_steps.secs, EXCLUDED.secs)`, vals);
    await query("UPDATE visits SET secs = (SELECT COALESCE(SUM(secs), 0) FROM visit_steps WHERE visit = $1 AND kind IN ('s','o')) WHERE id = $1", [visit]);
  }
  if (cfg.replay && Array.isArray(b.rep)) await keepReplay(visit, pl, String(b.page ?? ""), Number(b.age), b.rep.slice(0, 12));
  return { on: true, id, need };
}

const REPLAY_MOST = 900_000; // letters kept for one visit
/** only whole numbers and the site's own names for its places are kept, whatever a browser sends */
async function keepReplay(visit: string, pl: string, page: string, age: number, raw: unknown[]) {
  if (!/^\/(s\/[\w-]{1,80}(\/\d{1,9})?)?$/.test(page) || !isFinite(age)) return;
  const whole = (v: unknown, max: number) => (typeof v === "number" && isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : -1);
  const at = new Date(Date.now() - Math.min(Math.max(age, 0), 12 * 3600_000)).toISOString();
  let had = Number((await queryOne("SELECT COALESCE(SUM(LENGTH(data)), 0)::int AS n FROM visit_replays WHERE visit=$1", [visit]))?.n ?? 0);
  for (const x of raw) {
    const c = (x ?? {}) as Partial<VChunk>, n = whole(c.n, 100_000), w = whole(c.w, 10_000), h = whole(c.h, 10_000);
    if (n < 0 || w < 100 || h < 100 || !Array.isArray(c.k) || !Array.isArray(c.e)) continue;
    const k = c.k.slice(0, 400).map((s) => (/^(d|s:[\w-]{1,80}|c:\/s\/[\w-]{1,80}\/\d{1,9})$/.test(String(s)) ? String(s) : ""));
    const e = c.e.slice(0, 6000).map((v) => (Array.isArray(v) ? [whole(v[0], 43_200_000), whole(v[1], 2), whole(v[2], 1000), whole(v[3], 10_000), ...(v[4] === undefined ? [] : [whole(v[4], 399)])] : [])).filter((v) => v.length > 3 && !v.includes(-1));
    if (!e.length) continue;
    const data = gzipSync(JSON.stringify({ k, e })).toString("base64");
    if ((had += data.length) > REPLAY_MOST) return;
    await query("INSERT INTO visit_replays (visit, pl, n, at, page, w, h, data) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING", [visit, pl, n, at, page, w, h, data]);
  }
}

/** The footer's location button: the visitor pressed it and their browser allowed it. Kept with their visitor, for the owner only. */
export async function savePlace(req: Request, fresh?: (id: string, town: string) => Promise<void>): Promise<{ ok: boolean; own?: boolean }> {
  const settings = await getSettings(), cfg = settings.ops.vlog, h = req.headers;
  if (!cfg.on || !cfg.loc || flooding(ipOf(h)) || !fromHere(req)) return { ok: false };
  const b = (await req.json().catch(() => ({}))) as { lat?: unknown; lng?: unknown; acc?: unknown };
  const lat = Number(b.lat), lng = Number(b.lng), acc = Number(b.acc);
  if (typeof b.lat !== "number" || typeof b.lng !== "number" || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return { ok: false };
  const id = (await cookies()).get(VISITOR_COOKIE)?.value ?? "", v = ID.test(id) ? await queryOne("SELECT id, main, me FROM visitors WHERE id=$1", [id]) : null;
  if (!v) return { ok: false };
  // the owner's own device is kept too, marked "me" (2026-12-28): they go through the Terms box like anyone, so refusing here would leave their
  // agreement saying "shared" with no place behind it
  const spot = { ip: cfg.ip ? ipOf(h).slice(0, 60) : "", lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, acc: isFinite(acc) ? Math.min(100_000, Math.max(0, Math.round(acc))) : 0, at: new Date().toISOString() };
  await query("UPDATE visitors SET loc=$2 WHERE id=$1", [String(v.main || v.id), JSON.stringify(spot)]);
  // right after agreeing in the Terms box, the record says so too
  if (fresh) await fresh(id, nearTown(spot.lat, spot.lng));
  await noteAct("g", "Shared their exact location");
  return { ok: true };
}

/** what a pressed link is: the résumé, one of the owner's links, a file, or just where it goes */
function clickOf(url: string, s: SiteSettings, host: string): { k: VKind; label: string } {
  const plain = (u: string) => { try { const x = new URL(u, `http://${host}`); return x.host ? x.host.replace(/^www\./, "") + x.pathname.replace(/\/$/, "") + x.search : x.href.toLowerCase(); } catch { return u; } };
  let at = url;
  // one of the owner's short links (Settings, Tools) stands for the address it opens
  try { const x = new URL(url), l = x.host === host ? s.ops.links.find((y) => `/${y.slug}` === x.pathname) : null; if (l) at = l.url; } catch { /* */ }
  const p = plain(at);
  if (s.resumeUrl && plain(s.resumeUrl) === p) return { k: "d", label: "Opened your résumé" };
  const mine = s.socials.find((x) => plain(x.url) === p), b = linkBrand(at);
  if (/^mailto:/i.test(at)) return { k: "l", label: "Pressed your email address" };
  if (/^tel:/i.test(at)) return { k: "l", label: "Pressed your phone number" };
  if (mine) return { k: "l", label: `Opened your ${one(mine.label || b.label, 60)}` };
  let site = "", file = "";
  try { const x = new URL(at); site = x.hostname.replace(/^www\./, ""); if (x.host === host || /blob\.vercel-storage\.com$/.test(x.host)) file = dec(x.pathname.split("/").pop() ?? ""); } catch { /* */ }
  return { k: "l", label: file ? `Opened a file, ${one(file, 80)}` : `Opened a link to ${b.icon === "world" ? site.slice(0, 80) : b.label}` };
}

/** Telegram, when a visit begins: a starred visitor who's back, or (if the owner asked for it) someone new. Names and details that are switched off stay out of it. */
async function tellOwner(vid: string, first: boolean, cfg: SiteSettings["ops"]["vlog"], z: { dev: string; place: string; src: string }) {
  try {
    const v = await queryOne("SELECT name, auto_name, funny, av, star, (SELECT COUNT(*) FROM visits WHERE vid=$1)::int AS n FROM visitors WHERE id=$1", [vid]);
    if (!v || !((cfg.names && v.star) || (first && cfg.alertNew))) return;
    // a crowd of new visitors (a post that takes off) shouldn't ring the phone all day
    if (!v.star && Number((await queryOne("SELECT COUNT(*)::int AS n FROM visits WHERE started_at > NOW() - INTERVAL '1 hour'"))?.n ?? 0) > 40) return;
    const [token, chat] = await Promise.all([getSecret("tg_token"), getSecret("tg_chat")]);
    if (!token || !chat) return;
    const called = cfg.names && String(v.name || v.auto_name || v.funny), who = called ? avSay(String(v.av ?? ""), called) : shortId(vid);
    const lines = [v.star && cfg.names ? `⭐ ${who} is back on your site` : `👀 Someone new is on your site: ${who}`, [z.dev, z.place].filter(Boolean).join(", "), `Came from ${srcSay(z.src)}${Number(v.n) > 1 ? `, visit ${Number(v.n)}` : ""}`];
    await telegram(token, "sendMessage", { chat_id: chat, text: lines.filter(Boolean).join("\n"), disable_web_page_preview: true });
  } catch (e) { console.error("tellOwner", e); }
}

/**
 * Something a visitor did that the site's own server handled (a reaction, vote, comment, share, message): added to the visit they're on now.
 * A name they typed fills in who they are, unless the owner gave them one. Never slows down or breaks what called it.
 */
export async function noteAct(kind: VKind, label: string, ref = "", name = "") {
  try {
    const id = (await cookies()).get(VISITOR_COOKIE)?.value ?? "";
    if (!ID.test(id)) return;
    const cfg = (await getSettings()).ops.vlog;
    if (!cfg.on) return;
    const v = await queryOne("SELECT id, main, me FROM visitors WHERE id=$1", [id]);
    if (!v) return; // a visitor marked "me" is kept too (2026-12-28); every count already says NOT me
    const vid = String(v.main || v.id), n = one(name, 40);
    if (n && cfg.names) await query("UPDATE visitors SET auto_name=$2 WHERE id=$1", [vid, n]);
    await query(
      `INSERT INTO visit_steps (visit, pl, n, kind, label, ref)
       SELECT z.id, 'srv', COALESCE((SELECT MAX(n) FROM visit_steps WHERE visit = z.id AND pl = 'srv'), 0) + 1, $2, $3, $4
       FROM (SELECT id FROM visits WHERE bid = $1 AND last_at > NOW() - INTERVAL '40 minutes' ORDER BY last_at DESC LIMIT 1) z ON CONFLICT DO NOTHING`,
      [id, kind, one(label, 200), one(ref, 200)]);
  } catch (e) { console.error("noteAct", e); }
}

// ---------- reading (the dashboard) ----------
const LIST = `
  SELECT v.id, v.name, v.auto_name, v.star, v.me, v.note, v.device, v.ip, v.city, v.country, v.loc, v.first_at, v.last_at,
    COALESCE(x.n, 0)::int AS n, COALESCE(x.secs, 0)::real AS secs, COALESCE(l.src, '') AS src, COALESCE(l.here, '') AS here, COALESCE(l.now, FALSE) AS now,
    COALESCE(a.r, 0)::int AS r, COALESCE(a.c, 0)::int AS c, COALESCE(a.d, 0)::int AS d, COALESCE(p.rep, FALSE) AS rep,
    v.funny, v.av, g.aid, g.aat, g.aread, g.asecs, g.aloc
  FROM visitors v
  LEFT JOIN (SELECT vid, COUNT(*) AS n, SUM(secs) AS secs FROM visits GROUP BY vid) x ON x.vid = v.id
  LEFT JOIN (SELECT DISTINCT ON (vid) vid, src, here, (${HERE}) AS now FROM visits ORDER BY vid, last_at DESC) l ON l.vid = v.id
  LEFT JOIN (SELECT z.vid, COUNT(*) FILTER (WHERE s.kind = 'r') AS r, COUNT(*) FILTER (WHERE s.kind = 'c') AS c, COUNT(*) FILTER (WHERE s.kind IN ('d','l')) AS d
    FROM visit_steps s JOIN visits z ON z.id = s.visit WHERE s.kind IN ('r','c','d','l') GROUP BY z.vid) a ON a.vid = v.id
  LEFT JOIN (SELECT DISTINCT ON (COALESCE(NULLIF(w.main, ''), w.id)) COALESCE(NULLIF(w.main, ''), w.id) AS vid, q.id AS aid, q.at AS aat, q.full_read AS aread, q.secs AS asecs, q.loc AS aloc
    FROM agreements q JOIN visitors w ON w.id = q.vid ORDER BY COALESCE(NULLIF(w.main, ''), w.id), q.id DESC) g ON g.vid = v.id
  LEFT JOIN (SELECT DISTINCT z.vid, TRUE AS rep FROM visit_replays q JOIN visits z ON z.id = q.visit) p ON p.vid = v.id
  WHERE v.main = ''`;
/**
 * The filters. The owner's own rows are in every one of them (2026-12-28, they asked), tinted and tagged "You" in the dashboard; "You" is the
 * quick way to see only themselves. Each chip's count therefore matches the list it opens. The charts (`visitorCharts`) and the Overview's two
 * numbers stay `NOT me`, so what they say about visitors stays about visitors.
 */
const WHERE: Record<VFilter, string> = {
  all: "TRUE", now: "now", star: "star", new: "n <= 1", back: "n > 1", phone: `device LIKE '%"type":"phone"%'`,
  pc: `device LIKE '%"type":"pc"%'`, loc: "loc <> ''", noloc: "loc = '' AND aid IS NOT NULL", read: "aread", me: "me",
};

/**
 * Where people really are, from the exact spots they shared: the city an address suggests is often wrong in Bangladesh (a provider's lines are
 * listed under another town; the owner's own, in Dhaka, said Jessore). A shared spot names its visitor's town for a month, or for as long as
 * their address stays the same, and for that month the town of anyone else on that very address (addresses are handed on to other people).
 */
type Truth = { who: Map<string, { town: string; ip: string; at: number }>; ip: Map<string, string> };
const SPOT_MS = 30 * 86400_000;
async function truths(): Promise<Truth> {
  const t: Truth = { who: new Map(), ip: new Map() }, cfg = (await getSettings()).ops.vlog;
  if (!cfg.loc) return t;
  const rows = (await query("SELECT id, ip, country, loc FROM visitors WHERE loc <> ''")).flatMap((r) => {
    try {
      const l = JSON.parse(String(r.loc)) as { lat: number; lng: number; at: string; ip?: string };
      const town = !r.country || r.country === "Bangladesh" ? nearTown(l.lat, l.lng) : "";
      return town ? [{ id: String(r.id), town, ip: String(l.ip ?? r.ip), at: new Date(l.at).getTime() }] : [];
    } catch { return []; }
  }).sort((a, b) => a.at - b.at);
  for (const r of rows) { t.who.set(r.id, r); if (r.ip && Date.now() - r.at < SPOT_MS) t.ip.set(r.ip, r.town); }
  return t;
}
function townOf(t: Truth, vid: string, ip: string, guess: string): { city: string; sure: VSure } {
  const own = t.who.get(vid);
  if (own && (own.ip === ip || Date.now() - own.at < SPOT_MS)) return { city: own.town, sure: "shared" };
  const same = ip ? t.ip.get(ip) : undefined;
  return same ? { city: same, sure: "likely" } : { city: guess, sure: "guess" };
}

type Places = Map<string, { label: string; icon: string }>;
async function places(): Promise<Places> {
  const m: Places = new Map([["hero", { label: "Hero", icon: "home" }]]);
  for (const s of await getSections()) m.set(s.slug, { label: s.nav_label || s.title, icon: layoutIcon(s.layout) });
  return m;
}
const hereOf = (s: string, m: Places) => (s.startsWith("s:") ? m.get(s.slice(2))?.label ?? s.slice(2) : s.startsWith("o:") ? `“${s.slice(2)}”` : "");
const deviceOf = (s: unknown): VDevice => { try { return { ...NO_DEVICE, ...(JSON.parse(String(s || "{}")) as Partial<VDevice>) }; } catch { return NO_DEVICE; } };
function toRow(r: Row, m: Places, t: Truth): VRow {
  return {
    id: String(r.id), name: String(r.name || r.auto_name || r.funny || ""), funny: String(r.funny ?? ""), av: String(r.av ?? ""),
    ag: r.aid ? { id: Number(r.aid), at: iso(r.aat), read: !!r.aread, secs: Number(r.asecs), loc: (/"r":"(shared|no|off)"/.exec(String(r.aloc ?? ""))?.[1] ?? "") as "shared" | "no" | "off" | "" } : null, star: !!r.star, me: !!r.me, device: deviceOf(r.device), ...townOf(t, String(r.id), String(r.ip), String(r.city)), country: String(r.country), ip: String(r.ip),
    n: Number(r.n), secs: Number(r.secs), first: iso(r.first_at), last: iso(r.last_at), now: !!r.now, here: hereOf(String(r.here), m), src: String(r.src),
    r: Number(r.r), c: Number(r.c), d: Number(r.d), loc: !!r.loc, rep: !!r.rep,
  };
}

/** the box on the Overview: who's here now and the latest five, the owner's own browsers among them (tagged "You"); its two numbers are visitors only */
export async function visitorBox(): Promise<VBox> {
  const [t, m, rows, sum] = await Promise.all([
    truths(), places(), query(`SELECT * FROM (${LIST}) t ORDER BY now DESC, last_at DESC LIMIT 5`),
    queryOne(`SELECT (SELECT COUNT(DISTINCT z.vid) FROM visits z JOIN visitors v ON v.id = z.vid WHERE NOT v.me AND z.open AND z.last_at > NOW() - INTERVAL '50 seconds')::int AS now, (SELECT COUNT(*) FROM visitors WHERE main = '' AND NOT me)::int AS total`),
  ]);
  return { now: Number(sum?.now ?? 0), total: Number(sum?.total ?? 0), rows: rows.map((r) => toRow(r, m, t)) };
}

export async function listVisitors(opt: { q?: string; f?: VFilter; limit?: number }): Promise<VList> {
  const f = WHERE[opt.f ?? "all"] ? (opt.f ?? "all") : "all", limit = Math.min(5000, Math.max(10, Math.round(opt.limit ?? 50)));
  const q = one(opt.q, 80).replace(/^#/, ""), args: unknown[] = [], t = await truths();
  let find = "";
  if (q) {
    args.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`, `${q.toLowerCase().replace(/[^a-f0-9]/g, "") === q.toLowerCase() ? q.toLowerCase() : "-"}%`);
    find = ` AND ((name || ' ' || auto_name || ' ' || funny || ' ' || note || ' ' || device || ' ' || ip || ' ' || city || ' ' || country) ILIKE $1 OR id LIKE $2
      OR EXISTS (SELECT 1 FROM visits z WHERE z.vid = t.id AND (z.src || ' ' || z.ip || ' ' || z.city || ' ' || z.country || ' ' || z.dev) ILIKE $1)
      OR EXISTS (SELECT 1 FROM visits z JOIN visit_steps s ON s.visit = z.id WHERE z.vid = t.id AND s.label ILIKE $1))`;
    // the towns known better than the address says are found by their real name too
    const has = (s: string) => s.toLowerCase().includes(q.toLowerCase()), ids = [...t.who].filter(([, w]) => has(w.town)).map(([id]) => id), ips = [...t.ip].filter(([, town]) => has(town)).map(([ip]) => ip);
    const extra = [ids.length ? `id IN (${marks(ids.length, 2)})` : "", ips.length ? `ip IN (${marks(ips.length, 2 + ids.length)})` : ""].filter(Boolean);
    if (extra.length) { args.push(...ids, ...ips); find = ` AND (${find.slice(5)} OR ${extra.join(" OR ")})`; }
  }
  const [m, no, rows, sum] = await Promise.all([
    places(), getSecret("terms_no"),
    query(`SELECT * FROM (${LIST}) t WHERE ${WHERE[f]}${find} ORDER BY now DESC, last_at DESC LIMIT ${limit}`, args),
    queryOne(`SELECT ${Object.entries(WHERE).map(([k, w]) => `COUNT(*) FILTER (WHERE ${w})::int AS "${k}"`).join(", ")}, COUNT(*) FILTER (WHERE ${WHERE[f]}${find})::int AS found FROM (${LIST}) t`, args),
  ]);
  const counts = Object.fromEntries(Object.keys(WHERE).map((k) => [k, Number(sum?.[k] ?? 0)])) as Record<VFilter, number>;
  return { rows: rows.map((r) => toRow(r, m, t)), total: Number(sum?.found ?? 0), now: counts.now, counts, no: Number(no) || 0 };
}

export async function oneVisitor(id: string, limit = 30): Promise<VFull | null> {
  if (!ID.test(id)) return null;
  const main = await queryOne("SELECT COALESCE(NULLIF(main, ''), id) AS id FROM visitors WHERE id=$1", [id]);
  if (!main) return null;
  const vid = String(main.id), take = Math.min(400, Math.max(5, Math.round(limit)));
  const [t, m, r, visits, joined] = await Promise.all([
    truths(), places(), queryOne(`SELECT * FROM (${LIST}) t WHERE id=$1`, [vid]),
    query(`SELECT z.*, (${HERE}) AS now, EXISTS (SELECT 1 FROM visit_replays p WHERE p.visit = z.id) AS rep FROM visits z WHERE vid=$1 ORDER BY started_at DESC LIMIT ${take}`, [vid]),
    query("SELECT id, device FROM visitors WHERE main=$1 ORDER BY first_at", [vid]),
  ]);
  if (!r) return null;
  const ids = visits.map((x) => String(x.id));
  const steps = ids.length ? await query(`SELECT s.*, i.section_id, c.slug AS sec FROM visit_steps s LEFT JOIN items i ON s.kind = 'o' AND i.id::text = s.ref LEFT JOIN sections c ON c.id = i.section_id
    WHERE s.visit IN (${ids.map((_, i) => `$${i + 1}`).join(",")}) ORDER BY s.at, s.n`, ids) : [];
  const by = new Map<string, Row[]>();
  for (const s of steps) { const l = by.get(String(s.visit)); if (l) l.push(s); else by.set(String(s.visit), [s]); }
  const ICON: Record<string, string> = { o: "cards", r: "heart", c: "message", h: "share", d: "file-text", l: "link", g: "map-pin" };
  let spot: VFull["spot"] = null;
  try { const l = JSON.parse(String(r.loc || "null")) as VFull["spot"]; if (l && typeof l.lat === "number") spot = l; } catch { /* */ }
  const base = toRow(r, m, t);
  return {
    ...base, note: String(r.note ?? ""), ownName: String(r.name ?? ""), typedName: String(r.auto_name ?? ""), spot,
    joined: joined.map((j) => { const d = deviceOf(j.device); return { id: String(j.id), label: [d.model, d.br].filter(Boolean).join(", ") || shortId(String(j.id)) }; }),
    more: Math.max(0, base.n - visits.length),
    visits: visits.map((z): VVisit => {
      const out: (VStep & { ref: string })[] = [];
      for (const s of by.get(String(z.id)) ?? []) {
        const kind = String(s.kind) as VKind, ref = String(s.ref), last = out[out.length - 1];
        // a page loaded again in the same place is one step
        if (last && last.kind === kind && last.ref === ref && (kind === "s" || kind === "o")) { last.secs += Number(s.secs); continue; }
        const at = m.get(ref);
        out.push({
          kind, ref, at: iso(s.at), secs: Number(s.secs), sec: kind === "s" ? at?.label ?? ref : kind === "o" ? m.get(String(s.sec ?? ""))?.label ?? "" : "",
          label: kind === "s" ? at?.label ?? ref : kind === "o" ? `Opened “${s.label}”` : String(s.label), icon: kind === "s" ? at?.icon ?? "layout-list" : ICON[kind] ?? "point",
        });
      }
      // a visit keeps what its own address suggests, unless a shared spot says better about that address
      const own = t.who.get(vid), mine = !!own?.ip && own.ip === z.ip, real = mine ? own.town : t.ip.get(String(z.ip)), sure: VSure = !real ? "guess" : mine ? "shared" : "likely";
      return {
        id: String(z.id), at: iso(z.started_at), secs: Number(z.secs), src: String(z.src), ip: String(z.ip), place: [real ?? z.city, z.country].filter(Boolean).join(", "), sure, dev: String(z.dev), now: !!z.now, rep: !!z.rep,
        steps: out.map(({ ref: _ref, ...s }) => s),
      };
    }),
  };
}

/** a visit's light replay, its pieces put back together page by page */
export async function readReplay(visit: string): Promise<VPlay | null> {
  if (!VISIT.test(visit)) return null;
  const [z, rows] = await Promise.all([
    queryOne("SELECT z.started_at, v.device FROM visits z LEFT JOIN visitors v ON v.id = z.bid WHERE z.id=$1", [visit]),
    query("SELECT pl, n, at, page, w, h, data, MIN(at) OVER (PARTITION BY pl) AS began FROM visit_replays WHERE visit=$1 ORDER BY began, pl, n", [visit]),
  ]);
  if (!z) return null;
  const pages: (VPlay["pages"][number] & { pl: string })[] = [];
  for (const r of rows) {
    let d: { k: string[]; e: number[][] };
    try { d = JSON.parse(gunzipSync(Buffer.from(String(r.data), "base64")).toString()) as typeof d; } catch { continue; }
    let p = pages[pages.length - 1];
    // a new page, or a screen that was turned
    if (!p || p.pl !== r.pl || p.w !== Number(r.w)) { p = { pl: String(r.pl), page: String(r.page), w: Number(r.w), h: Number(r.h), keys: [], ev: [] }; pages.push(p); }
    const at = d.k.map((k) => { const i = p.keys.indexOf(k); return i < 0 ? p.keys.push(k) - 1 : i; });
    for (const e of d.e) p.ev.push(e[4] === undefined ? e : [e[0], e[1], e[2], e[3], at[e[4]] ?? -1]);
  }
  const kind = deviceOf(z.device).type;
  return { at: iso(z.started_at), touch: kind === "phone" || kind === "tablet", pages: pages.map(({ pl: _pl, ...p }) => p) };
}

// ---------- charts ----------
/** every chart leaves the owner's own browsers out; `days` 0 is everything */
export async function visitCharts(days: number): Promise<VCharts> {
  const back = [7, 30, 90].includes(days) ? ` AND z.started_at > NOW() - INTERVAL '${days} days'` : "";
  const FROM = `FROM visits z JOIN visitors v ON v.id = z.vid WHERE NOT v.me${back}`, top = (what: string) => `SELECT ${what} AS name, COUNT(*)::int AS n ${FROM} GROUP BY 1 ORDER BY n DESC, name LIMIT 9`;
  const zone = (await getSettings()).timezone || "Asia/Dhaka";
  // an opened entry counts for the section it belongs to
  const SEC = `SELECT s.visit, CASE WHEN s.kind = 's' THEN s.ref ELSE COALESCE(c.slug, '') END AS slug, s.secs, s.at, s.n, z.open AND z.last_at > NOW() - INTERVAL '50 seconds' AS here
    FROM visit_steps s JOIN visits z ON z.id = s.visit JOIN visitors v ON v.id = z.vid LEFT JOIN items i ON s.kind = 'o' AND i.id::text = s.ref LEFT JOIN sections c ON c.id = i.section_id WHERE s.kind IN ('s','o') AND NOT v.me${back}`;
  const [t, m, sum, when, from, devices, places_, clicks, time, left] = await Promise.all([
    truths(), places(), queryOne(`SELECT COUNT(*)::int AS n, COUNT(DISTINCT z.vid)::int AS p, COALESCE(AVG(z.secs), 0)::real AS stay ${FROM}`),
    query(`SELECT EXTRACT(DOW FROM t)::int AS d, EXTRACT(HOUR FROM t)::int AS h, COUNT(*)::int AS n FROM (SELECT z.started_at AT TIME ZONE $1::text AS t ${FROM}) x GROUP BY 1, 2`, [zone]),
    query(top("z.src")), query(top("SPLIT_PART(z.dev, ', ', 1)")), query(`SELECT COALESCE(NULLIF(z.city, ''), z.country) AS name, z.ip, COUNT(*)::int AS n ${FROM} GROUP BY 1, 2 ORDER BY n DESC LIMIT 3000`),
    query(`SELECT s.label AS name, COUNT(*)::int AS n FROM visit_steps s JOIN visits z ON z.id = s.visit JOIN visitors v ON v.id = z.vid WHERE s.kind IN ('d','l') AND NOT v.me${back} GROUP BY 1 ORDER BY n DESC, name LIMIT 9`),
    query(`SELECT slug, SUM(secs)::real AS secs, COUNT(DISTINCT visit)::int AS n FROM (${SEC}) x GROUP BY slug`),
    query(`SELECT slug, COUNT(*)::int AS n FROM (SELECT DISTINCT ON (visit) visit, slug, here FROM (${SEC}) x ORDER BY visit, at DESC, n DESC) y WHERE NOT here GROUP BY slug`),
  ]);
  const hours = Array<number>(24).fill(0), week = Array<number>(7).fill(0);
  for (const r of when) { hours[Number(r.h)] += Number(r.n); week[Number(r.d)] += Number(r.n); }
  const bars = (rows: Row[]) => rows.map((r) => ({ name: String(r.name), n: Number(r.n) })).filter((r) => r.name).slice(0, 8);
  const gone = new Map(left.map((r) => [String(r.slug), Number(r.n)])), spent = new Map(time.map((r) => [String(r.slug), { secs: Number(r.secs), n: Number(r.n) }]));
  const at = new Map<string, number>();
  for (const r of places_) { const name = t.ip.get(String(r.ip)) ?? String(r.name); if (name) at.set(name, (at.get(name) ?? 0) + Number(r.n)); }
  return {
    visits: Number(sum?.n ?? 0), people: Number(sum?.p ?? 0), stay: Number(sum?.stay ?? 0), ended: [...gone.values()].reduce((a, b) => a + b, 0), hours, days: week,
    // in the order they come on the site
    sections: [...m].filter(([slug]) => spent.has(slug)).map(([slug, x]) => { const t = spent.get(slug)!; return { name: x.label, avg: t.secs / Math.max(1, t.n), n: t.n, left: gone.get(slug) ?? 0 }; }),
    from: bars(from), devices: bars(devices), places: [...at].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 8), clicks: bars(clicks),
  };
}

// ---------- personal links ----------
export async function listLinks(): Promise<VLinks> {
  const [links, who, secs] = await Promise.all([
    query("SELECT l.*, (SELECT COUNT(*) FROM visits z WHERE z.link = l.slug)::int AS n, (SELECT COUNT(DISTINCT z.vid) FROM visits z WHERE z.link = l.slug)::int AS people, (SELECT MAX(z.started_at) FROM visits z WHERE z.link = l.slug) AS last FROM vlinks l ORDER BY l.created_at DESC LIMIT 300"),
    query("SELECT z.link, v.id, v.name, v.auto_name, v.funny, MAX(z.started_at) AS at FROM visits z JOIN visitors v ON v.id = z.vid WHERE z.link <> '' GROUP BY z.link, v.id, v.name, v.auto_name, v.funny ORDER BY at DESC LIMIT 2000"), getSections(),
  ]);
  const open = secs.filter((s) => s.visible), label = new Map(open.map((s) => [s.slug, String(s.nav_label || s.title)]));
  return {
    places: open.map((s) => ({ slug: s.slug, label: String(s.nav_label || s.title) })),
    links: links.map((l) => ({
      slug: String(l.slug), name: String(l.name), place: label.get(String(l.dest)) ? `at ${label.get(String(l.dest))}` : "the homepage", n: Number(l.n), people: Number(l.people), last: l.last ? iso(l.last) : "",
      who: who.filter((w) => w.link === l.slug).slice(0, 5).map((w) => ({ id: String(w.id), name: String(w.name || w.auto_name || w.funny || "") })),
    })),
  };
}
/** the address comes from the name (“Rafi” is /rafi), with a number when that's taken, and four letters when the name has none of a to z */
export async function makeLink(name: string, dest: string): Promise<{ slug: string } | { error: string }> {
  const n = one(name, VLOG_MAX.name);
  if (!n) return { error: "Write who or what it's for first." };
  if (Number((await queryOne("SELECT COUNT(*)::int AS n FROM vlinks"))?.n ?? 0) >= 300) return { error: "That's 300 links. Delete some old ones first." };
  const taken = new Set([...RESERVED_SLUGS, ...(await getSettings()).ops.links.map((l) => l.slug), ...(await query("SELECT slug FROM vlinks")).map((r) => String(r.slug))]);
  const abc = "abcdefghjkmnpqrstuvwxyz", any = Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => abc[x % abc.length]).join("");
  const base = n.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24).replace(/-+$/, "") || any;
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  const to = (await getSections()).find((s) => s.visible && s.slug === dest)?.slug ?? "";
  await query("INSERT INTO vlinks (slug, name, dest) VALUES ($1,$2,$3)", [slug, n, to]);
  return { slug };
}
export async function dropLink(slug: string): Promise<number | null> {
  const r = await query("SELECT * FROM vlinks WHERE slug=$1", [slug]);
  if (!r.length) return null;
  const bin = await toBin("visitor", `Personal link for ${r[0].name}`, { vlinks: r });
  await query("DELETE FROM vlinks WHERE slug=$1", [slug]);
  return bin;
}
/** where a personal link goes (app/[short]/page.tsx): the site as usual, with a mark the recorder reads and takes off the address */
export async function linkGoes(slug: string): Promise<string | null> {
  const r = SLUG_RE.test(slug) ? await queryOne("SELECT dest FROM vlinks WHERE slug=$1", [slug]) : null;
  if (!r) return null;
  const at = (await getSections()).find((s) => s.visible && s.slug === r.dest)?.slug;
  return `/?hi=${slug}${at ? `#${at}` : ""}`;
}

// ---------- the same person on two devices ----------
/** first and last seen, worked out again from the visits after they moved */
const redate = (ids: string[]) => query(`UPDATE visitors v SET first_at = COALESCE((SELECT MIN(started_at) FROM visits WHERE vid = v.id), first_at), last_at = COALESCE((SELECT MAX(last_at) FROM visits WHERE vid = v.id), last_at) WHERE id IN (${marks(ids.length)})`, ids);
export async function alikeVisitors(id: string, q: string): Promise<VAlike[]> {
  const v = ID.test(id) ? await queryOne("SELECT * FROM visitors WHERE id=$1", [id]) : null;
  if (!v) return [];
  const cfg = (await getSettings()).ops.vlog, t = await truths(), town = (r: Row) => townOf(t, String(r.id), String(r.ip), String(r.city)).city, d = deviceOf(v.device), find = one(q, 60).replace(/^#/, "").replace(/[\\%_]/g, "\\$&");
  // one of the owner's own browsers is offered the owner's other browsers, a visitor the other visitors
  const rows = await query(`SELECT * FROM visitors WHERE main = '' AND me = $3 AND id <> $1 AND ($2 = '' OR (name || ' ' || auto_name || ' ' || funny || ' ' || device || ' ' || city || ' ' || country || ' ' || ip) ILIKE '%' || $2 || '%' OR id LIKE LOWER($2) || '%') ORDER BY last_at DESC LIMIT 400`, [id, find, !!v.me]);
  const score = (r: Row) => {
    const o = deviceOf(r.device), net = cfg.ip && !!v.ip && r.ip === v.ip, model = cfg.device && !!d.model && (d.code ? o.code === d.code : o.model === d.model && o.scr === d.scr), city = cfg.ip && !!town(v) && town(r) === town(v);
    return { n: (net ? 4 : 0) + (model ? 2 : 0) + (city ? 1 : 0), same: net && model ? "Same internet and device" : net ? "Same internet connection" : model ? `Same kind of ${d.type === "pc" ? "computer" : "phone"}` : city ? "Same city" : "" };
  };
  return rows.map((r) => ({ r, s: score(r) })).sort((a, b) => b.s.n - a.s.n).slice(0, 30)
    .map(({ r, s }) => ({ id: String(r.id), name: String(r.name || r.auto_name || r.funny || ""), device: deviceOf(r.device), city: town(r), country: String(r.country), last: iso(r.last_at), same: s.same }));
}
/** `other` becomes part of `id`: its visits move over, and its name, star, note and location fill in what's missing. Its own row stays as it was, for Separate. */
export async function joinVisitors(id: string, other: string): Promise<boolean> {
  if (!ID.test(id) || !ID.test(other) || id === other) return false;
  const two = await query("SELECT * FROM visitors WHERE id IN ($1,$2) AND main = ''", [id, other]), a = two.find((r) => r.id === id), b = two.find((r) => r.id === other);
  if (!a || !b) return false;
  await query("UPDATE visitors SET main=$1 WHERE id=$2 OR main=$2", [id, other]);
  await query("UPDATE visits SET vid=$1 WHERE vid=$2", [id, other]);
  await query("UPDATE visitors SET name=$2, auto_name=$3, star=$4, note=$5, loc=$6, funny=$7, av=$8 WHERE id=$1",
    [id, a.name || b.name, a.auto_name || b.auto_name, !!(a.star || b.star), [a.note, b.note].filter(Boolean).join("\n").slice(0, VLOG_MAX.text), a.loc || b.loc, a.funny || b.funny, a.av || b.av]);
  await redate([id]);
  return true;
}
export async function splitVisitor(other: string): Promise<boolean> {
  const r = ID.test(other) ? await queryOne("SELECT main FROM visitors WHERE id=$1 AND main <> ''", [other]) : null;
  if (!r) return false;
  await query("UPDATE visitors SET main='' WHERE id=$1", [other]);
  await query("UPDATE visits SET vid=$1 WHERE bid=$1", [other]);
  await redate([other, String(r.main)]);
  return true;
}

// ---------- deleting: only ever the owner, and into the recycle bin first ----------
const marks = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `$${i + 1 + from}`).join(",");
/** Deletes visitors (with every browser joined to them), one visit, or everything. Their agreements stay unless `papers` says otherwise. Answers with the recycle bin's number, for Undo. */
export async function deleteVisitors(what: { ids: string[] } | { visit: string } | "all", papers = false): Promise<{ bin: number | null; n: number }> {
  let label = "The whole visitor log", people: Row[] = [], visits: Row[];
  if (what === "all") { people = await query("SELECT * FROM visitors"); visits = await query("SELECT * FROM visits"); }
  else if ("visit" in what) {
    visits = await query("SELECT * FROM visits WHERE id=$1", [String(what.visit)]);
    if (!visits.length) return { bin: null, n: 0 };
    label = "One visit";
    // someone with no visit left goes too
    const vid = String(visits[0].vid), left = await queryOne("SELECT COUNT(*)::int AS n FROM visits WHERE vid=$1", [vid]);
    if (Number(left?.n ?? 0) <= 1) people = await query("SELECT * FROM visitors WHERE id=$1 OR main=$1", [vid]);
  } else {
    const ids = what.ids.filter((x) => ID.test(x)).slice(0, 500);
    if (!ids.length) return { bin: null, n: 0 };
    people = await query(`SELECT * FROM visitors WHERE id IN (${marks(ids.length)}) OR main IN (${marks(ids.length)})`, ids);
    visits = await query(`SELECT * FROM visits WHERE vid IN (${marks(ids.length)})`, ids);
    const firsts = people.filter((p) => !p.main);
    label = firsts.length === 1 ? `Visitor ${firsts[0].name || firsts[0].auto_name || firsts[0].funny || shortId(String(firsts[0].id))}` : `${firsts.length} visitors`;
  }
  const vs = visits.map((v) => String(v.id));
  const rowsOf = async (t: "visit_steps" | "visit_replays") => {
    if (what === "all") return query(`SELECT * FROM ${t}`);
    const out: Row[] = [];
    for (let i = 0; i < vs.length; i += 400) { const part = vs.slice(i, i + 400); out.push(...(await query(`SELECT * FROM ${t} WHERE visit IN (${marks(part.length)})`, part))); }
    return out;
  };
  const steps = await rowsOf("visit_steps"), replays = await rowsOf("visit_replays");
  // replays are the heavy part: past about 8 MB they aren't kept in the bin
  const heavy = replays.reduce((a, r) => a + String(r.data ?? "").length, 0) > 8_000_000;
  const whose = papers ? people.map((p) => String(p.id)) : [], deeds: Row[] = [];
  if (papers && what === "all") deeds.push(...(await query("SELECT * FROM agreements")));
  else for (let i = 0; i < whose.length; i += 400) { const part = whose.slice(i, i + 400); deeds.push(...(await query(`SELECT * FROM agreements WHERE vid IN (${marks(part.length)})`, part))); }
  // their pass goes too: they start over with a new name
  const all = people.map((p) => String(p.id)), passes: Row[] = [];
  for (let i = 0; i < all.length; i += 400) { const part = all.slice(i, i + 400); passes.push(...(await query(`SELECT * FROM passes WHERE vid IN (${marks(part.length)})`, part))); }
  const bin = await toBin("visitor", label, { visitors: people, visits, visit_steps: steps, visit_replays: heavy ? [] : replays, agreements: deeds, passes });
  for (let i = 0; i < all.length; i += 400) { const part = all.slice(i, i + 400); await query(`DELETE FROM passes WHERE vid IN (${marks(part.length)})`, part); }
  for (let i = 0; i < deeds.length; i += 400) { const part = deeds.slice(i, i + 400).map((d) => d.id); await query(`DELETE FROM agreements WHERE id IN (${marks(part.length)})`, part); }
  if (what === "all") for (const t of ["visit_replays", "visit_steps", "visits", "visitors"]) await query(`DELETE FROM ${t}`);
  else {
    for (let i = 0; i < vs.length; i += 400) {
      const part = vs.slice(i, i + 400);
      for (const t of ["visit_replays", "visit_steps"]) await query(`DELETE FROM ${t} WHERE visit IN (${marks(part.length)})`, part);
      await query(`DELETE FROM visits WHERE id IN (${marks(part.length)})`, part);
    }
    if (people.length) { const p = people.map((x) => String(x.id)); await query(`DELETE FROM visitors WHERE id IN (${marks(p.length)})`, p); }
  }
  await askAgain(people.map((p) => String(p.id)), true);
  return { bin, n: people.filter((p) => !p.main).length };
}
/**
 * "This is me": a browser of the owner's own is tagged "You" and kept out of the charts from then on. Taking it back sets `notme`, which the
 * dashboard's own check-in reads, so a browser signed in to the dashboard isn't marked again on its next visit (2026-12-28).
 */
export async function markMine(id: string, me: boolean) {
  if (ID.test(id)) await query("UPDATE visitors SET me=$2, notme=NOT $2 WHERE id=$1 OR main=$1", [id, me]);
}
export const forgetPlace = (id: string) => (ID.test(id) ? query("UPDATE visitors SET loc='' WHERE id=$1", [id]) : Promise.resolve([]));
export const nameVisitor = (id: string, name: string) => (ID.test(id) ? query("UPDATE visitors SET name=$2 WHERE id=$1", [id, one(name, VLOG_MAX.name)]) : Promise.resolve([]));
export const noteVisitor = (id: string, note: string) => (ID.test(id) ? query("UPDATE visitors SET note=$2 WHERE id=$1", [id, note.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, VLOG_MAX.text)]) : Promise.resolve([]));
export async function starVisitors(ids: string[], on: boolean) {
  const ok = ids.filter((x) => ID.test(x)).slice(0, 500);
  if (ok.length) await query(`UPDATE visitors SET star=$${ok.length + 1} WHERE id IN (${marks(ok.length)})`, [...ok, on]);
}
