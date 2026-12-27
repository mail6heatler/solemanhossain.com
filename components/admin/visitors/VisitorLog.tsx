"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { vlUndo } from "@/app/visitorActions";
import type { VlogSettings } from "@/lib/visits";
import VisitorList from "./VisitorList";
import VisitorOne from "./VisitorOne";
import { Ask, I, type AskFor, type Cx } from "./parts";

/** The visitor log's full view: the list, one visitor, and (with their switches on) charts and personal links. VisitorBox opens and closes it. */
export default function VisitorLog({ view, cfg, tz, host, bin, go, close }: { view: string; cfg: VlogSettings; tz: string; host: string; bin: number; go: Cx["go"]; close: () => void }) {
  const [asking, setAsking] = useState<AskFor | null>(null), [toast, setToast] = useState<{ t: string; bin: number | null; k: number } | null>(null), [rev, setRev] = useState(0);
  const bump = useCallback(() => setRev((n) => n + 1), []);
  const say = useCallback((t: string, b?: number | null) => setToast({ t, bin: b ?? null, k: Date.now() }), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.bin ? 8000 : 3000); return () => clearTimeout(t); }, [toast]);
  const cx: Cx = { cfg, tz, host, bin, go, say, ask: setAsking, rev, bump };
  const undo = async () => {
    const b = toast?.bin; setToast(null);
    if (!b) return;
    const r = await vlUndo(b).catch(() => ({ ok: false as const, error: "That didn't work. It's in Settings, Backups, Recycle bin." }));
    say(r.ok ? "Put back" : r.error); bump();
  };

  // the list keeps its place while a visitor is open
  const body = useRef<HTMLDivElement>(null), kept = useRef<Record<string, number>>({}), was = useRef(view);
  useLayoutEffect(() => {
    if (was.current === view) return;
    was.current = view;
    if (body.current) body.current.scrollTop = view === "list" ? kept.current.list ?? 0 : 0;
  }, [view]);

  return (<>
    <header className="vlg-top">
      <I n="users" /><h1>Visitors</h1>
      <a className="b-out b-sm" href="/admin/settings?tab=visitors" title="Settings for the visitor log"><I n="settings" /><span>Settings</span></a>
      <button type="button" className="b-out b-sm vlg-x" onClick={close}><I n="x" /><span>Close</span></button>
    </header>
    <div className="vlg-body" ref={body} onScroll={(e) => { if (view === "list") kept.current.list = e.currentTarget.scrollTop; }}>
      <div className="vlg-in">
        {!cfg.on && <div className="vlg-warn"><I n="player-pause" /><span>The visitor log is off. Nothing new is being recorded. What you already have stays here.</span></div>}
        <VisitorList cx={cx} on={view === "list"} />
        {/^[a-f0-9]{16,32}$/.test(view) && <VisitorOne key={view} id={view} cx={cx} />}
      </div>
    </div>
    {asking && <Ask a={asking} done={() => setAsking(null)} />}
    {toast && <div key={toast.k} className="vlg-toast" role="status">{toast.t}{toast.bin && <button type="button" onClick={undo}>Undo</button>}</div>}
  </>);
}
