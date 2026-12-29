"use server";
// Fingerprint or face on a remembered browser (2026-12-29): setting it up from Settings, and the question the sign-in page has signed.
// The checking is in lib/fingerprint.ts; signing in with it goes through `login` in app/actions.ts like every other way in.
import { checkCurrentPassword, FORGET_FINGER, rememberedHere, requireAdmin } from "@/lib/auth";
import { addFinger, ask, type Question } from "@/lib/fingerprint";
import { getSettings } from "@/lib/data";
import { query } from "@/lib/db";

type R = { ok: true; note?: string } | { ok: false; error: string };
const fail = (error: string): R => ({ ok: false, error });

/** the sign-in page's question. Open to anyone, so it only answers a browser that holds its own key and has a finger or face set up */
export async function fingerAsk(): Promise<Question | null> {
  if (!(await getSettings()).ops.finger.on) return null;
  const mine = await rememberedHere();
  return mine?.finger ? ask(mine.did, "in") : null;
}

/** first the password (what opens the dashboard is only changed with it), then the device is asked for the finger or face */
export async function fingerStart(password: string): Promise<{ ok: true; q: Question } | { ok: false; error: string }> {
  await requireAdmin();
  if (!(await getSettings()).ops.finger.on) return { ok: false, error: "Switch this on and press Save first." };
  const mine = await rememberedHere();
  if (!mine) return { ok: false, error: "This browser isn't remembered. Sign in again with Remember this browser ticked, then come back here." };
  if (!(await checkCurrentPassword(String(password ?? "")))) { await new Promise((r) => setTimeout(r, 900)); return { ok: false, error: "That isn't your password." }; }
  return { ok: true, q: await ask(mine.did, "new") };
}
export async function fingerSave(made: unknown): Promise<R> {
  await requireAdmin();
  const mine = await rememberedHere();
  if (!mine) return fail("This browser isn't remembered any more.");
  const r = await addFinger(mine.did, made);
  if (r === "old") return fail("That took a while. Type your password and try once more.");
  return r === "ok" ? { ok: true, note: "Done. Next time you sign in here, press Continue and use your finger or face." } : fail("Your device's answer couldn't be checked, so nothing was saved. Try again.");
}
/** taken back for any browser: it asks for the PIN again */
export async function fingerForget(did: string): Promise<R> {
  await requireAdmin();
  if (!/^[a-f0-9]{24}$/.test(did)) return fail("That device isn't in the list any more.");
  await query(`UPDATE devices SET ${FORGET_FINGER} WHERE did=$1`, [did]);
  return { ok: true, note: "Fingerprint or face removed from that browser." };
}
