"use client";
import { useEffect, useRef } from "react";
import type { VlogSettings, VRow, VSure } from "@/lib/visits";
import { clockIn, dayIn, placeOf, whoIs } from "@/lib/visits";

// what every page of the visitor log's full view shares (VisitorLog.tsx)
export type AskFor = { h: string; p: string; yes: string; run: () => void | Promise<void> };
export type Cx = {
  cfg: VlogSettings; tz: string; host: string; /** days a deleted visitor waits in the recycle bin, 0 when the bin is off */ bin: number;
  go: (view: string, replace?: boolean) => void; say: (text: string, bin?: number | null) => void; ask: (a: AskFor) => void;
  /** goes up when something was deleted, put back or changed, so the pages read again */ rev: number; bump: () => void;
};
export const I = ({ n }: { n: string }) => <i className={`ti ti-${n}`} aria-hidden="true" />;
export const Name = ({ v, cfg }: { v: { id: string; name: string; star?: boolean }; cfg: VlogSettings }) => <>{whoIs({ id: v.id, name: cfg.names ? v.name : "" })}</>;
/** `mid`: inside a sentence, so “today” instead of “Today” */
export const Day = ({ at, tz, mid }: { at: string; tz: string; mid?: boolean }) => <span suppressHydrationWarning>{mid ? dayIn(at, tz).replace(/^(T|Y)(?=oday|esterday)/, (c) => c.toLowerCase()) : dayIn(at, tz)}</span>;
export const Clock = ({ at, tz }: { at: string; tz: string }) => <span suppressHydrationWarning>{clockIn(at, tz)}</span>;
export const HereNow = ({ v }: { v: VRow }) => <><b className="vlg-now"><i className="vlg-dot" />Here now</b><small>{v.here ? `in ${v.here}` : " "}</small></>;
const SURE: Record<VSure, [string, string]> = {
  shared: ["exact", "From the exact spot they shared"], likely: ["likely", "Someone on the same internet connection shared their exact spot here"],
  guess: ["a guess", "What the internet connection suggests. In Bangladesh it's often another town"],
};
/** the town, how well it's known, and the address */
export const Town = ({ v }: { v: VRow }) => {
  const at = placeOf(v);
  return <><b title={at ? SURE[v.sure][1] : undefined}>{at && v.sure === "shared" && <I n="map-pin" />}{at || "Place unknown"}</b><small>{[at && SURE[v.sure][0], v.ip || "no IP kept"].filter(Boolean).join(" · ")}</small></>;
};
/** where a deleted thing goes, for the question asked first */
export const binNote = (days: number) => (days ? ` You can undo it right after, and it waits in the Recycle bin for ${days} days.` : " The Recycle bin is off, so it can't be brought back.");

/** asks before anything that can't simply be pressed again: Cancel has the focus, Esc and a press outside cancel */
export function Ask({ a, done }: { a: AskFor; done: () => void }) {
  const box = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { box.current?.showModal(); cancel.current?.focus(); }, []);
  return (
    <dialog ref={box} className="info-dlg confirm-dlg" aria-label={a.h} onClose={done} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="confirm-in">
        <span className="confirm-ico" aria-hidden="true"><i className="ti ti-alert-triangle" /></span>
        <b>{a.h}</b><p>{a.p}</p>
        <div className="confirm-btns">
          <button ref={cancel} type="button" className="b-out" onClick={() => box.current?.close()}>Cancel</button>
          <button type="button" className="b-yes" onClick={() => { box.current?.close(); void a.run(); }}><i className="ti ti-check" />{a.yes}</button>
        </div>
      </div>
    </dialog>
  );
}

/** reads again every `ms` while the window is showing and nothing is being asked */
export function useEvery(ms: number, on: boolean, fn: () => void) {
  const f = useRef(fn); f.current = fn;
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => { if (!document.hidden && !document.querySelector("dialog[open]")) f.current(); }, ms);
    return () => clearInterval(t);
  }, [ms, on]);
}

/** a bar per row, the longest in full colour, the others lighter: the number is always written beside it */
export function Bars({ rows, say }: { rows: { name: string; n: number }[]; say: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return <div className="vlg-hb">{rows.map((r) => <div key={r.name} className="vlg-hbr"><span>{r.name}</span>{r.n > 0 ? <i className={r.n === max ? "" : "dim"} style={{ width: `${Math.max(1, (r.n / max) * 100)}%` }} /> : <span />}<b>{say(r.n)}</b></div>)}</div>;
}
