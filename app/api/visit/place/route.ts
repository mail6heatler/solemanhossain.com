import { answerLoc } from "@/lib/termsServer";
import { savePlace } from "@/lib/visitsServer";

export const dynamic = "force-dynamic";

/** the visitor agreed in the Terms box or pressed the footer's location button, and their browser allowed it (TermsView.tsx, ShareLocation.tsx) */
export async function POST(req: Request) {
  try { return Response.json(await savePlace(req, (id, town) => answerLoc(id, "shared", town))); }
  catch (e) { console.error("visit/place", e); return Response.json({ ok: false }, { status: 500 }); }
}
