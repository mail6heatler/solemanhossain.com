// The Terms box's server side (2026-12-27; lib/terms.ts has the shared parts): names nobody else has, agreeing, the count of those who reject,
// and the records of agreement. A record is written once, as it was at that moment, with a fingerprint over all of it; the only thing added
// later, once, is how the question about the location ended. Reading and deleting them is for the dashboard (app/termsActions.ts, requireAdmin
// first), except that a visitor's own browser can fetch its own copy. Nothing about anyone is kept before they agree: rejecting only adds one to a number.
import { createHash } from "crypto";
import { cookies } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { cleanAv } from "@/lib/avatars";
import { query, queryOne, type Row } from "@/lib/db";
import { cleanName } from "@/lib/names";
import { getSecret, ipOf, toBin } from "@/lib/opsServer";
import { agreementGone, browserOf, flooding, fromHere, isBot, mustAgree, VISITOR_COOKIE, YEAR, type Hints } from "@/lib/visitsServer";
import { shortId } from "@/lib/visits";
import { funnyName, isBoss, isFunny, lineSay, PASS_NAME, termsLines, type Agreement, type AgreementData, type AgreementLoc, type AgreementRow, type TermsData } from "@/lib/terms";

/** which rules this browser agreed to; the page's first script reads it (skinScript). Set here, because Safari forgets what a script keeps after a week. */
const OK_COOKIE = "lc_ok";
const ID = /^[a-f0-9]{16,32}$/;
const print = (data: string, loc: string) => createHash("sha256").update(`${data}\n${loc}`).digest("hex");
const marks = (n: number) => Array.from({ length: n }, (_, i) => `$${i + 1}`).join(",");
const mine = async () => { const id = (await cookies()).get(VISITOR_COOKIE)?.value ?? ""; return ID.test(id) ? id : ""; };

/** the pass of whoever is asking: the name and avatar others see. Null without one (never agreed, or deleted by the owner since). */
export type Pass = { name: string; funny: string; av: string };
const passOf = async (id: string): Promise<Pass | null> => { const p = id ? await queryOne("SELECT name, funny, av FROM passes WHERE vid=$1", [id]) : null; return p?.name ? { name: String(p.name), funny: String(p.funny), av: cleanAv(p.av) } : null; };
export const myPass = async (): Promise<Pass | null> => passOf(await mine()).catch(() => null);

/** My pass, in the footer: another name or face from now on. What they gave with a pass before follows; the agreement keeps what it was signed with. */
export async function changePass(req: Request, b: { name?: unknown; av?: unknown }): Promise<{ ok: true; name: string; av: string } | Say> {
  const s = await getSettings(), t = s.terms, id = await mine(), had = await passOf(id);
  if (!s.ops.passes.edit || !fromHere(req) || isBot(req.headers) || flooding(ipOf(req.headers))) return { ok: false, say: "That didn't work. Try again in a minute." };
  if (!had) return { ok: false, say: "Your pass isn't here any more. Reload the page to get a new one." };
  const name = cleanName(String(b.name ?? "")).slice(0, PASS_NAME).trim() || had.funny, av = cleanAv(b.av) || had.av, low = name.toLowerCase();
  if (low !== had.funny.toLowerCase() && low !== had.name.toLowerCase()) {
    if (isBoss(name, t.boss)) return { ok: false, say: t.bossSay };
    // one of the funny names is theirs for good once they take it; any other only has to be free
    const free = isFunny(name, t) ? (await query("INSERT INTO pass_names (name) VALUES ($1) ON CONFLICT DO NOTHING RETURNING name", [low])).length > 0 : !(await queryOne("SELECT 1 AS x FROM pass_names WHERE name=$1", [low]));
    if (!free) return { ok: false, say: "Somebody already has that one. Try another." };
  }
  await query("UPDATE passes SET name=$2, av=$3 WHERE vid=$1", [id, name, av]);
  const v = await queryOne("SELECT main FROM visitors WHERE id=$1", [id]), typed = low === had.funny.toLowerCase() ? "" : name;
  if (v) for (const who of [id, String(v.main || "")].filter(Boolean)) await query("UPDATE visitors SET av=$2, auto_name=$3 WHERE id=$1", [who, av, s.ops.vlog.names ? typed : ""]);
  const voter = (await cookies()).get("lc_voter")?.value ?? "";
  if (/^[a-f0-9]{24}$/.test(voter)) {
    await query("UPDATE reactions SET name=$2, av=$3 WHERE voter=$1 AND shown", [voter, name, av]);
    for (const x of ["shares", "comments"]) await query(`UPDATE ${x} SET name=$2, av=$3 WHERE voter=$1 AND av<>''`, [voter, name, av]);
  }
  return { ok: true, name, av };
}

