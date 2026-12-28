import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { getAuthRow, getSettings } from "./data";
import { query, queryOne, type Row } from "./db";
import { deviceName } from "./ops";
import { ipHint, ipOf } from "./opsServer";

const COOKIE = "lc_admin";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
/** which of the owner's own browsers this is (2026-12-28). Set at sign-in, kept for 400 days, so the next sign-in knows the device by name. */
const DEVICE_COOKIE = "lc_dev";
const DEVICE_AGE = 60 * 60 * 24 * 400;
/** After the last dashboard tab says goodbye, this long before the session is dead. It must stay longer than the ping's own 30 seconds
 *  (`AdminLock.tsx`): a page moving to the next page, and any other tab still open, then always speaks inside it and takes the goodbye back. */
const BYE_GRACE_MS = 35_000;

function secret() {
  let s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV !== "production") s = "dev-only-secret-change-me-please";
  if (!s || s.length < 16) throw new Error("AUTH_SECRET must be set (at least 16 characters).");
  return new TextEncoder().encode(s);
}

const sha = (s: string) => createHash("sha256").update(s).digest();
const sameText = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}

function verifyHash(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(pw, salt, 64);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The password set in the dashboard works, and the ADMIN_PASSWORD environment
 * variable always works too, as a recovery key if you forget the dashboard one.
 */
export async function checkLogin(username: string, password: string) {
  const [settings, auth] = await Promise.all([getSettings(), getAuthRow()]);
  const userOk = sameText(username.trim().toLowerCase(), settings.adminUsername.trim().toLowerCase());
  const envPw = process.env.ADMIN_PASSWORD ?? "";
  const envOk = envPw.length > 0 && sameText(password, envPw);
  const dbOk = auth.passwordHash ? verifyHash(password, auth.passwordHash) : false;
  return userOk && (envOk || dbOk);
}

export async function checkCurrentPassword(password: string) {
  const auth = await getAuthRow();
  const envPw = process.env.ADMIN_PASSWORD ?? "";
  return (envPw && sameText(password, envPw)) || (auth.passwordHash ? verifyHash(password, auth.passwordHash) : false);
}

/**
 * This browser as one of the owner's own devices (2026-12-28, they asked for "this PC" to be the default): a secret id in its own long-lived
 * cookie and a row in `devices`, so the sign-in page can greet it by name and fill the username in. The very first one becomes the default,
 * because the owner signs in from their own PC. The name is theirs to change in Settings → Your devices.
 */
async function markDevice(): Promise<string> {
  const h = await headers(), jar = await cookies();
  const had = jar.get(DEVICE_COOKIE)?.value ?? "";
  const did = /^[a-f0-9]{24}$/.test(had) ? had : randomBytes(12).toString("hex");
  const guess = deviceName(h.get("user-agent") ?? ""), hint = ipHint(ipOf(h));
  const rows = await query(
    `INSERT INTO devices (did, guess, ip_hint, signins, main) VALUES ($1,$2,$3,1,NOT EXISTS (SELECT 1 FROM devices))
     ON CONFLICT (did) DO UPDATE SET guess=EXCLUDED.guess, ip_hint=EXCLUDED.ip_hint, signins=devices.signins+1, last_at=NOW() RETURNING did`, [did, guess, hint]);
  if (!rows.length) return "";
  jar.set(DEVICE_COOKIE, did, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DEVICE_AGE });
  return did;
}

/** signs this device in: a session of its own (Settings → Your devices can sign it out alone), and the owner's mark for the site */
export async function createSession() {
  const { sessionVersion } = await getAuthRow();
  const h = await headers();
  const sid = randomBytes(12).toString("hex");
  const did = await markDevice().catch(() => "");
  await query("INSERT INTO sessions (sid, device, ip_hint, did) VALUES ($1,$2,$3,$4)", [sid, deviceName(h.get("user-agent") ?? ""), ipHint(ipOf(h)), did]);
  const token = await new SignJWT({ role: "admin", v: sessionVersion, sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE });
  jar.set(OWNER_MARK, "1", { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE });
}
/** this device's session, to mark it in the list of devices */
export async function currentSid() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return "";
  try { return String((await jwtVerify(token, secret())).payload.sid ?? ""); } catch { return ""; }
}

export async function destroySession() {
  const sid = await currentSid();
  if (sid) await query("UPDATE sessions SET revoked=true WHERE sid=$1", [sid]);
  const c = await cookies();
  c.delete(COOKIE);
  c.delete(OWNER_MARK);
}
/** Not a login: only tells the website's own scripts that the owner is here (they see the site past maintenance or private mode,
 *  and their visits aren't counted unless they want). Every save and every page of the dashboard still checks the real cookie. */
