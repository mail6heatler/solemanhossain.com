"use client";
import { useRef, useState } from "react";
import { usePending } from "./PendingOrder";

export type OrderRow = { id: number; title: string; kind: string; pinned: boolean };

/**
 * Every entry of a section in one list, in the exact order visitors see. Drag with a mouse, or use the arrows (phones and keyboards).
 * Pinned entries always stay at the top, because pinning means that. A move waits for the page's Save bar (`PendingOrder`, which this sits in),
 * with the entries' own arrows and eyes: nothing saves by itself (the owner, 2026-12-05).
 */
export default function OrderList({ initial }: { initial: OrderRow[] }) {
  const p = usePending();
  const info = new Map(initial.map((r) => [r.id, r]));
  const drag = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  if (!p) return null;
  const rows = p.rows.filter((r) => info.has(r.id));
  const pinnedCount = rows.filter((r) => r.pin).length;

  if (rows.length < 2) return <p className="c-desc" style={{ whiteSpace: "normal" }}>Add at least two entries to set their order.</p>;
  return (
    <div>
      <ol className="order-list">
        {rows.map((r, i) => {
          const it = info.get(r.id)!;
          return (
            <li key={r.id} draggable className={`${over === i ? "over" : ""}${r.on ? "" : " off"}${p.changed(r.id) ? " pend-ch" : ""}`}
              onDragStart={(e) => { drag.current = i; e.dataTransfer.effectAllowed = "move"; }}
              onDragOver={(e) => { e.preventDefault(); setOver(i); }}
              onDragLeave={() => setOver((o) => (o === i ? null : o))}
              onDrop={(e) => { e.preventDefault(); setOver(null); if (drag.current !== null) p.moveTo(drag.current, i); drag.current = null; }}
              onDragEnd={() => { drag.current = null; setOver(null); }}>
              <i className="ti ti-grip-vertical order-grip" aria-hidden />
              <span className="order-n">{i + 1}</span>
              <span className="order-t">{it.pinned ? "★ " : ""}{it.title}</span>
              <span className="order-k">{it.kind}{r.on ? "" : " · hidden"}</span>
              <button type="button" className="adm-iconbtn" disabled={p.busy || i === (r.pin ? 0 : pinnedCount)} aria-label={`Move ${it.title} up`} onClick={() => p.moveTo(i, i - 1)}><i className="ti ti-arrow-up" /></button>
              <button type="button" className="adm-iconbtn" disabled={p.busy || i === (r.pin ? pinnedCount - 1 : rows.length - 1)} aria-label={`Move ${it.title} down`} onClick={() => p.moveTo(i, i + 1)}><i className="ti ti-arrow-down" /></button>
            </li>
          );
        })}
      </ol>
      <p className="hint order-hint">{pinnedCount ? "★ Pinned entries always stay first. Unpin one to move it among the rest. " : ""}Drag an entry, or use the arrows, then press Save.</p>
    </div>
  );
}
