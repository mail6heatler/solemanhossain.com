"use server";
// The Terms box's dashboard page (/admin/terms) and the PDF buttons in the visitor log. Every one checks the login first.
import { requireAdmin } from "@/lib/auth";
import { dropAgreement, listAgreements, oneAgreement, someAgreements } from "@/lib/termsServer";

export async function agList(limit: number) { await requireAdmin(); return listAgreements(Number(limit)); }
export async function agOne(id: number) { await requireAdmin(); return oneAgreement(Number(id)); }
export async function agSome(after: number) { await requireAdmin(); return someAgreements(Number(after)); }
/** `bin` is its place in the recycle bin, for Undo (vlUndo); null when the bin is off */
export async function agDrop(id: number): Promise<{ ok: true; bin: number | null }> { await requireAdmin(); return { ok: true, bin: await dropAgreement(Number(id)) }; }
