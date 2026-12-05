"use client";
import { createContext, useContext, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Order and show/hide on a dashboard list (the Overview's sections, a section's entries) wait for Save (the owner, 2026-12-05: nothing saves by itself).
 * The rows are still drawn by the server; each `Slot` takes its place in the list with CSS `order` and its hidden look from here, so the list moves at
 * once and the site only when Save is pressed. A row whose place or visibility isn't saved yet is outlined.
 */
export type PRow = { id: number; on: boolean; pin?: boolean; group?: string };
type Ctx = {
  rows: PRow[]; busy: boolean;
  at: (id: number) => number; on: (id: number) => boolean; changed: (id: number) => boolean;
  can: (id: number, dir: -1 | 1) => boolean; move: (id: number, dir: -1 | 1) => void; moveTo: (from: number, to: number) => void; flip: (id: number) => void;
};
const C = createContext<Ctx | null>(null);
export const usePending = () => useContext(C);

export function PendingOrder({ first, save, what, children }: { first: PRow[]; save: (ids: number[], hidden: number[]) => Promise<void>; what: string; children: React.ReactNode }) {
  const router = useRouter();
  const sig = JSON.stringify(first);
  const [base, setBase] = useState(first);
  const [rows, setRows] = useState(first);
  const [busy, start] = useTransition();
  const [done, setDone] = useState(0);
  // the server's list, after a save or a change made elsewhere, starts it afresh
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setBase(first); setRows(first); }, [sig]);
  const dirty = JSON.stringify(rows) !== JSON.stringify(base);
  // leaving with changes not saved asks first, as the browser does
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const idx = (id: number) => rows.findIndex((r) => r.id === id);
  // an entry swaps with its neighbour in the same subsection, among the pinned or the rest, as the arrows always did
  const peer = (i: number, dir: -1 | 1) => {
    const r = rows[i];
    if (!r) return -1;
    for (let j = i + dir; j >= 0 && j < rows.length; j += dir) if ((rows[j].group ?? "") === (r.group ?? "") && !!rows[j].pin === !!r.pin) return j;
    return -1;
  };
  const ctx: Ctx = {
    rows, busy,
    at: idx,
    on: (id) => rows[idx(id)]?.on ?? true,
    changed: (id) => { const i = idx(id), b = base.findIndex((r) => r.id === id); return i !== b || rows[i]?.on !== base[b]?.on; },
    can: (id, dir) => peer(idx(id), dir) >= 0,
    move: (id, dir) => {
      const i = idx(id), j = peer(i, dir);
      if (j < 0) return;
      const next = [...rows];
      [next[i], next[j]] = [next[j], next[i]];
      setRows(next);
    },
    // dragging in the order list: pinned ones stay among the pinned, the rest among the rest
    moveTo: (from, to) => {
      const pins = rows.filter((r) => r.pin).length, lo = rows[from].pin ? 0 : pins, hi = rows[from].pin ? pins - 1 : rows.length - 1;
      const t = Math.max(lo, Math.min(hi, to));
      if (t === from) return;
      const next = [...rows];
      const [r] = next.splice(from, 1);
      next.splice(t, 0, r);
      setRows(next);
    },
    flip: (id) => setRows((list) => list.map((r) => (r.id === id ? { ...r, on: !r.on } : r))),
  };
  const go = () => start(async () => {
    await save(rows.map((r) => r.id), rows.filter((r) => !r.on).map((r) => r.id));
    setBase(rows);
    setDone((n) => n + 1);
    router.refresh();
  });
  return (
    <C.Provider value={ctx}>
      {children}
      {done > 0 && !dirty && <div key={done} className="adm-toast" role="status">✅ Saved — it&apos;s live on your site</div>}
      {dirty && (
        <div className="save-bar pend-bar">
          <div className="grow">
            <div className="c-title">{what}: not saved yet</div>
            <div className="c-desc">Outlined ones have moved or been shown or hidden. Nothing changes on your site until you press Save.</div>
          </div>
          <div className="save-btns">
            <button type="button" className="b-out" disabled={busy} onClick={() => setRows(base)}><i className="ti ti-arrow-back-up" />Undo all</button>
            <button type="button" className="b-mint" disabled={busy} onClick={go}><i className="ti ti-device-floppy" />{busy ? "Saving…" : "Save"}</button>
          </div>
        </div>
      )}
    </C.Provider>
  );
}

/** A row of the list: its place (CSS `order`), dimmed while hidden, outlined while its change waits for Save. */
export function Slot({ id, className = "", style, children }: { id: number; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const p = usePending();
  const on = p ? p.on(id) : true;
  return <div className={`${className}${on ? "" : " off"}${p?.changed(id) ? " pend-ch" : ""}`} style={{ ...style, order: p ? p.at(id) : undefined }}>{children}</div>;
}

/** The arrows: up or down among its neighbours, until Save */
export function MoveBtn({ id, dir }: { id: number; dir: -1 | 1 }) {
  const p = usePending();
  return (
    <button type="button" className="adm-iconbtn" disabled={!p || p.busy || !p.can(id, dir)} aria-label={dir < 0 ? "Move up" : "Move down"} onClick={() => p?.move(id, dir)}>
      <i className={`ti ti-arrow-${dir < 0 ? "up" : "down"}`} />
    </button>
  );
}

/** The eye: show or hide on the site, until Save */
export function EyeBtn({ id, what = "" }: { id: number; what?: string }) {
  const p = usePending();
  const on = p ? p.on(id) : true;
  return (
    <button type="button" className="adm-iconbtn" disabled={!p || p.busy} aria-label={on ? "Hide" : "Show"} title={on ? `Hide${what}` : `Show${what}`} onClick={() => p?.flip(id)}>
      <i className={`ti ${on ? "ti-eye" : "ti-eye-off"}`} />
    </button>
  );
}

/** " · hidden" after a row's details while it's hidden (or about to be) */
export function HiddenNote({ id }: { id: number }) {
  const p = usePending();
  return p && !p.on(id) ? <> · hidden</> : null;
}
