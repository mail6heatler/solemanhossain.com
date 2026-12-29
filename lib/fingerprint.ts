import { createHash, createPublicKey, randomBytes, verify } from "crypto";
import { headers } from "next/headers";
import { query, queryOne } from "./db";

/**
 * Fingerprint or face on a remembered browser (2026-12-29, the owner's pick): it takes the PIN's place, or the PIN's job when that's off.
 * The device checks the finger or face by itself and answers with a signature; nothing about the finger ever reaches the site. This is the
 * browser's own "passkey" (WebAuthn), checked here with Node's own crypto.
 *
 * **It only works together with the browser's own key** (lib/auth.ts `rememberedHere`): `devices.fp_key` hangs on that browser's row, and nobody
 * gets a question to sign without the key's cookie. So if Google or Apple copies the passkey to the owner's other devices, which they don't want
 * for anything that opens the dashboard, the copy opens nothing there.
 *
 * A question (`fp_ch`) is random, kept on the browser's row, good for 5 minutes and for one answer. It's tied to the site's address: on a new
 * address the owner sets the finger up again, and the PIN and password carry on.
 */
export type Question = { ch: string; rp: string; id: string };
type For = "new" | "in";

/** the site as the browser sees it: a signature made for any other address is refused */
async function here() {
  const h = await headers(), host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  const rp = host.replace(/:\d+$/, ""), proto = rp === "localhost" ? "http" : "https";
  return { rp, origin: `${proto}://${host}` };
}

export async function ask(did: string, why: For): Promise<Question> {
  const ch = randomBytes(32).toString("base64url");
  const row = await queryOne("UPDATE devices SET fp_ch=$2, fp_ch_at=NOW() WHERE did=$1 RETURNING fp_id", [did, `${why}:${ch}`]);
  return { ch, rp: (await here()).rp, id: String(row?.fp_id ?? "") };
}

const bin = (v: unknown, max = 4000) => { const s = typeof v === "string" ? v : ""; return /^[\w-]+$/.test(s) && s.length <= max ? Buffer.from(s, "base64url") : null; };
const sha = (b: Buffer | string) => createHash("sha256").update(b).digest();

/** what the browser says it signed: the right kind, for this address, answering the question waiting on this browser's row (which is used up here) */
async function answers(did: string, data: Buffer, why: For): Promise<"ok" | "old" | "no"> {
  let c: { type?: string; challenge?: string; origin?: string; crossOrigin?: boolean };
  try { c = JSON.parse(data.toString("utf8")); } catch { return "no"; }
  if (c.type !== (why === "new" ? "webauthn.create" : "webauthn.get") || c.origin !== (await here()).origin || c.crossOrigin || !/^[\w-]{43}$/.test(c.challenge ?? "")) return "no";
  const used = await query("UPDATE devices SET fp_ch='' WHERE did=$1 AND fp_ch=$2 AND fp_ch_at > NOW() - INTERVAL '5 minutes' RETURNING did", [did, `${why}:${c.challenge}`]);
  return used.length ? "ok" : "old";
}
/** the device's own part: made for this address, by someone who was there (1) and whose finger, face or device PIN was checked (4) */
async function seen(auth: Buffer) {
  return auth.length >= 37 && auth.subarray(0, 32).equals(sha((await here()).rp)) && (auth[32] & 5) === 5;
}

/** the kinds of key devices make: ES256 (phones, Macs), RS256 (Windows Hello), Ed25519 */
function keyOf(spki: Buffer, alg: number) {
  try {
    const k = createPublicKey({ key: spki, format: "der", type: "spki" }), d = k.asymmetricKeyDetails;
    if (alg === -7 && k.asymmetricKeyType === "ec" && d?.namedCurve === "prime256v1") return k;
    if (alg === -257 && k.asymmetricKeyType === "rsa" && (d?.modulusLength ?? 0) >= 2048) return k;
    if (alg === -8 && k.asymmetricKeyType === "ed25519") return k;
  } catch { /* not a key */ }
  return null;
}

/** keeps a finger or face for this browser; the owner is signed in and has just typed the password (app/fingerActions.ts) */
export async function addFinger(did: string, raw: unknown): Promise<"ok" | "old" | "no"> {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = bin(o.id, 1400), data = bin(o.data), auth = bin(o.auth), key = bin(o.key), alg = Number(o.alg);
  if (!id || !data || !auth || !key || !keyOf(key, alg)) return "no";
  const a = await answers(did, data, "new");
  if (a !== "ok") return a;
  // the new key's id is in what the device itself wrote: after its own 16 bytes and the id's length
  const n = auth.length > 55 ? auth.readUInt16BE(53) : 0;
  if (!(await seen(auth)) || !(auth[32] & 64) || !auth.subarray(55, 55 + n).equals(id)) return "no";
  await query("UPDATE devices SET fp_id=$2, fp_key=$3, fp_alg=$4, fp_n=$5, fp_at=NOW() WHERE did=$1", [did, id.toString("base64url"), key.toString("base64url"), alg, auth.readUInt32BE(33)]);
  return "ok";
}

/** a finger or face at the sign-in page: "old" when the question ran out (nobody's fault), "no" when it isn't the one kept for this browser */
export async function tryFinger(did: string, raw: string): Promise<"ok" | "old" | "no"> {
  let o: Record<string, unknown>;
  try { o = JSON.parse(raw); } catch { return "no"; }
  const id = bin(o?.id, 1400), data = bin(o?.data), auth = bin(o?.auth), sig = bin(o?.sig);
  const row = await queryOne("SELECT fp_id, fp_key, fp_alg, fp_n FROM devices WHERE did=$1 AND fp_id <> ''", [did]);
  if (!row || !id || !data || !auth || !sig || id.toString("base64url") !== String(row.fp_id)) return "no";
  const a = await answers(did, data, "in");
  if (a !== "ok") return a;
  const alg = Number(row.fp_alg), key = keyOf(Buffer.from(String(row.fp_key), "base64url"), alg);
  if (!key || !(await seen(auth))) return "no";
  let good = false;
  try { good = verify(alg === -8 ? null : "sha256", Buffer.concat([auth, sha(data)]), key, sig); } catch { /* not a signature */ }
  if (!good) return "no";
  // devices that count their signatures only ever count up; a copy of the key would fall behind
  const n = auth.readUInt32BE(33);
  if (n && n <= Number(row.fp_n)) return "no";
  if (n) await query("UPDATE devices SET fp_n=$2 WHERE did=$1", [did, n]);
  return "ok";
}
