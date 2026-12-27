// The visitor log's server side (2026-12-27; lib/visits.ts has the shared parts). The recorder on the site (components/site/visitLogEngine.ts)
// checks in at /api/visit; reactions, comments, votes and messages are noted here by the server itself (noteAct), so nothing about them has to
// be trusted from a browser. Reading and deleting is for the dashboard only: app/visitorActions.ts calls requireAdmin first.
import { cookies } from "next/headers";
import { query, queryOne, type Row } from "@/lib/db";
import { getSections, getSettings } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { layoutIcon } from "@/lib/settings";
import { ipOf, toBin } from "@/lib/opsServer";
import {
  NO_DEVICE, readDevice, shortId, sourceOf, VLOG_MAX,
  type VBox, type VDevice, type VFilter, type VFull, type VKind, type VList, type VRow, type VStep, type VVisit,
} from "@/lib/visits";

const ID = /^[a-f0-9]{16,32}$/, VISIT = /^[a-f0-9]{16}$/, PL = /^[a-f0-9]{8}$/, SLUG = /^[\w-]{1,80}$/;
const BOT = /bot|crawl|spider|preview|headless|lighthouse|facebookexternalhit|slurp|python|curl|wget/i;
/** the visitor's id again, in a cookie only the server can read: Safari forgets localStorage after a week, this lasts about a year */
export const VISITOR_COOKIE = "lc_v";
const YEAR = 60 * 60 * 24 * 400;
/** someone counts as here while the page checked in this lately (it does every 20 s) */
const HERE = "open AND last_at > NOW() - INTERVAL '50 seconds'";

