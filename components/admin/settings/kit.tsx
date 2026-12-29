"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { OpsSettings } from "@/lib/ops";
import { saveOpsGroup } from "@/app/opsActions";

// The Settings page's building blocks (2026-11-27, the owner's "one box per feature"): every feature is one card with its switch in
// the corner, its options and its lists. Since 2026-12-05 (the owner: nothing saves by itself) switches, sliders, choices and words only
// change the page: a card says "Not saved yet", and the Save bar at the bottom saves them all. Buttons that do something (Back up now,
// Restore, Send a test…) still do it when pressed.

export type R = { ok: true; note?: string } | { ok: false; error: string };
type St = "saved" | "error";
/** something on the page that isn't in settings.ops (the site's name, the time zone) and waits for the same Save bar */
type Staged = { run: () => Promise<R>; reset: () => void };
type Ctx = {
  ops: OpsSettings; /** as saved */ base: OpsSettings; set: <K extends keyof OpsSettings>(k: K, v: Partial<OpsSettings[K]> | OpsSettings[K], soon?: boolean) => void;
  st: Partial<Record<keyof OpsSettings, St>>; err: Partial<Record<keyof OpsSettings, string>>; changed: (k: keyof OpsSettings) => boolean;
  stage: (key: string, x: Staged | null) => void;
};
const OpsCtx = createContext<Ctx | null>(null);
export const useOps = () => useContext(OpsCtx)!;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function OpsProvider({ first, children }: { first: OpsSettings; children: React.ReactNode }) {
  const router = useRouter();
  const [base, setBase] = useState(first);
  const [ops, setOps] = useState(first);
  const [staged, setStaged] = useState<Record<string, Staged>>({});
  const [st, setSt] = useState<Ctx["st"]>({}), [err, setErr] = useState<Ctx["err"]>({});
  const [busy, setBusy] = useState(false), [note, setNote] = useState(""), [done, setDone] = useState(0);
  const keys = (Object.keys(ops) as (keyof OpsSettings)[]).filter((k) => !same(ops[k], base[k]));
  // the visitor log is one group of settings with a box per feature, so its changes count one by one
  const count = keys.reduce((n, k) => n + (k === "vlog" ? (Object.keys(ops.vlog) as (keyof OpsSettings["vlog"])[]).filter((x) => ops.vlog[x] !== base.vlog[x]).length : 1), 0) + Object.keys(staged).length;
  // after a save the server's settings come back: start from them, unless something new waits
  const sig = JSON.stringify(first), waiting = useRef(false);
  waiting.current = count > 0;
  useEffect(() => { if (!waiting.current) { setBase(first); setOps(first); } }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!count) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [count]);
  const set: Ctx["set"] = (k, v) => setOps((cur) => {
    const was = cur[k];
    // a group of options takes the changed ones; a list (short links) or a single switch is replaced whole
    return { ...cur, [k]: typeof was === "object" && was !== null && !Array.isArray(was) ? { ...(was as object), ...(v as object) } : v } as OpsSettings;
  });
  const stage = useCallback((key: string, x: Staged | null) => setStaged((s) => { if (!x && !(key in s)) return s; const n = { ...s }; if (x) n[key] = x; else delete n[key]; return n; }), []);
  const save = async () => {
    setBusy(true); setNote("");
    let next = base, bad = "";
    for (const k of keys) {
      const r = await saveOpsGroup(k, ops[k]).catch(() => ({ ok: false, error: "That didn't save. Check your connection." }) as R);
      if (r.ok) { next = { ...next, [k]: ops[k] }; setSt((s) => ({ ...s, [k]: "saved" })); setErr((e) => ({ ...e, [k]: "" })); }
      else {
        bad = r.error;
        // private mode can't go on without its password: the switch goes back, and its card says why
        if (k === "private") setOps((o) => ({ ...o, private: { ...o.private, on: base.private.on } }));
        setSt((s) => ({ ...s, [k]: "error" })); setErr((e) => ({ ...e, [k]: r.error }));
      }
    }
    for (const [key, x] of Object.entries(staged)) {
      const r = await x.run().catch(() => ({ ok: false, error: "That didn't save. Check your connection." }) as R);
      if (r.ok) stage(key, null); else bad = r.error;
    }
    setBase(next);
    setBusy(false);
    if (bad) setNote(bad); else setDone((n) => n + 1);
    router.refresh();
  };
  const undo = () => { setOps(base); for (const x of Object.values(staged)) x.reset(); setStaged({}); setErr({}); setSt({}); setNote(""); };
  return (
    <OpsCtx.Provider value={{ ops, base, set, st, err, changed: (k) => !same(ops[k], base[k]), stage }}>
      {children}
      {done > 0 && !count && <div key={done} className="adm-toast" role="status">✅ Saved — it&apos;s live on your site</div>}
      {count > 0 && (
        <div className="save-bar">
          <div className="grow">
            <div className="c-title">{count === 1 ? "1 box" : `${count} boxes`} not saved yet</div>
            <div className="c-desc">{note ? <span style={{ color: "var(--danger)" }}>{note}</span> : "Nothing changes on your site until you press Save."}</div>
          </div>
          <div className="save-btns">
            <button type="button" className="b-out" disabled={busy} onClick={undo}><i className="ti ti-arrow-back-up" />Undo all</button>
            <button type="button" className="b-mint" disabled={busy} onClick={save}><i className="ti ti-device-floppy" />{busy ? "Saving…" : "Save"}</button>
          </div>
        </div>
      )}
    </OpsCtx.Provider>
  );
}

