import { query, queryOne } from "@/lib/db";
import { cityFrom, LIGHT_KEYS, POWER_REACTS, type PowerView } from "@/lib/power";
import { getSettings } from "@/lib/data";
import { addReact, getPower, noteCrowd, openLogId, syncLog } from "@/lib/powerServer";

/**
 * Load-shedding mode (lib/power.ts): each open page checks in every 5 to 8 seconds with its random id (the same `lc_vid` as "people here now")
 * and gets the switchboard, its own city (the division from the host's location headers, nothing finer), up to three other visitors in the dark
 * (city, light, and the name and avatar of their pass) and the "Current gese" counts per city. It also says whether it's in the dark and with which light, a reaction,
 * or its own cut starting or ending (`own`: charger, wifi, gese, back). Pages in the dashboard's frames and the owner send `count: false`.
 */
export const dynamic = "force-dynamic";
const NO_STORE = { headers: { "Cache-Control": "no-store" } };
const OWN = new Set(["charger", "wifi", "gese", "back"]);
const OWN_WORDS: Record<string, string> = { charger: "charger stopped", wifi: "Wi-Fi dropped", gese: "said Current gese" };

export async function POST(req: Request) {
  const now = Date.now();
  const h = req.headers;
  const city = cityFrom(h.get("x-vercel-ip-country") ?? "", h.get("x-vercel-ip-country-region") ?? "", h.get("x-vercel-ip-city") ?? "");
  const c = await getPower();
  if (!c.on) return Response.json({ on: false, now, city, others: [], reports: {} } satisfies PowerView, NO_STORE);
  const b = await req.json().catch(() => ({})) as { id?: unknown; dark?: unknown; light?: unknown; phone?: unknown; own?: unknown; react?: unknown; count?: unknown };
  const id = typeof b.id === "string" && /^[a-f0-9]{16,32}$/.test(b.id) ? b.id : "";
  const bot = /bot|crawl|spider|preview|headless/i.test(h.get("user-agent") ?? "");
  const count = !!id && !bot && b.count !== false;
  await syncLog(c, now).catch(() => {});

  if (count) {
    const dark = b.dark === true, light = typeof b.light === "string" && (LIGHT_KEYS as string[]).includes(b.light) ? b.light : "";
    const own = typeof b.own === "string" && OWN.has(b.own) ? b.own : "";
    await query(
      `INSERT INTO power_live (id, city, phone, dark, light, at) VALUES ($1,$2,$3,$4,$5,NOW())
       ON CONFLICT (id) DO UPDATE SET city=EXCLUDED.city, phone=EXCLUDED.phone, dark=EXCLUDED.dark, light=EXCLUDED.light, at=NOW()`,
      [id, city, b.phone === true, dark, dark ? light : ""]);
    if (own === "back") {
      const r = await queryOne<{ own_log: number | null }>("SELECT own_log FROM power_live WHERE id=$1", [id]);
      if (r?.own_log) await query("UPDATE power_log SET ended_at=NOW() WHERE id=$1 AND ended_at IS NULL", [r.own_log]);
      await query("UPDATE power_live SET gese_at=NULL, own_log=NULL WHERE id=$1", [id]);
    } else if (own) {
      const cur = await queryOne<{ own_log: number | null }>("SELECT own_log FROM power_live WHERE id=$1", [id]);
      let logId = Number(cur?.own_log) || 0;
      if (!logId) {
        const row = await queryOne<{ id: number }>("INSERT INTO power_log (kind, cause, city, caught) VALUES ('own',$1,$2,1) RETURNING id", [`A visitor's own power cut (${OWN_WORDS[own]})`, city]);
        logId = Number(row?.id) || 0;
      }
      await query("UPDATE power_live SET gese_at=NOW(), own_log=$2 WHERE id=$1", [id, logId || null]);
    }
    const open = dark ? await openLogId() : 0;
    if (open && Math.random() < 0.35) await noteCrowd(open).catch(() => {});
    if (typeof b.react === "string" && (POWER_REACTS as readonly string[]).includes(b.react)) {
      const mine = await queryOne<{ own_log: number | null }>("SELECT own_log FROM power_live WHERE id=$1", [id]);
      const target = open || (await openLogId()) || Number(mine?.own_log) || 0;
      if (target) await addReact(target, b.react).catch(() => {});
    }
    if (Math.random() < 0.02) await query("DELETE FROM power_live WHERE at < NOW() - INTERVAL '1 day'").catch(() => {});
  }

  const [others, rep] = await Promise.all([
    c.others
      ? query<{ city: string; light: string; name: string | null; av: string | null }>("SELECT v.city, v.light, p.name, p.av FROM power_live v LEFT JOIN passes p ON p.vid = v.id WHERE v.dark AND v.at > NOW() - INTERVAL '40 seconds' AND v.id <> $1 ORDER BY v.at DESC LIMIT 3", [id || "-"]).catch(() => [])
      : Promise.resolve([]),
    query<{ city: string; n: number }>("SELECT city, COUNT(*)::int AS n FROM power_live WHERE gese_at > NOW() - INTERVAL '30 minutes' GROUP BY city").catch(() => []),
  ]);
  const passes = others.some((o) => o.name) ? (await getSettings()).ops.passes : null, named = !!passes?.on && passes.live;
  const view: PowerView = {
    on: true, cfg: c, now, city,
    others: others.map((o) => ({ city: o.city, light: o.light, ...(named && o.name ? { name: o.name, av: o.av ?? "" } : {}) })),
    reports: Object.fromEntries(rep.map((r) => [r.city, Number(r.n)])),
  };
  return Response.json(view, NO_STORE);
}
