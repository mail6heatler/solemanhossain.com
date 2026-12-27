import { agree, changePass, moreNames, myAgreement, myPass, notShared, reject, stillGood, termsFor } from "@/lib/termsServer";

/**
 * The Terms box (components/site/TermsBox.tsx): what it shows and a few names nobody has (GET), more names for Roll (`?names`), this browser's own
 * copy of its agreement (`?copy`), its pass (`?pass`, changed with `pass`), whether it may just come in (`?ok`), and Agree, Reject or a location that wasn't shared (POST). What's kept, and when, is in lib/termsServer.ts.
 */
export const dynamic = "force-dynamic";
const out = (x: unknown) => Response.json(x, { headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.has("names")) return out({ names: await moreNames() });
  if (q.has("ok")) return out({ ok: await stillGood(q.get("ok") ?? "").catch(() => true) });
  if (q.has("pass")) return out({ pass: await myPass(), names: await moreNames() });
  if (q.has("copy")) return out({ copy: await myAgreement() });
  return out({ data: await termsFor() });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 4000) return out({ ok: false });
  const b = (() => { try { return JSON.parse(raw) as Record<string, unknown>; } catch { return {}; } })();
  if (b.act === "agree") return out(await agree(req, b).catch((e) => { console.error("agree", e); return { ok: false, say: "That didn't go through. Press it once more." }; }));
  if (b.act === "pass") return out(await changePass(req, b).catch((e) => { console.error("pass", e); return { ok: false, say: "That didn't go through. Press it once more." }; }));
  if (b.act === "reject") await reject(req).catch((e) => console.error("reject", e));
  if (b.act === "noloc") await notShared(req, b.r).catch((e) => console.error("noloc", e));
  return out({ ok: true });
}
