"use client";
import { useEffect, useRef, useState } from "react";
import { avSvg } from "@/lib/avatars";
import type { VlogSettings, VRow, VSure } from "@/lib/visits";
import { clockIn, dayIn, placeOf, whoIs } from "@/lib/visits";

// what every page of the visitor log's full view shares (VisitorLog.tsx)
/** `tick`: something else that can go with it, off until it's ticked, and handed to `run` */
export type AskFor = { h: string; p: string; yes: string; tick?: string; run: (ticked: boolean) => void | Promise<void> };
export type Cx = {
  cfg: VlogSettings; tz: string; host: string; /** days a deleted visitor waits in the recycle bin, 0 when the bin is off */ bin: number;
  go: (view: string, replace?: boolean) => void; say: (text: string, bin?: number | null) => void; ask: (a: AskFor) => void;
  /** goes up when something was deleted, put back or changed, so the pages read again */ rev: number; bump: () => void;
};
export const I = ({ n }: { n: string }) => <i className={`ti ti-${n}`} aria-hidden="true" />;
export const Name = ({ v, cfg }: { v: { id: string; name: string; star?: boolean }; cfg: VlogSettings }) => <>{whoIs({ id: v.id, name: cfg.names ? v.name : "" })}</>;
/** the avatar they picked in the Terms box, or their code's first letter from before it; one of the owner's own browsers wears a ring */
export const Avatar = ({ v }: { v: { id: string; av: string; me?: boolean } }) => (v.av
  ? <span className={`vlg-av${v.me ? " mine" : ""}`} dangerouslySetInnerHTML={{ __html: avSvg(v.av) }} />
  : <span className={`vlg-av none${v.me ? " mine" : ""}`} aria-hidden="true"><I n="user" /></span>);
/**
 * One of the owner's own browsers. Their rows sit in every list beside the visitors' (2026-12-28, they asked), so each one says whose it is: this
 * tag, a soft tint on the row (`vlg-mine`) and the ring on the avatar. They are still left out of every chart.
 */
export const You = ({ v }: { v: { me?: boolean } }) => (v.me ? <span className="vlg-you" title="One of your own browsers. It stays out of the charts.">You</span> : null);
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
  const at = placeOf(v), no = v.ag?.loc === "no" || v.ag?.loc === "off";
  return <><b title={at ? SURE[v.sure][1] : undefined}>{at && v.sure === "shared" && <I n="map-pin" />}{at || "Place unknown"}</b><small>{[at && SURE[v.sure][0], v.ip || "no IP kept"].filter(Boolean).join(" · ")}</small>{no && v.sure !== "shared" && <small className="vlg-no"><I n="map-pin-off" />{v.ag?.loc === "off" ? "Location not found" : "Didn't share location"}</small>}</>;
};
/** where a deleted thing goes, for the question asked first */
export const binNote = (days: number) => (days ? ` You can undo it right after, and it waits in the Recycle bin for ${days} days.` : " The Recycle bin is off, so it can't be brought back.");

/** asks before anything that can't simply be pressed again: Cancel has the focus, Esc and a press outside cancel */
export function Ask({ a, done }: { a: AskFor; done: () => void }) {
  const box = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null), [tick, setTick] = useState(false);
  useEffect(() => { box.current?.showModal(); cancel.current?.focus(); }, []);
  return (
    <dialog ref={box} className="info-dlg confirm-dlg" aria-label={a.h} onClose={done} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="confirm-in">
        <span className="confirm-ico" aria-hidden="true"><i className="ti ti-alert-triangle" /></span>
        <b>{a.h}</b><p>{a.p}</p>
        {a.tick && <label className="vlg-tick"><input type="checkbox" checked={tick} onChange={(e) => setTick(e.target.checked)} />{a.tick}</label>}
        <div className="confirm-btns">
          <button ref={cancel} type="button" className="b-out" onClick={() => box.current?.close()}>Cancel</button>
          <button type="button" className="b-yes" onClick={() => { box.current?.close(); void a.run(tick); }}><i className="ti ti-check" />{a.yes}</button>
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
