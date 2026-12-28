import { byeSession, pingSession } from "@/lib/auth";

/**
 * The dashboard's "I'm here" (2026-12-28, the owner asked for the dashboard to sign itself out when it's closed). Every open dashboard tab posts
 * here every 30 seconds (`components/admin/AdminLock.tsx`); the last tab to close posts `bye` with `sendBeacon`. Nothing else is in it: the session
 * is read from the sign-in cookie, so a page can't ping for a session it doesn't hold.
 */
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const what = (await req.text().catch(() => "")).slice(0, 8);
  if (what === "bye") {
    await byeSession().catch(() => false);
    // sendBeacon ignores the answer; 204 keeps it quiet in the browser's network list
    return new Response(null, { status: 204 });
  }
  const state = await pingSession().catch(() => "none" as const);
  return Response.json({ ok: state === "ok", gone: state !== "ok" }, { headers: { "cache-control": "no-store" } });
}
