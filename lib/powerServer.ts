// Load-shedding mode on the server (lib/power.ts): the switchboard's state in `secrets` (key `power`), the log book (power_log) and the
// visitors' check-ins (power_live). Server only.
import { query, queryOne } from "./db";
import { anyCut, causeOf, cleanPower, LIGHT_KEYS, POWER_CITIES, schedNext, type PowerCfg } from "./power";

const KEY = "power", OPEN = "power_open";
const LIVE_S = 40; // a check-in counts as "here" for this long (visitors check in every 5 to 8 seconds)

export async function getPower(): Promise<PowerCfg> {
  const r = await queryOne<{ value: string }>("SELECT value FROM secrets WHERE key=$1", [KEY]).catch(() => null);
  try { return cleanPower(r?.value ? JSON.parse(r.value) : {}); } catch { return cleanPower({}); }
}
export async function putPower(c: PowerCfg) {
  await query("INSERT INTO secrets (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [KEY, JSON.stringify(cleanPower(c))]);
}

async function sectionNames(): Promise<Record<string, string>> {
  const rows = await query<{ slug: string; nav_label: string; title: string }>("SELECT slug, nav_label, title FROM sections").catch(() => []);
  return Object.fromEntries([["hero", "Hero"], ...rows.map((r) => [r.slug, r.nav_label || r.title])]);
}

/**
 * Keeps the log book in step with the switchboard: a line opens when anything is switched off (or a schedule or timer starts) and closes when
 * everything is back, even if nobody touched the dashboard (a timer running out, a schedule ending). Anyone's request can do it, so the open
 * line is claimed in `secrets` first, and only the request that claimed it writes it.
 */
export async function syncLog(c: PowerCfg, now = Date.now()) {
  const cut = anyCut(c, now);
  const open = await queryOne<{ value: string }>("SELECT value FROM secrets WHERE key=$1", [OPEN]).catch(() => null);
  if (cut && !open) {
    const claim = await queryOne("INSERT INTO secrets (key, value) VALUES ($1,'claim') ON CONFLICT DO NOTHING RETURNING key", [OPEN]);
    if (!claim) return;
    const row = await queryOne<{ id: number }>("INSERT INTO power_log (kind, cause) VALUES ('site',$1) RETURNING id", [causeOf(c, now, await sectionNames())]);
    await query("UPDATE secrets SET value=$2 WHERE key=$1", [OPEN, String(row?.id ?? "")]);
  } else if (!cut && open) {
    const gone = await queryOne<{ value: string }>("DELETE FROM secrets WHERE key=$1 RETURNING value", [OPEN]);
    const id = Number(gone?.value);
    if (id) await query("UPDATE power_log SET ended_at=NOW() WHERE id=$1 AND ended_at IS NULL", [id]);
  } else if (cut && open && Number(open.value)) {
    const cause = causeOf(c, now, await sectionNames());
    if (cause) await query("UPDATE power_log SET cause=$2 WHERE id=$1 AND cause<>$2", [Number(open.value), cause]);
  }
}
export async function openLogId() {
  const open = await queryOne<{ value: string }>("SELECT value FROM secrets WHERE key=$1", [OPEN]).catch(() => null);
  return Number(open?.value) || 0;
}

const merge = (text: string, add: Record<string, number>, max = false) => {
  let o: Record<string, number> = {};
  try { o = JSON.parse(text || "{}"); } catch { /* */ }
  for (const [k, v] of Object.entries(add)) o[k] = max ? Math.max(o[k] || 0, v) : (o[k] || 0) + v;
  return JSON.stringify(o);
};
/** the open line's biggest crowd in the dark and the lights they held */
export async function noteCrowd(logId: number) {
  const rows = await query<{ light: string; n: number }>(`SELECT light, COUNT(*)::int AS n FROM power_live WHERE dark AND at > NOW() - INTERVAL '${LIVE_S} seconds' GROUP BY light`);
  const total = rows.reduce((a, r) => a + Number(r.n), 0);
  if (!total) return;
  const row = await queryOne<{ lights: string }>("SELECT lights FROM power_log WHERE id=$1", [logId]);
  if (!row) return;
  const lights = merge(row.lights, Object.fromEntries(rows.filter((r) => r.light).map((r) => [r.light, Number(r.n)])), true);
  await query("UPDATE power_log SET caught=GREATEST(caught,$2), lights=$3 WHERE id=$1", [logId, total, lights]);
}
export async function addReact(logId: number, emoji: string) {
  const row = await queryOne<{ reacts: string }>("SELECT reacts FROM power_log WHERE id=$1", [logId]);
  if (row) await query("UPDATE power_log SET reacts=$2 WHERE id=$1", [logId, merge(row.reacts, { [emoji]: 1 })]);
}

/** what the Power Station's gauges, grid map and log book show */
export async function powerLive() {
  const c = await getPower(), now = Date.now();
  await syncLog(c, now).catch(() => {});
  const [load, live, rep, log] = await Promise.all([
    queryOne<{ n: number }>("SELECT COUNT(*)::int AS n FROM presence WHERE last_seen > NOW() - INTERVAL '75 seconds'").catch(() => null),
    query<{ light: string; dark: boolean; n: number }>(`SELECT light, dark, COUNT(*)::int AS n FROM power_live WHERE at > NOW() - INTERVAL '${LIVE_S} seconds' GROUP BY light, dark`).catch(() => []),
    query<{ city: string; n: number }>("SELECT city, COUNT(*)::int AS n FROM power_live WHERE gese_at > NOW() - INTERVAL '30 minutes' GROUP BY city").catch(() => []),
    query<{ id: number; kind: string; cause: string; city: string; started_at: string; ended_at: string | null; caught: number; lights: string; reacts: string }>(
      "SELECT id, kind, cause, city, started_at, ended_at, caught, lights, reacts FROM power_log ORDER BY id DESC LIMIT 40").catch(() => []),
  ]);
  const dark = live.filter((r) => r.dark).reduce((a, r) => a + Number(r.n), 0);
  const here = live.reduce((a, r) => a + Number(r.n), 0);
  const lights = Object.fromEntries(LIGHT_KEYS.map((k) => [k, live.filter((r) => r.dark && r.light === k).reduce((a, r) => a + Number(r.n), 0)]).filter(([, n]) => Number(n) > 0));
  const reports = Object.fromEntries(POWER_CITIES.map((x) => [x, Number(rep.find((r) => r.city === x)?.n ?? 0)]));
  const json = (s: string) => { try { return JSON.parse(s || "{}") as Record<string, number>; } catch { return {}; } };
  return {
    cfg: c, now,
    load: Math.max(Number(load?.n ?? 0), here), dark, lights, reports,
    next: Number.isFinite(schedNext(c, now)) ? schedNext(c, now) : -1, // minutes, -1 = nothing planned
    log: log.map((r) => ({ id: r.id, kind: r.kind, cause: r.cause, city: r.city, start: new Date(r.started_at).getTime(), end: r.ended_at ? new Date(r.ended_at).getTime() : 0, caught: r.caught, lights: json(r.lights), reacts: json(r.reacts) })),
  };
}
export type PowerLive = Awaited<ReturnType<typeof powerLive>>;
