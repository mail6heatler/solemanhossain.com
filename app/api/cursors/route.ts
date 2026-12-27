import { createHash } from "node:crypto";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { cityFrom, LIGHT_KEYS } from "@/lib/power";
import type { CursorPt, CursorRemote, CursorView } from "@/lib/cursors";

/**
 * Live cursors (2026-11-30, the owner's ask): every open public page sends its pointer here about once a second while someone else is on
 * the same page (every 5 s while alone) and gets everyone else's back. A sample is where the pointer is relative to what it's over (a card
 * by its link, a section by its id, the footer, or the page), so it lands on the same thing on a screen of any size. Each row keeps the last
 * ~2.5 s of samples, moved into the server's clock, and readers play them back about 1.5 s behind, smoothly.
 * The visitor's random id is never sent back; others get a short hash of it, the name and avatar of their pass (the Terms box, whose rules say
 * so; Settings, Names and avatars), the division or country from the host's
 * location headers, mouse or phone, the load-shedding light they hold. Rows go 6 s after the last check-in, or at once when the page closes.
 */
export const dynamic = "force-dynamic";
const NO_STORE = { headers: { "Cache-Control": "no-store" } };
const KEY = /^(c:\/[^\s"'<>\\]{1,180}|s:[\w-]{1,80}|f|d)$/;


const clampN = (v: unknown, lo: number, hi: number) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : NaN);

export async function POST(req: Request) {
  const now = Date.now();
  const { cursors: cfg, passes } = (await getSettings()).ops, named = passes.on && passes.live;
  if (!cfg.on) return Response.json({ on: false, now, others: [] } satisfies CursorView, NO_STORE);
  const b = await req.json().catch(() => ({})) as { id?: unknown; page?: unknown; kind?: unknown; now?: unknown; pts?: unknown; light?: unknown; hide?: unknown; gone?: unknown };
  const id = typeof b.id === "string" && /^[a-f0-9]{16,32}$/.test(b.id) ? b.id : "";
  if (!id) return Response.json({ on: true, now, others: [] } satisfies CursorView, NO_STORE);
  if (b.gone === true) { await query("DELETE FROM cursors WHERE id=$1", [id]).catch(() => {}); return new Response(null, { status: 204 }); }
  const page = typeof b.page === "string" && /^\/[^\s"'<>\\]{0,200}$/.test(b.page) ? b.page : "/";
  const kind = b.kind === "phone" ? "phone" : "mouse";
  const h = req.headers;
  const bot = /bot|crawl|spider|preview|headless/i.test(h.get("user-agent") ?? "");
  const owner = await isAdmin().catch(() => false);
  const hide = b.hide === true || bot || (owner && !cfg.owner) || (kind === "phone" && !cfg.phones);

  if (hide) await query("DELETE FROM cursors WHERE id=$1", [id]).catch(() => {});
  else {
    const country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
    const city = cityFrom(country, h.get("x-vercel-ip-country-region") ?? "", h.get("x-vercel-ip-city") ?? "");
    const shift = typeof b.now === "number" && isFinite(b.now) ? now - b.now : 0;
    const pts: CursorPt[] = [];
    for (const p of Array.isArray(b.pts) ? (b.pts as unknown[]).slice(-40) : []) {
      if (!Array.isArray(p)) continue;
      const t = clampN(p[0], 0, 9e15), rx = clampN(p[2], -1, 2), ry = clampN(p[3], -1, 2);
      if (isNaN(t) || isNaN(rx) || isNaN(ry) || typeof p[1] !== "string" || !KEY.test(p[1])) continue;
      pts.push([Math.round(t + shift), p[1], Math.round(rx * 1e4) / 1e4, Math.round(ry * 1e4) / 1e4]);
    }
    const light = typeof b.light === "string" && (LIGHT_KEYS as string[]).includes(b.light) ? b.light : "";
    await query(
      `INSERT INTO cursors (id, page, city, cc, kind, owner, light, pts, at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())
       ON CONFLICT (id) DO UPDATE SET page=EXCLUDED.page, city=EXCLUDED.city, cc=EXCLUDED.cc, kind=EXCLUDED.kind, owner=EXCLUDED.owner, light=EXCLUDED.light, pts=EXCLUDED.pts, at=NOW()`,
      [id, page, city, city === "Abroad" ? country.slice(0, 2) : "", kind, owner, light, JSON.stringify(pts)]).catch(() => {});
    if (Math.random() < 0.03) await query("DELETE FROM cursors WHERE at < NOW() - INTERVAL '1 minute'").catch(() => {});
  }

  const rows = await query<{ id: string; city: string; cc: string; kind: string; owner: boolean; light: string; pts: string; name: string | null; av: string | null }>(
    "SELECT c.id, c.city, c.cc, c.kind, c.owner, c.light, c.pts, p.name, p.av FROM cursors c LEFT JOIN passes p ON p.vid = c.id WHERE c.page=$1 AND c.id<>$2 AND c.at > NOW() - INTERVAL '6 seconds' ORDER BY c.at DESC LIMIT 12",
    [page, id]).catch(() => []);
  const others: CursorRemote[] = rows
    .filter((r) => (cfg.owner || !r.owner) && (cfg.phones || r.kind !== "phone"))
    .map((r) => {
      let pts: CursorPt[] = [];
      try { pts = JSON.parse(r.pts) as CursorPt[]; } catch { /* */ }
      return { k: createHash("sha256").update(r.id).digest("hex").slice(0, 10), ...(named && !r.owner && r.name ? { name: r.name, av: r.av ?? "" } : {}), city: r.city, cc: r.cc, kind: r.kind === "phone" ? "phone" : "mouse", owner: !!r.owner, light: r.light, pts };
    });
  return Response.json({ on: true, now: Date.now(), others } satisfies CursorView, NO_STORE);
}