export const OWNER_MARK = "lc_owner";

/**
 * The lock (2026-12-28, the owner asked): with the dashboard closed on a device, that device is signed out. Every open dashboard tab says
 * "I'm here" every 30 seconds (`AdminLock.tsx` → `/api/admin/ping`), so a closed tab, a closed browser, a sleeping or switched-off computer and
 * a power cut all look the same here — the words simply stop. `bye_at` is the last word a closing tab manages to send, which makes it quick
 * rather than waiting out the clock; moving from one dashboard page to the next clears it well inside `BYE_GRACE_MS`.
 * Answers how long a session may be silent, or 0 while the lock is off.
 */
export async function lockWindowMs() {
  const lock = (await getSettings()).ops.lock;
  return lock.on ? Math.max(1, lock.minutes) * 60_000 + 45_000 : 0; // the ping's own gap is the slack
}
const silentFor = (row: Row) => Date.now() - new Date(String(row.last_seen)).getTime();
const saidBye = (row: Row) => (row.bye_at ? Date.now() - new Date(String(row.bye_at)).getTime() : -1);

/** this session is alive: the dashboard is open on it, or was a moment ago */
export async function sessionLive(sid: string): Promise<{ row: Row; live: boolean } | null> {
  const row = await queryOne<Row>("SELECT revoked, last_seen, bye_at FROM sessions WHERE sid=$1", [sid]);
  if (!row || row.revoked) return null;
  const win = await lockWindowMs();
  return { row, live: !win || (silentFor(row) <= win && saidBye(row) <= BYE_GRACE_MS) };
}
/** the dashboard is open here: said on every ping and on every dashboard page and save */
export async function touchSession(sid?: string) {
  const id = sid ?? (await currentSid());
  if (id) await query("UPDATE sessions SET last_seen=NOW(), bye_at=NULL WHERE sid=$1", [id]);
}
/** the last dashboard tab is closing (sendBeacon on pagehide); a ping within BYE_GRACE_MS takes it back */
export async function byeSession() {
  const sid = await currentSid();
  if (sid) await query("UPDATE sessions SET bye_at=NOW() WHERE sid=$1", [sid]);
  return !!sid;
}
/** the ping: "ok" while the dashboard may stay open, "gone" once this session is over (the row is closed then, so Your devices stays true) */
export async function pingSession(): Promise<"ok" | "gone" | "none"> {
  const sid = await currentSid();
  if (!sid) return "none";
  const { sessionVersion } = await getAuthRow();
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  try { if ((await jwtVerify(token, secret())).payload.v !== sessionVersion) return "gone"; } catch { return "none"; }
  const s = await sessionLive(sid);
  if (!s) return "gone";
  if (!s.live) { await query("UPDATE sessions SET revoked=true WHERE sid=$1", [sid]); return "gone"; }
  await touchSession(sid);
  return "ok";
}

export async function isAdmin() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.role !== "admin") return false;
    const { sessionVersion } = await getAuthRow();
    if (payload.v !== sessionVersion) return false;
    // a device signed out on its own (Settings → Your devices); sign-ins from before devices were listed have no session id
    if (payload.sid) {
      const s = await sessionLive(String(payload.sid));
      // only refused here, never closed: this runs on the public site too (marking the owner's own visits), where nothing should be written
      if (!s || !s.live) return false;
      if (silentFor(s.row) > 60_000) await query("UPDATE sessions SET last_seen=NOW(), bye_at=NULL WHERE sid=$1", [String(payload.sid)]);
    }
    return true;
  } catch {
    return false;
  }
}

/** which known browser this is, for "This one" in Settings → Your devices */
export async function thisDevice() {
  const did = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
  return /^[a-f0-9]{24}$/.test(did) ? did : "";
}

/** the sign-in page's greeting: this browser as the owner named it, if it has signed in before (the cookie is this device's own secret) */
export async function knownDevice(): Promise<{ name: string; main: boolean } | null> {
  const did = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
  if (!/^[a-f0-9]{24}$/.test(did)) return null;
  const row = await queryOne<Row>("SELECT name, guess, main FROM devices WHERE did=$1", [did]);
  return row ? { name: String(row.name || row.guess || "this device"), main: !!row.main } : null;
}

/** proof that the password was right, for the two-step login's second step (5 minutes) */
export async function makeTicket() {
  return new SignJWT({ t: "2fa" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(secret());
}
export async function checkTicket(t: string) {
  try { return (await jwtVerify(t, secret())).payload.t === "2fa"; } catch { return false; }
}

/** Call at the top of every admin page and every action that changes data. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login?gone=1");
  // a dashboard page or a save is the owner being here: it takes back a closing tab's goodbye, so moving between pages never signs them out
  await touchSession().catch(() => {});
}