/** funny names nobody was given yet. They're only taken for good once someone agrees. */
async function freeNames(want: number): Promise<string[]> {
  const t = (await getSettings()).terms, out = new Set<string>();
  for (let go = 0; go < 6 && out.size < want; go++) {
    const some = [...new Set(Array.from({ length: want * 2 }, () => funnyName(t, go < 2 ? 2 : go + 1)))];
    const gone = new Set((await query(`SELECT name FROM pass_names WHERE name IN (${marks(some.length)})`, some.map((n) => n.toLowerCase()))).map((r) => String(r.name)));
    for (const n of some) if (!gone.has(n.toLowerCase()) && out.size < want) out.add(n);
  }
  return [...out];
}

export async function moreNames(): Promise<string[]> { return freeNames(12); }

/** everything the box shows; `null` when it's switched off (the dashboard's screens still get it) */
export async function termsFor(): Promise<TermsData | null> {
  const s = await getSettings();
  if (!s.terms.on && !(await isAdmin().catch(() => false))) return null;
  const id = await mine();
  // someone asked again keeps their pass; someone the owner deleted has none any more, and starts over
  const [names, had] = await Promise.all([freeNames(12), passOf(id)]);
  return {
    t: s.terms, lines: termsLines(s.terms, s.ops.vlog), names, m: s.mascot, nick: s.nickname || s.fullName,
    mine: had?.funny ? had : null,
  };
}

/**
 * Whether a browser that agreed before may just come in (`/api/terms?ok=<its id>`, once per visit): no when the owner has since deleted it or its
 * agreement. `sent` is the id it kept itself, for a browser that refuses cookies.
 */
export async function stillGood(sent: string): Promise<boolean> {
  const s = await getSettings(), id = (await mine()) || (ID.test(sent) ? sent : "");
  if (!s.terms.on) return true;
  if (!id) return false;
  // the owner and browsers marked "me" are asked like anyone (2026-12-28): their agreement is kept, so this is simply whether it still stands
  return !(await mustAgree(id));
}

