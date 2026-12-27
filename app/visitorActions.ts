"use server";
// The visitor log's box on the Overview and its full view (components/admin/visitors). Every one checks the login first.
import { requireAdmin } from "@/lib/auth";
import { restoreBin } from "@/lib/opsServer";
import type { VFilter } from "@/lib/visits";
import { deleteVisitors, listVisitors, markMine, nameVisitor, noteVisitor, oneVisitor, starVisitors, visitorBox } from "@/lib/visitsServer";

type R = { ok: true; note?: string } | { ok: false; error: string };
const no = (error: string): R => ({ ok: false, error });

export async function vlBox() { await requireAdmin(); return visitorBox(); }
export async function vlList(opt: { q?: string; f?: VFilter; limit?: number }) { await requireAdmin(); return listVisitors(opt ?? {}); }
export async function vlOne(id: string, limit?: number) { await requireAdmin(); return oneVisitor(String(id), limit); }

/** deletes for good, unless Undo is pressed: `bin` is its place in the recycle bin (null when the bin is off) */
export async function vlDelete(what: { ids: string[] } | { visit: string } | "all"): Promise<{ ok: true; bin: number | null; gone: number } | { ok: false; error: string }> {
  await requireAdmin();
  try { const r = await deleteVisitors(what); return { ok: true, bin: r.bin, gone: r.n }; }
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