const iso = (v: unknown) => new Date(v as string).toISOString();
const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
const one = (s: unknown, max: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const country = (cc: string) => { try { return cc ? new Intl.DisplayNames(["en"], { type: "region" }).of(cc) ?? "" : ""; } catch { return ""; } };

// ---------- recording ----------
const busy = new Map<string, { t: number; n: number }>();
/** a page open in one tab checks in about 3 times a minute; far more than that from one address is a script */
function flooding(ip: string) {
  const now = Date.now(), b = busy.get(ip);
  if (!b || now - b.t > 60_000) { if (busy.size > 5000) busy.clear(); busy.set(ip, { t: now, n: 1 }); return false; }
  return ++b.n > 240;
}

type Beat = {
  id?: unknown; visit?: unknown; pl?: unknown; end?: unknown; here?: unknown; ref?: unknown; q?: unknown; link?: unknown;
  dev?: { model?: unknown; plat?: unknown; platver?: unknown; w?: unknown; h?: unknown; langs?: unknown; touch?: unknown };
  /** [number, kind, what (a section's slug or an entry's id), how long ago it began in ms, seconds] */ steps?: unknown;
};

/** One check-in from a page. Answers `on: false` when this browser isn't to be recorded, so it stops asking. */
export async function recordVisit(req: Request): Promise<{ on: boolean; id?: string; need?: boolean }> {
  const settings = await getSettings(), cfg = settings.ops.vlog, h = req.headers;
  const ua = (h.get("user-agent") ?? "").slice(0, 600);
  if (!cfg.on || BOT.test(ua)) return { on: false };
  const origin = h.get("origin"), host = h.get("host") ?? "";
  if (origin) { try { if (new URL(origin).host !== host) return { on: false }; } catch { return { on: false }; } }
  const raw = await req.text();
  if (raw.length > 60_000) return { on: true };
  let b: Beat;
  try { b = JSON.parse(raw) as Beat; } catch { return { on: true }; }
  const visit = String(b.visit ?? ""), pl = String(b.pl ?? "");
  if (!VISIT.test(visit) || !PL.test(pl)) return { on: true };
  const ip = ipOf(h);
  if (flooding(ip)) return { on: true };
  if (!settings.ops.countMe && (await isAdmin().catch(() => false))) return { on: false };

  const jar = await cookies(), kept = jar.get(VISITOR_COOKIE)?.value ?? "";
  const id = ID.test(kept) ? kept : ID.test(String(b.id)) ? String(b.id) : visit + pl;
  if (kept !== id) jar.set(VISITOR_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: YEAR, secure: process.env.NODE_ENV === "production" });

  const was = await queryOne("SELECT id, main, me, device FROM visitors WHERE id=$1", [id]);
  if (was?.me) return { on: false };
  const vid = String(was?.main || id);

  const cc = cfg.ip ? (h.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2) : "";
  const at = { ip: cfg.ip ? ip.slice(0, 60) : "", city: cfg.ip ? one(dec(h.get("x-vercel-ip-city") ?? ""), 60) : "", country: country(cc) };
  let device: VDevice | null = null;
  if (b.dev && cfg.device) {
    const d = b.dev, num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);
    device = readDevice({ ua, model: one(d.model, 60), plat: one(d.plat, 30), platver: one(d.platver, 20), w: num(d.w), h: num(d.h), langs: Array.isArray(d.langs) ? d.langs.slice(0, 6).map((x) => one(x, 20)) : [], touch: num(d.touch) });
  }
  const need = cfg.device && !device && (!was || !String(was.device ?? "").includes("model"));
  await query(
    `INSERT INTO visitors (id, device, ip, city, country) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (id) DO UPDATE SET last_at = NOW(), device = CASE WHEN EXCLUDED.device = '{}' THEN visitors.device ELSE EXCLUDED.device END,
       ip = CASE WHEN EXCLUDED.ip = '' THEN visitors.ip ELSE EXCLUDED.ip END, city = CASE WHEN EXCLUDED.ip = '' THEN visitors.city ELSE EXCLUDED.city END,
       country = CASE WHEN EXCLUDED.ip = '' THEN visitors.country ELSE EXCLUDED.country END`,
    [id, device ? JSON.stringify(device) : "{}", at.ip, at.city, at.country]);
  if (vid !== id) await query("UPDATE visitors SET last_at = NOW() WHERE id=$1", [vid]);

  // the steps: sections and entries get their names here, never from the browser
  const now = Date.now();
  type S = { n: number; k: VKind; ref: string; label: string; at: string; secs: number };
  const steps: S[] = [];
  for (const x of Array.isArray(b.steps) ? (b.steps as unknown[]).slice(0, 80) : []) {
    if (!Array.isArray(x)) continue;
    const n = Number(x[0]), k = String(x[1]), ref = String(x[2] ?? ""), ago = Number(x[3]), secs = Number(x[4]);
    if (!Number.isInteger(n) || n < 0 || n > 600 || !isFinite(ago) || !isFinite(secs)) continue;
    if (k === "s" ? !SLUG.test(ref) : k === "o" ? !/^\d{1,9}$/.test(ref) : true) continue;
    steps.push({ n, k: k as VKind, ref, label: "", at: new Date(now - Math.min(Math.max(ago, 0), 12 * 3600_000)).toISOString(), secs: Math.min(Math.max(secs, 0), 6 * 3600) });
  }
  const opened = [...new Set(steps.filter((s) => s.k === "o").map((s) => Number(s.ref)))].slice(0, 5);
  if (opened.length) {
    const t = new Map((await query(`SELECT id, title FROM items WHERE id IN (${opened.map((_, i) => `$${i + 1}`).join(",")})`, opened)).map((r) => [String(r.id), one(r.title, 160)]));
    for (const s of steps) if (s.k === "o") s.label = t.get(s.ref) ?? "a page";
  }
  const here = String(b.here ?? ""), [hk, hr] = [here.slice(0, 1), here.slice(2)];
  const hereIs = hk === "s" && SLUG.test(hr) ? here : hk === "o" && /^\d{1,9}$/.test(hr) ? `o:${steps.find((s) => s.k === "o" && s.ref === hr)?.label ?? ""}` : "";
  const open = b.end !== true;
  const src = sourceOf(one(b.ref, 500), one(b.q, 300), ua, host);
  const dev = device ? [device.model, device.br].filter(Boolean).join(", ") : "";
  await query(
    `INSERT INTO visits (id, vid, bid, started_at, src, ip, city, country, dev, here, pl, open) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (id) DO UPDATE SET last_at = NOW(), vid = EXCLUDED.vid, dev = CASE WHEN EXCLUDED.dev = '' THEN visits.dev ELSE EXCLUDED.dev END,
       here = CASE WHEN EXCLUDED.here IN ('', 'o:') THEN visits.here ELSE EXCLUDED.here END,
       pl = CASE WHEN EXCLUDED.open THEN EXCLUDED.pl ELSE visits.pl END,
       open = CASE WHEN EXCLUDED.open THEN TRUE WHEN visits.pl = EXCLUDED.pl THEN FALSE ELSE visits.open END`,
    [visit, vid, id, steps[0]?.at ?? new Date(now).toISOString(), src, at.ip, at.city, at.country, dev, hereIs, pl, open]);
  if (steps.length) {
    const vals: unknown[] = [visit, pl];
    const rows = steps.map((s) => { const i = vals.length; vals.push(s.n, s.k, s.label, s.ref, s.at, s.secs); return `($1,$2,$${i + 1},$${i + 2},$${i + 3},$${i + 4},$${i + 5},$${i + 6})`; });
    await query(`INSERT INTO visit_steps (visit, pl, n, kind, label, ref, at, secs) VALUES ${rows.join(",")} ON CONFLICT (visit, pl, n) DO UPDATE SET secs = GREATEST(visit_steps.secs, EXCLUDED.secs)`, vals);
    await query("UPDATE visits SET secs = (SELECT COALESCE(SUM(secs), 0) FROM visit_steps WHERE visit = $1 AND kind IN ('s','o')) WHERE id = $1", [visit]);
  }
  return { on: true, id, need };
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
    if (!v || v.me) return;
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
    COALESCE(a.r, 0)::int AS r, COALESCE(a.c, 0)::int AS c, COALESCE(a.d, 0)::int AS d, COALESCE(p.rep, FALSE) AS rep
  FROM visitors v
  LEFT JOIN (SELECT vid, COUNT(*) AS n, SUM(secs) AS secs FROM visits GROUP BY vid) x ON x.vid = v.id
  LEFT JOIN (SELECT DISTINCT ON (vid) vid, src, here, (${HERE}) AS now FROM visits ORDER BY vid, last_at DESC) l ON l.vid = v.id
  LEFT JOIN (SELECT z.vid, COUNT(*) FILTER (WHERE s.kind = 'r') AS r, COUNT(*) FILTER (WHERE s.kind = 'c') AS c, COUNT(*) FILTER (WHERE s.kind IN ('d','l')) AS d
    FROM visit_steps s JOIN visits z ON z.id = s.visit WHERE s.kind IN ('r','c','d','l') GROUP BY z.vid) a ON a.vid = v.id
  LEFT JOIN (SELECT DISTINCT z.vid, TRUE AS rep FROM visit_replays q JOIN visits z ON z.id = q.visit) p ON p.vid = v.id
  WHERE v.main = ''`;
const WHERE: Record<VFilter, string> = {
  all: "NOT me", now: "NOT me AND now", star: "NOT me AND star", new: "NOT me AND n <= 1", back: "NOT me AND n > 1", phone: `NOT me AND device LIKE '%"type":"phone"%'`,
  pc: `NOT me AND device LIKE '%"type":"pc"%'`, loc: "NOT me AND loc <> ''", me: "me",
};

type Places = Map<string, { label: string; icon: string }>;
async function places(): Promise<Places> {
  const m: Places = new Map([["hero", { label: "Hero", icon: "home" }]]);
  for (const s of await getSections()) m.set(s.slug, { label: s.nav_label || s.title, icon: layoutIcon(s.layout) });
  return m;
}
const hereOf = (s: string, m: Places) => (s.startsWith("s:") ? m.get(s.slice(2))?.label ?? s.slice(2) : s.startsWith("o:") ? `“${s.slice(2)}”` : "");
const deviceOf = (s: unknown): VDevice => { try { return { ...NO_DEVICE, ...(JSON.parse(String(s || "{}")) as Partial<VDevice>) }; } catch { return NO_DEVICE; } };
function toRow(r: Row, m: Places): VRow {
  return {
    id: String(r.id), name: String(r.name || r.auto_name || ""), star: !!r.star, me: !!r.me, device: deviceOf(r.device), city: String(r.city), country: String(r.country), ip: String(r.ip),
    n: Number(r.n), secs: Number(r.secs), first: iso(r.first_at), last: iso(r.last_at), now: !!r.now, here: hereOf(String(r.here), m), src: String(r.src),
    r: Number(r.r), c: Number(r.c), d: Number(r.d), loc: !!r.loc, rep: !!r.rep,
  };
}

/** the box on the Overview: who's here now and the latest five */
export async function visitorBox(): Promise<VBox> {
  const [m, rows, sum] = await Promise.all([
    places(), query(`SELECT * FROM (${LIST}) t WHERE NOT me ORDER BY now DESC, last_at DESC LIMIT 5`),
    queryOne(`SELECT (SELECT COUNT(DISTINCT z.vid) FROM visits z JOIN visitors v ON v.id = z.vid WHERE NOT v.me AND z.open AND z.last_at > NOW() - INTERVAL '50 seconds')::int AS now, (SELECT COUNT(*) FROM visitors WHERE main = '' AND NOT me)::int AS total`),
  ]);
  return { now: Number(sum?.now ?? 0), total: Number(sum?.total ?? 0), rows: rows.map((r) => toRow(r, m)) };
}

export async function listVisitors(opt: { q?: string; f?: VFilter; limit?: number }): Promise<VList> {
  const f = WHERE[opt.f ?? "all"] ? (opt.f ?? "all") : "all", limit = Math.min(5000, Math.max(10, Math.round(opt.limit ?? 50)));
  const q = one(opt.q, 80).replace(/^#/, ""), args: unknown[] = [];
  let find = "";
  if (q) {
    args.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`, `${q.toLowerCase().replace(/[^a-f0-9]/g, "") === q.toLowerCase() ? q.toLowerCase() : "-"}%`);
    find = ` AND ((name || ' ' || auto_name || ' ' || note || ' ' || device || ' ' || ip || ' ' || city || ' ' || country) ILIKE $1 OR id LIKE $2
      OR EXISTS (SELECT 1 FROM visits z WHERE z.vid = t.id AND (z.src || ' ' || z.ip || ' ' || z.city || ' ' || z.country || ' ' || z.dev) ILIKE $1)
      OR EXISTS (SELECT 1 FROM visits z JOIN visit_steps s ON s.visit = z.id WHERE z.vid = t.id AND s.label ILIKE $1))`;
  }
  const [m, rows, sum] = await Promise.all([
    places(),
    query(`SELECT * FROM (${LIST}) t WHERE ${WHERE[f]}${find} ORDER BY now DESC, last_at DESC LIMIT ${limit}`, args),
    queryOne(`SELECT ${Object.entries(WHERE).map(([k, w]) => `COUNT(*) FILTER (WHERE ${w})::int AS "${k}"`).join(", ")}, COUNT(*) FILTER (WHERE ${WHERE[f]}${find})::int AS found FROM (${LIST}) t`, args),
  ]);
  const counts = Object.fromEntries(Object.keys(WHERE).map((k) => [k, Number(sum?.[k] ?? 0)])) as Record<VFilter, number>;
  return { rows: rows.map((r) => toRow(r, m)), total: Number(sum?.found ?? 0), now: counts.now, counts };
}