/** Something outside settings.ops that waits for the Settings page's Save bar: `run` saves it, `reset` puts it back as it was saved. */
export function useStaged(key: string, changed: boolean, run: () => Promise<R>, reset: () => void) {
  const o = useContext(OpsCtx);
  const fns = useRef({ run, reset });
  fns.current = { run, reset };
  const stage = o?.stage;
  useEffect(() => { stage?.(key, changed ? { run: () => fns.current.run(), reset: () => fns.current.reset() } : null); }, [key, changed, stage]);
  useEffect(() => () => stage?.(key, null), [key, stage]);
}

/** a feature's card: its name, its switch in the corner, whether it saved, then everything about it */
export function Card({ title, icon, k, flag, onLabel = "On", offLabel = "Off", state, children, danger, choice, waits: own, id }: {
  title: string; icon: string; k?: keyof OpsSettings; flag?: { value: boolean; set: (v: boolean) => void }; onLabel?: string; offLabel?: string;
  state?: React.ReactNode; children?: React.ReactNode; danger?: boolean;
  /** the switch picks between two things that both work, so the card is never dimmed */ choice?: boolean;
  /** a card that is only part of a group of settings says itself whether it has something unsaved */ waits?: boolean;
  /** for a link straight to it (the safety score's Go to it) */ id?: string;
}) {
  const o = useContext(OpsCtx);
  const s = k ? o?.st[k] : undefined, e = k ? o?.err[k] : undefined, waits = own ?? (k ? o?.changed(k) : false);
  const [shown, setShown] = useState<St | undefined>(undefined);
  useEffect(() => { setShown(s); if (s === "saved") { const t = setTimeout(() => setShown(undefined), 1800); return () => clearTimeout(t); } }, [s, o?.ops]);
  return (
    <section id={id ?? (k ? `box-${k}` : undefined)} className={`c f ops-box${danger ? " ops-danger" : ""}${flag && !flag.value && !choice ? " off" : ""}${waits ? " pend-ch" : ""}`}>
      <div className="ops-h">
        <i className={`ti ti-${icon}`} aria-hidden /><b>{title}</b>
        {waits ? <span className="ops-sv">Not saved yet</span> : shown === "saved" && <span className="ops-sv ok">Saved ✓</span>}
        {state}
        {flag && <label className="switch ops-flip" title={flag.value ? "Switch off" : "Switch on"}><input type="checkbox" checked={flag.value} onChange={(ev) => flag.set(ev.target.checked)} aria-label={`${title}: ${flag.value ? onLabel : offLabel}`} /><span>{flag.value ? onLabel : offLabel}</span></label>}
      </div>
      {e && <div className="err" role="alert">{e}</div>}
      {children}
    </section>
  );
}

export const Sw = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) => (
  <label className="switch"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>
);
export const Chips = <T extends string>({ list, value, onPick }: { list: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) => (
  <div className="hst-chips">{list.map(([k, label]) => <button key={k} type="button" className={`hst-chip${value === k ? " on" : ""}`} aria-pressed={value === k} onClick={() => onPick(k)}>{label}</button>)}</div>
);
export const Range = ({ id, label, value, lim, unit, onChange }: { id: string; label: string; value: number; lim: readonly [number, number]; unit: string; onChange: (v: number) => void }) => (
  <div className="fl cs-slider"><label htmlFor={id}>{label} <b>{value}{unit}</b></label><input id={id} type="range" min={lim[0]} max={lim[1]} step={1} value={value} onChange={(e) => onChange(+e.target.value)} /></div>
);
export const Txt = ({ id, label, value, max, onChange, area, placeholder }: { id: string; label: string; value: string; max: number; onChange: (v: string) => void; area?: boolean; placeholder?: string }) => (
  <div className="fl"><label htmlFor={id}>{label}</label>{area ? <textarea id={id} className="inp" rows={3} maxLength={max} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /> : <input id={id} className="inp" maxLength={max} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}</div>
);
export const When = ({ at }: { at: string }) => <time dateTime={at} suppressHydrationWarning>{new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time>;
export const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** a button's action, its busy state and its result line, refreshing the page's lists after it works */
export function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState(""), [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const run = async (key: string, fn: () => Promise<R>) => {
    setBusy(key); setMsg(null);
    const r = await fn().catch(() => ({ ok: false, error: "That didn't work. Check your connection and try again." }) as R);
    setBusy("");
    setMsg(r.ok ? (r.note ? { t: r.note } : null) : { t: r.error, bad: true });
    if (r.ok) router.refresh();
    return r.ok;
  };
  const Msg = () => (msg ? <div className={msg.bad ? "err" : "ops-ok"} role="status">{msg.bad ? "" : "✓ "}{msg.t}</div> : null);
  return { busy, run, Msg, setMsg };
}

/** asks once more, in place, before something hard to undo */
export function Sure({ label, yes, icon, onYes, disabled, danger = true }: { label: string; yes: string; icon: string; onYes: () => void; disabled?: boolean; danger?: boolean }) {
  const [ask, setAsk] = useState(false);
  if (!ask) return <button type="button" className="b-out b-sm" disabled={disabled} onClick={() => setAsk(true)} aria-label={label || yes}><i className={`ti ti-${icon}`} />{label}</button>;
  return (
    <span className="ops-sure">
      <button type="button" className={danger ? "b-yes b-sm" : "b-mint b-sm"} onClick={() => { setAsk(false); onYes(); }}>{yes}</button>
      <button type="button" className="b-out b-sm" autoFocus onClick={() => setAsk(false)}>Cancel</button>
    </span>
  );
}
