import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { getAuthRow, getSettings } from "./data";
import { query, queryOne, wakeDb, type Row } from "./db";
import { deviceName, PIN_LENGTH } from "./ops";
import { getSecret, ipHint, ipOf, setSecret } from "./opsServer";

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

/** signs this device in: a session of its own (Settings → Your devices can sign it out alone), and the owner's mark for the site. Answers which device it is */
export async function createSession() {
  const h = await headers();
  const sid = randomBytes(12).toString("hex");
  const [{ sessionVersion }, did] = await Promise.all([getAuthRow(), markDevice().catch(() => "")]);
  await query("INSERT INTO sessions (sid, device, ip_hint, did) VALUES ($1,$2,$3,$4)", [sid, deviceName(h.get("user-agent") ?? ""), ipHint(ipOf(h)), did]);
  const token = await new SignJWT({ role: "admin", v: sessionVersion, sid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE });
  jar.set(OWNER_MARK, "1", { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE });
  return did;
}

/**
 * Remember this browser (2026-12-29, the owner: "the site will save it with heavy protection", and removable from the dashboard anywhere).
 * **The password is never kept, here or in the browser.** A remembered browser holds a key of its own, 256 random bits in a cookie no script can
 * read, sent only to /admin; `devices.key_hash` has only its hash, so the database lets nobody in. Emptying `key_hash` (Settings → Your devices,
 * a changed password, Log out everywhere) makes the browser's key worthless at once. The browser is only the first half: with `ops.pin` on it
 * also asks for the owner's PIN, and with two-step login on still for the code.
 */
/** what forgetting a finger or face empties, and what forgetting a browser does: its key, its wrong PINs and its finger. **Every place that forgets one uses these.** */
export const FORGET_FINGER = "fp_id='', fp_key='', fp_alg=0, fp_n=0, fp_at=NULL, fp_ch='', fp_ch_at=NULL";
export const FORGET_KEY = `key_hash='', key_at=NULL, pin_tries=0, ${FORGET_FINGER}`;
const KEY_COOKIE = "lc_key", KEY_PATH = "/admin";
const keyHash = (key: string) => createHash("sha256").update(`browser:${key}`).digest("hex");
const putKey = async (key: string) => (await cookies()).set(KEY_COOKIE, key, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: KEY_PATH, maxAge: DEVICE_AGE });

type Remembered = { did: string; tries: number; key: string; /** a finger or face is set up on it */ finger: boolean };
/** this browser, if it's remembered and its key still holds. `on` is the switch (`ops.remember`), where the settings are already read */
export async function rememberedHere(on?: boolean): Promise<Remembered | null> {
  if (!(on ?? (await getSettings()).ops.remember.on)) return null;
  const jar = await cookies(), did = jar.get(DEVICE_COOKIE)?.value ?? "", key = jar.get(KEY_COOKIE)?.value ?? "";
  if (!/^[a-f0-9]{24}$/.test(did) || !/^[a-f0-9]{64}$/.test(key)) return null;
  const row = await queryOne<Row>("SELECT pin_tries, fp_id <> '' AS finger FROM devices WHERE did=$1 AND key_hash=$2 AND key_at > NOW() - INTERVAL '400 days'", [did, keyHash(key)]);
  return row ? { did, key, tries: Number(row.pin_tries), finger: !!row.finger } : null;
}
/** gives this browser a new key (the tick on the sign-in page), once the password was right */
export async function rememberBrowser(did: string, on: boolean) {
  if (!did || !on) return;
  const key = randomBytes(32).toString("hex");
  await query("UPDATE devices SET key_hash=$2, key_at=NOW(), pin_tries=0 WHERE did=$1", [did, keyHash(key)]);
  await putKey(key);
}
/** used again: its 400 days, the longest a browser keeps a cookie, start over. `here` is what `rememberedHere` just said */
export async function keepBrowser(here: Remembered | null) {
  if (!here) return;
  await query("UPDATE devices SET key_at=NOW(), pin_tries=0 WHERE did=$1", [here.did]);
  await putKey(here.key);
}
/** signed in with the tick off: this browser stops being remembered */
export async function forgetBrowser(did: string) {
  if (did) await query(`UPDATE devices SET ${FORGET_KEY} WHERE did=$1`, [did]);
  (await cookies()).delete({ name: KEY_COOKIE, path: KEY_PATH });
}
/** every browser needs the password again */
export const forgetAllBrowsers = () => query(`UPDATE devices SET ${FORGET_KEY}`);