export async function oneVisitor(id: string, limit = 30): Promise<VFull | null> {
  if (!ID.test(id)) return null;
  const main = await queryOne("SELECT COALESCE(NULLIF(main, ''), id) AS id FROM visitors WHERE id=$1", [id]);
  if (!main) return null;
  const vid = String(main.id), take = Math.min(400, Math.max(5, Math.round(limit)));
  const [m, r, visits, joined] = await Promise.all([
    places(), queryOne(`SELECT * FROM (${LIST}) t WHERE id=$1`, [vid]),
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
  const base = toRow(r, m);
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
      return {
        id: String(z.id), at: iso(z.started_at), secs: Number(z.secs), src: String(z.src), ip: String(z.ip), place: [z.city, z.country].filter(Boolean).join(", "), dev: String(z.dev), now: !!z.now, rep: !!z.rep,
        steps: out.map(({ ref: _ref, ...s }) => s),
      };
    }),
  };
}

// ---------- deleting: only ever the owner, and into the recycle bin first ----------
const marks = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `$${i + 1 + from}`).join(",");
/** Deletes visitors (with every browser joined to them), one visit, or everything. Answers with the recycle bin's number, for Undo. */
export async function deleteVisitors(what: { ids: string[] } | { visit: string } | "all"): Promise<{ bin: number | null; n: number }> {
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
    label = firsts.length === 1 ? `Visitor ${firsts[0].name || firsts[0].auto_name || shortId(String(firsts[0].id))}` : `${firsts.length} visitors`;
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
  const bin = await toBin("visitor", label, { visitors: people, visits, visit_steps: steps, visit_replays: heavy ? [] : replays });
  if (what === "all") for (const t of ["visit_replays", "visit_steps", "visits", "visitors"]) await query(`DELETE FROM ${t}`);
  else {
    for (let i = 0; i < vs.length; i += 400) {
      const part = vs.slice(i, i + 400);
      for (const t of ["visit_replays", "visit_steps"]) await query(`DELETE FROM ${t} WHERE visit IN (${marks(part.length)})`, part);
      await query(`DELETE FROM visits WHERE id IN (${marks(part.length)})`, part);
    }
    if (people.length) { const p = people.map((x) => String(x.id)); await query(`DELETE FROM visitors WHERE id IN (${marks(p.length)})`, p); }
  }
  return { bin, n: people.filter((p) => !p.main).length };
}
/** "This is me": a browser of the owner's own that isn't signed in is left out from then on */
export async function markMine(id: string, me: boolean) {
  if (ID.test(id)) await query("UPDATE visitors SET me=$2 WHERE id=$1 OR main=$1", [id, me]);
}
export const nameVisitor = (id: string, name: string) => (ID.test(id) ? query("UPDATE visitors SET name=$2 WHERE id=$1", [id, one(name, VLOG_MAX.name)]) : Promise.resolve([]));
export const noteVisitor = (id: string, note: string) => (ID.test(id) ? query("UPDATE visitors SET note=$2 WHERE id=$1", [id, note.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, VLOG_MAX.text)]) : Promise.resolve([]));
export async function starVisitors(ids: string[], on: boolean) {
  const ok = ids.filter((x) => ID.test(x)).slice(0, 500);
  if (ok.length) await query(`UPDATE visitors SET star=$${ok.length + 1} WHERE id IN (${marks(ok.length)})`, [...ok, on]);
}
