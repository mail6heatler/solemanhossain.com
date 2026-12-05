import { parseMedia, type Media } from "./settings";

/**
 * A box deleted from a card (or from its full view) in the live editor, kept so the "Deleted" box under the card can bring it back with ＋
 * (2026-12-05, the owner asked). Stored per entry in `items.trash`.
 * `k`: the box (a `data-part` name), `s`: deleted from the card or the full view, `was`: the smallest piece of the entry that puts it back as it
 * was (a `null` means "wasn't there", so it's removed again), `m`: pictures taken out, each with its place in the list.
 */
export type Trashed = { id: string; k: string; s: "card" | "fv"; at: number; was: Record<string, unknown>; m?: { m: Media; i: number }[] };

/** At most this many are kept per entry; the oldest go first. */
export const TRASH_MAX = 40;
/** Text kept in one entry's list, at most, so it can't grow without end (a long story is ~100 KB at most). */
const TRASH_BYTES = 600_000;

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

export function cleanTrash(raw: unknown): Trashed[] {
  let v = raw;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { return []; } }
  if (!Array.isArray(v)) return [];
  const out: Trashed[] = [];
  for (const x of v.slice(-TRASH_MAX)) {
    if (!plain(x) || !plain(x.was)) continue;
    const k = String(x.k ?? "").slice(0, 40), s = x.s === "fv" ? "fv" : "card";
    if (!k) continue;
    const m = Array.isArray(x.m)
      ? x.m.flatMap((e) => { if (!plain(e)) return []; const [one] = parseMedia([e.m]); return one ? [{ m: one, i: Math.max(0, Math.round(Number(e.i) || 0)) }] : []; })
      : [];
    out.push({ id: String(x.id ?? "").slice(0, 40) || `${k}-${out.length}`, k, s, at: Number(x.at) || 0, was: x.was, ...(m.length ? { m } : {}) });
  }
  while (out.length && JSON.stringify(out).length > TRASH_BYTES) out.shift();
  return out;
}