type Say = { ok: false; say: string };
/** Agree: takes the name, keeps the record, and only from here on is the visit recorded. */
export async function agree(req: Request, b: { funny?: unknown; typed?: unknown; av?: unknown; skipped?: unknown; secs?: unknown } & Hints): Promise<{ ok: true; name: string; ver: number; own?: boolean; id?: string } | Say> {
  const s = await getSettings(), t = s.terms, h = req.headers;
  const typed = cleanName(String(b.typed ?? "")).slice(0, PASS_NAME).trim();
  if (typed && isBoss(typed, t.boss)) return { ok: false, say: t.bossSay };
  let funny = String(b.funny ?? "").slice(0, 60);
  // robots: they come in, and nothing is kept. The owner agrees like anyone (2026-12-28, they asked), because the visit recorder asks for a kept
  // agreement before it starts; without one their own browsers would meet the box again on every page.
  if (!t.on || !fromHere(req) || isBot(h) || flooding(ipOf(h))) return { ok: true, name: typed || funny, ver: t.ver, own: true };
  // deleted by the owner since: a new visitor from here on, with a new name
  const old = (await mine()) || (ID.test(String(b.id)) ? String(b.id) : ""), gone = !!old && !!(await queryOne("SELECT 1 AS x FROM terms_again WHERE vid=$1 AND gone", [old]));
  const who = await browserOf(req, b, s.ops.vlog, "", gone), [had, pass] = await Promise.all([queryOne("SELECT funny FROM agreements WHERE vid=$1 ORDER BY id DESC LIMIT 1", [who.id]), passOf(who.id)]);

  // the funny name: the one they had before, else theirs from now on, else (someone else just took it) another
  const taken = typed && typed.toLowerCase() !== funny.toLowerCase() && typed.toLowerCase() !== String(had?.funny ?? "").toLowerCase() && typed.toLowerCase() !== pass?.name.toLowerCase() ? await queryOne("SELECT 1 AS x FROM pass_names WHERE name=$1", [typed.toLowerCase()]) : null;
  if (taken) return { ok: false, say: "Somebody already has that one. Try another." };
  if (had?.funny) funny = String(had.funny);
  else {
    let got = false;
    for (let i = 0; i < 6 && !got; i++) {
      if (i || !isFunny(funny, t)) funny = (await freeNames(1))[0] ?? funnyName(t, 6);
      got = (await query("INSERT INTO pass_names (name) VALUES ($1) ON CONFLICT DO NOTHING RETURNING name", [funny.toLowerCase()])).length > 0;
    }
  }
  const own = typed && typed !== funny ? typed : "", name = own || funny, av = cleanAv(b.av) || "Ghost:9";
  const secs = Math.min(86_400, Math.max(0, Math.round(Number(b.secs) || 0))), read = b.skipped !== true && secs >= 15;
  if (s.ops.vlog.on) {
    await who.keep();
    await query("UPDATE visitors SET funny=$2, av=$3, auto_name=$4 WHERE id=$1", [who.id, funny, av, s.ops.vlog.names ? own : ""]);
    // signed in to the dashboard on this device: marked "me" from this very moment, so it never shows in the log as a stranger first. A browser
    // the owner has said is not theirs (`notme`) keeps that, as in recordVisit.
    if (!who.was?.notme && (await isAdmin().catch(() => false))) await query("UPDATE visitors SET me=true WHERE id=$1 OR main=$1", [String(who.was?.main || who.id)]);
    // a browser joined into another visitor: the one the list shows wears the same face
    if (who.was?.main) await query("UPDATE visitors SET av=$2, funny=CASE WHEN funny='' THEN $3 ELSE funny END WHERE id=$1", [String(who.was.main), av, funny]);
  }
  await query("INSERT INTO passes (vid, name, funny, av) VALUES ($1,$2,$3,$4) ON CONFLICT (vid) DO UPDATE SET name=EXCLUDED.name, funny=EXCLUDED.funny, av=EXCLUDED.av, at=NOW()", [who.id, name, funny, av]);
  const d = who.device, data: AgreementData = {
    v: 1, code: shortId(who.id), name, funny, av, at: new Date().toISOString(), tz: s.timezone || "Asia/Dhaka", button: t.yes,
    dev: d ? [d.model || (d.type === "phone" ? "Phone" : ""), d.os, d.br].filter(Boolean).join(", ") : "", ip: who.at.ip, place: [who.at.city, who.at.country].filter(Boolean).join(", "),
    read, secs, ver: t.ver, said: termsLines(t, s.ops.vlog).map(lineSay), rules: t.rules.map((r, i) => [i + 1, r.real ? 1 : 0, r.title, r.text]), site: h.get("host") ?? "", owner: s.fullName,
  };
  const text = JSON.stringify(data);
  await query("INSERT INTO agreements (vid, at, name, funny, av, ver, full_read, secs, data, hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [who.id, data.at, name, funny, av, t.ver, read, secs, text, print(text, "")]);
  await query("DELETE FROM terms_again WHERE vid=$1", [who.id]);
  (await cookies()).set(OK_COOKIE, String(t.ver), { sameSite: "lax", path: "/", maxAge: YEAR, secure: process.env.NODE_ENV === "production" });
  return { ok: true, name, ver: t.ver, id: who.id };
}

/** how the location question ended, once, and only right after agreeing */
export async function answerLoc(id: string, r: "shared" | "no" | "off", town = "") {
  const a = await queryOne("SELECT id, data FROM agreements WHERE vid=$1 AND loc='' AND at > NOW() - INTERVAL '30 minutes' ORDER BY id DESC LIMIT 1", [id]);
  if (!a) return;
  const loc = JSON.stringify({ r, at: new Date().toISOString(), ...(town ? { town } : {}) });
  await query("UPDATE agreements SET loc=$2, hash=$3 WHERE id=$1 AND loc=''", [a.id, loc, print(String(a.data), loc)]);
}
export async function notShared(req: Request, r: unknown) { const id = await mine(); if (id && fromHere(req)) await answerLoc(id, r === "off" ? "off" : "no"); }

/** someone pressed Reject: one more, and nothing about who */
export async function reject(req: Request) {
  if (!fromHere(req) || isBot(req.headers) || flooding(ipOf(req.headers)) || !(await getSettings()).terms.on || (await isAdmin().catch(() => false))) return;
  await query("INSERT INTO secrets (key, value) VALUES ('terms_no', '1') ON CONFLICT (key) DO UPDATE SET value = (COALESCE(NULLIF(secrets.value, ''), '0')::int + 1)::text");
}
export const rejects = async () => Number(await getSecret("terms_no")) || 0;

// ---------- the records ----------
const locOf = (s: unknown): AgreementLoc => { try { const l = JSON.parse(String(s || "null")) as AgreementLoc; return l && ["shared", "no", "off"].includes(l.r) ? l : null; } catch { return null; } };
const toAgreement = (r: Row): Agreement => ({ id: Number(r.id), d: JSON.parse(String(r.data)) as AgreementData, loc: locOf(r.loc), hash: String(r.hash), intact: print(String(r.data), String(r.loc ?? "")) === String(r.hash) });
/** the visitor's own copy, for the browser that agreed */
export async function myAgreement(): Promise<Agreement | null> {
  const id = await mine(), r = id ? await queryOne("SELECT * FROM agreements WHERE vid=$1 ORDER BY id DESC LIMIT 1", [id]) : null;
  return r ? toAgreement(r) : null;
}
export async function oneAgreement(id: number): Promise<Agreement | null> {
  const r = Number.isInteger(id) ? await queryOne("SELECT * FROM agreements WHERE id=$1", [id]) : null;
  return r ? toAgreement(r) : null;
}
/** a piece at a time, oldest first, for one PDF with all of them */
export async function someAgreements(after: number): Promise<Agreement[]> {
  return (await query("SELECT * FROM agreements WHERE id > $1 ORDER BY id LIMIT 100", [Math.max(0, Math.round(after) || 0)])).map(toAgreement);
}
export async function listAgreements(limit: number): Promise<{ rows: AgreementRow[]; total: number; no: number }> {
  const [rows, n, no] = await Promise.all([
    query(`SELECT id, name, funny, av, at, full_read, secs, loc, ver FROM agreements ORDER BY id DESC LIMIT ${Math.min(2000, Math.max(5, Math.round(limit) || 10))}`),
    queryOne("SELECT COUNT(*)::int AS n FROM agreements"), rejects(),
  ]);
  return {
    total: Number(n?.n ?? 0), no,
    rows: rows.map((r) => ({ id: Number(r.id), name: String(r.name), funny: String(r.funny), av: String(r.av), at: new Date(r.at as string).toISOString(), read: !!r.full_read, secs: Number(r.secs), loc: locOf(r.loc)?.r ?? "", ver: Number(r.ver) })),
  };
}
export async function dropAgreement(id: number): Promise<number | null> {
  const rows = Number.isInteger(id) ? await query("SELECT * FROM agreements WHERE id=$1", [id]) : [];
  if (!rows.length) return null;
  // without another agreement their pass goes with it, and they're asked again
  const vid = String(rows[0].vid), more = await queryOne("SELECT 1 AS x FROM agreements WHERE vid=$1 AND id<>$2 LIMIT 1", [vid, id]);
  const passes = more ? [] : await query("SELECT * FROM passes WHERE vid=$1", [vid]);
  const bin = await toBin("visitor", `Agreement of ${rows[0].name}`, { agreements: rows, passes });
  await query("DELETE FROM agreements WHERE id=$1", [id]);
  if (passes.length) await query("DELETE FROM passes WHERE vid=$1", [vid]);
  await agreementGone(vid);
  return bin;
}
