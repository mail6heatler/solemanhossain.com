import { recordVisit } from "@/lib/visitsServer";

/**
 * The visitor log's recorder checks in here (components/site/visitLogEngine.ts): every 20 seconds while a page is open and being used, on a new
 * section, and once more as it closes. What's kept and what each switch turns off is in lib/visitsServer.ts. The answer only says whether to go on.
 */
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const r = await recordVisit(req).catch((e) => { console.error("visit", e); return { on: true }; });
  return Response.json(r, { headers: { "Cache-Control": "no-store" } });
}
