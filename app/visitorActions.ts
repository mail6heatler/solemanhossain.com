"use server";
// The visitor log's box on the Overview and its full view (components/admin/visitors). Every one checks the login first.
import { requireAdmin } from "@/lib/auth";
import { restoreBin } from "@/lib/opsServer";
import type { VFilter } from "@/lib/visits";
import {
  alikeVisitors, deleteVisitors, dropLink, forgetPlace, joinVisitors, listLinks, listVisitors, makeLink, markMine, nameVisitor, noteVisitor, oneVisitor, readReplay, splitVisitor, starVisitors, visitCharts, visitorBox,
} from "@/lib/visitsServer";

type R = { ok: true; note?: string } | { ok: false; error: string };
const no = (error: string): R => ({ ok: false, error });

export async function vlBox() { await requireAdmin(); return visitorBox(); }
export async function vlList(opt: { q?: string; f?: VFilter; limit?: number }) { await requireAdmin(); return listVisitors(opt ?? {}); }
export async function vlOne(id: string, limit?: number) { await requireAdmin(); return oneVisitor(String(id), limit); }

export async function vlReplay(visit: string) { await requireAdmin(); return readReplay(String(visit)); }
export async function vlForget(id: string): Promise<R> { await requireAdmin(); await forgetPlace(String(id)); return { ok: true }; }
export async function vlCharts(days: number) { await requireAdmin(); return visitCharts(Number(days)); }

export async function vlLinks() { await requireAdmin(); return listLinks(); }
export async function vlMakeLink(name: string, dest: string): Promise<{ ok: true; slug: string } | { ok: false; error: string }> {
  await requireAdmin();
  const r = await makeLink(String(name ?? ""), String(dest ?? ""));
  return "slug" in r ? { ok: true, slug: r.slug } : { ok: false, error: r.error };
}
export async function vlDropLink(slug: string): Promise<{ ok: true; bin: number | null }> { await requireAdmin(); return { ok: true, bin: await dropLink(String(slug)) }; }

/** the same person on two devices: who it could be, joining them and separating them again */
export async function vlAlike(id: string, q: string) { await requireAdmin(); return alikeVisitors(String(id), String(q ?? "")); }
export async function vlMerge(id: string, other: string): Promise<R> { await requireAdmin(); return (await joinVisitors(String(id), String(other))) ? { ok: true } : no("One of them isn't in the log any more."); }
export async function vlSplit(other: string): Promise<R> { await requireAdmin(); return (await splitVisitor(String(other))) ? { ok: true } : no("They're already separate."); }

/** deletes for good, unless Undo is pressed; `papers`: their agreements too. `bin` is its place in the recycle bin (null when the bin is off) */
export async function vlDelete(what: { ids: string[] } | { visit: string } | "all", papers = false): Promise<{ ok: true; bin: number | null; gone: number } | { ok: false; error: string }> {
  await requireAdmin();
  try { const r = await deleteVisitors(what, papers === true); return { ok: true, bin: r.bin, gone: r.n }; }
  catch (e) { console.error("vlDelete", e); return { ok: false, error: "That didn't work, so nothing was deleted. Try again." }; }
}
export async function vlUndo(bin: number): Promise<R> {
  await requireAdmin();
  const bad = await restoreBin(Number(bin)).catch(() => "That couldn't be put back just now. It's in Settings, Backups, Recycle bin.");
  return bad ? no(bad) : { ok: true };
}
export async function vlMine(id: string, me: boolean): Promise<R> { await requireAdmin(); await markMine(String(id), me === true); return { ok: true }; }

/** "" gives back the name they typed themselves, if they typed one */
export async function vlName(id: string, name: string): Promise<R> { await requireAdmin(); await nameVisitor(String(id), String(name ?? "")); return { ok: true }; }
export async function vlNote(id: string, note: string): Promise<R> { await requireAdmin(); await noteVisitor(String(id), String(note ?? "")); return { ok: true }; }
export async function vlStar(ids: string[], on: boolean): Promise<R> { await requireAdmin(); await starVisitors(Array.isArray(ids) ? ids.map(String) : [], on === true); return { ok: true }; }
