import { savePlace } from "@/lib/visitsServer";

export const dynamic = "force-dynamic";

/** the visitor pressed the footer's location button and their browser allowed it (components/site/ShareLocation.tsx) */
export async function POST(req: Request) {
  try { return Response.json(await savePlace(req)); }
  catch (e) { console.error("visit/place", e); return Response.json({ ok: false }, { status: 500 }); }
}
