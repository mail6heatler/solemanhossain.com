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
  // someone the owner deleted starts over, so they aren't handed their old pass
  const [names, had] = await Promise.all([freeNames(12), id ? queryOne("SELECT name, funny, av FROM agreements a WHERE vid=$1 AND NOT EXISTS (SELECT 1 FROM terms_again t WHERE t.vid=a.vid) ORDER BY id DESC LIMIT 1", [id]) : null]);
  return {
    t: s.terms, lines: termsLines(s.terms, s.ops.vlog), names, m: s.mascot, nick: s.nickname || s.fullName,
    mine: had?.funny ? { name: String(had.name), funny: String(had.funny), av: String(had.av) } : null,
  };
}

/**
 * Whether a browser that agreed before may just come in (`/api/terms?ok=<its id>`, once per visit): no when the owner has since deleted it or its
 * agreement. `sent` is the id it kept itself, for a browser that refuses cookies.
 */
export async function stillGood(sent: string): Promise<boolean> {
  const s = await getSettings(), id = (await mine()) || (ID.test(sent) ? sent : "");
  if (!s.terms.on || (await isAdmin().catch(() => false))) return true;
  if (!id) return false;
  return !(await mustAgree(id)) || !!(await queryOne("SELECT 1 AS x FROM visitors WHERE id=$1 AND me", [id]));
}

type Say = { ok: false; say: string };
/** Agree: takes the name, keeps the record, and only from here on is the visit recorded. */
export async function agree(req: Request, b: { funny?: unknown; typed?: unknown; av?: unknown; skipped?: unknown; secs?: unknown } & Hints): Promise<{ ok: true; name: string; ver: number; own?: boolean; id?: string } | Say> {
  const s = await getSettings(), t = s.terms, h = req.headers;
  const typed = cleanName(String(b.typed ?? "")).slice(0, PASS_NAME).trim();
  if (typed && isBoss(typed, t.boss)) return { ok: false, say: t.bossSay };
  let funny = String(b.funny ?? "").slice(0, 60);
  // the owner looking at their own site, and robots: they come in, and nothing is kept
  if (!t.on || !fromHere(req) || isBot(h) || flooding(ipOf(h)) || (await isAdmin().catch(() => false))) return { ok: true, name: typed || funny, ver: t.ver, own: true };
  // deleted by the owner since: a new visitor from here on, with a new name
  const old = (await mine()) || (ID.test(String(b.id)) ? String(b.id) : ""), gone = !!old && !!(await queryOne("SELECT 1 AS x FROM terms_again WHERE vid=$1 AND gone", [old]));
  const who = await browserOf(req, b, s.ops.vlog, "", gone), had = await queryOne("SELECT funny FROM agreements WHERE vid=$1 ORDER BY id DESC LIMIT 1", [who.id]);
  if (who.was?.me) return { ok: true, name: typed || funny, ver: t.ver, own: true, id: who.id };

  // the funny name: the one they had before, else theirs from now on, else (someone else just took it) another
  const taken = typed && typed.toLowerCase() !== funny.toLowerCase() && typed.toLowerCase() !== String(had?.funny ?? "").toLowerCase() ? await queryOne("SELECT 1 AS x FROM pass_names WHERE name=$1", [typed.toLowerCase()]) : null;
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
    // a browser joined into another visitor: the one the list shows wears the same face
    if (who.was?.main) await query("UPDATE visitors SET av=$2, funny=CASE WHEN funny='' THEN $3 ELSE funny END WHERE id=$1", [String(who.was.main), av, funny]);
  }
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
  const bin = await toBin("visitor", `Agreement of ${rows[0].name}`, { agreements: rows });
  await query("DELETE FROM agreements WHERE id=$1", [id]);
  await agreementGone(String(rows[0].vid));
  return bin;
}