/** One PIN for every remembered browser, PIN_LENGTH digits. Mixed with the server's own secret before it's hashed, or so few digits could be guessed from the hash. */
export const PIN_TRIES = 5;
const pinMix = (pin: string) => createHmac("sha256", secret()).update(`pin:${pin}`).digest("hex");
/** the PIN as it's kept: its hash ("" without one), and whether it has the digits its boxes take */
export async function pinKept() { const [hash, len] = await Promise.all([getSecret("pin_hash"), getSecret("pin_len")]); return { hash, fits: len === String(PIN_LENGTH) }; }
export const hasPin = async () => !!(await getSecret("pin_hash"));
export async function savePin(pin: string) { await setSecret("pin_hash", hashPassword(pinMix(pin))); await setSecret("pin_len", String(PIN_LENGTH)); }
/** Until 2026-12-29 a PIN could have 4 to 6 digits, and its hash doesn't say how many. This is true once one was chosen, or used, in the four boxes; until then
 *  the sign-in page and Settings say what to do with a longer one, and signing in with the password asks for a new one. */
export const pinFits = async () => (await getSecret("pin_len")) === String(PIN_LENGTH);
/** what's wrong with a PIN someone chose, or "" */
export function pinTrouble(pin: string) {
  if (!/^\d+$/.test(pin) || pin.length !== PIN_LENGTH) return `A PIN is ${PIN_LENGTH} digits.`;
  const steps = new Set(Array.from(pin).slice(1).map((c, i) => Number(c) - Number(pin[i])));
  return steps.size === 1 && [0, 1, -1].includes([...steps][0]) ? "That one is too easy to guess. Pick digits that don't repeat or count up." : "";
}
/** Tries a PIN against the one kept (`pinKept`). The try is counted before it's checked, so many at once can't get past the limit; after PIN_TRIES this browser needs the password. Answers the tries left, or "ok". */
export async function tryPin(did: string, pin: string, kept: { hash: string; fits: boolean }): Promise<"ok" | number> {
  if (!kept.hash) return 0;
  const row = await queryOne<Row>("UPDATE devices SET pin_tries=pin_tries+1 WHERE did=$1 AND pin_tries < $2 RETURNING pin_tries", [did, PIN_TRIES]);
  if (!row) return 0;
  if (!verifyHash(pinMix(pin), kept.hash)) return PIN_TRIES - Number(row.pin_tries);
  await Promise.all([query("UPDATE devices SET pin_tries=0 WHERE did=$1", [did]), pin.length === PIN_LENGTH && !kept.fits ? setSecret("pin_len", String(PIN_LENGTH)) : null]);
  return "ok";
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
  const [row, win] = await Promise.all([queryOne<Row>("SELECT revoked, last_seen, bye_at FROM sessions WHERE sid=$1", [sid]), lockWindowMs()]);
  if (!row || row.revoked) return null;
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
    const [{ sessionVersion }, s] = await Promise.all([getAuthRow(), payload.sid ? sessionLive(String(payload.sid)) : null]);
    if (payload.v !== sessionVersion) return false;
    // a device signed out on its own (Settings → Your devices); sign-ins from before devices were listed have no session id
    if (payload.sid) {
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

/** proof that the steps before were right, for the next one (5 minutes): "2fa" may type the code, "pin" (password and code both done) may choose the PIN */
export async function makeTicket(t: "2fa" | "pin") {
  return new SignJWT({ t }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(secret());
}
export async function checkTicket(ticket: string, t: "2fa" | "pin") {
  try { return (await jwtVerify(ticket, secret())).payload.t === t; } catch { return false; }
}

/** Call at the top of every admin page and every action that changes data. */
export async function requireAdmin() {
  if (!(await isAdmin())) { await wakeDb(); redirect("/admin/login?gone=1"); } // the sign-in page asks for the dashboard once to wake it up (LoginBox.tsx), and its database with it
  // a dashboard page or a save is the owner being here: it takes back a closing tab's goodbye, so moving between pages never signs them out
  await touchSession().catch(() => {});
}
