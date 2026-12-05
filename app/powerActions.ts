"use server";
// The Power Station's levers and switches (lib/power.ts). The dashboard sends them when the owner presses Save (ZAP when pressed): it writes the
// switchboard, nothing public is rebuilt, and visitors hear about it on their next check-in (/api/power, every 5 to 8 seconds).
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { cleanPower, type PowerCfg } from "@/lib/power";
import { getPower, powerLive as liveData, putPower, syncLog, type PowerLive } from "@/lib/powerServer";

type R = { ok: true; live: PowerLive } | { ok: false; error: string };

/** changes some of the switchboard; pulling the main breaker starts its timer, pushing it up clears it */
export async function powerSet(patch: Partial<PowerCfg>): Promise<R> {
  await requireAdmin();
  try {
    const cur = await getPower(), now = Date.now();
    const next = cleanPower({ ...cur, ...patch });
    if ("main" in patch) {
      if (!next.main && cur.main) { next.offAt = now; next.offUntil = next.timerMin ? now + next.timerMin * 60000 : 0; }
      if (next.main) { next.offAt = 0; next.offUntil = 0; }
      // a breaker its timer already brought back counts as up: pulling it again starts afresh
      if (!next.main && !cur.main && cur.offUntil && now >= cur.offUntil) { next.offAt = now; next.offUntil = next.timerMin ? now + next.timerMin * 60000 : 0; }
    }
    if ("timerMin" in patch && !next.main) next.offUntil = next.timerMin ? now + next.timerMin * 60000 : 0;
    if ("surgeAt" in patch) next.surgeAt = now;
    await putPower(next);
    await syncLog(next, now).catch(() => {});
    return { ok: true, live: await liveData() };
  } catch (e) { console.error("powerSet", e); return { ok: false, error: "That didn't reach the switchboard. Check your connection and try again." }; }
}

/** the gauges, grid map and log book, asked every few seconds while the page is open */
export async function powerLive(): Promise<R> {
  await requireAdmin();
  try { return { ok: true, live: await liveData() }; }
  catch (e) { console.error("powerLive", e); return { ok: false, error: "Couldn't read the gauges just now." }; }
}

/** empties the log book */
export async function powerClearLog(): Promise<R> {
  await requireAdmin();
  try { await query("DELETE FROM power_log WHERE ended_at IS NOT NULL"); return { ok: true, live: await liveData() }; }
  catch (e) { console.error("powerClearLog", e); return { ok: false, error: "Couldn't clear the log book just now." }; }
}
