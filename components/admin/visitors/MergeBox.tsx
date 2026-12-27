"use client";
import { useEffect, useRef, useState } from "react";
import { vlAlike } from "@/app/visitorActions";
import { placeOf, shortId, whoIs, type VAlike } from "@/lib/visits";
import { Day, I, type Cx } from "./parts";

/** "Who is the same person?": the likeliest first (same phone, same internet connection), with a search for the rest */
export default function MergeBox({ id, who, cx, done, pick }: { id: string; who: string; cx: Cx; done: () => void; pick: (other: string) => Promise<boolean> }) {
  const box = useRef<HTMLDialogElement>(null), [q, setQ] = useState(""), [list, setList] = useState<VAlike[] | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { box.current?.showModal(); }, []);
  useEffect(() => { let on = true; const t = setTimeout(() => { vlAlike(id, q).then((l) => { if (on) setList(l); }).catch(() => { if (on) setList([]); }); }, q ? 250 : 0); return () => { on = false; clearTimeout(t); }; }, [id, q]);
  return (
    <dialog ref={box} className="info-dlg confirm-dlg vlg-merge" aria-label="Merge visitors" onClose={done} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="confirm-in">
        <b>Who is the same person as {who}?</b><p>Their visits join into one. The likeliest match comes first, and you can separate them again later.</p>
        <input className="inp" type="search" placeholder="Search" aria-label="Search visitors" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="vlg-pick">
          {!list ? <p className="vlg-none">Loading…</p> : !list.length ? <p className="vlg-none">Nobody else matches.</p> : list.map((o) => (
            <button key={o.id} type="button" disabled={busy} onClick={async () => { setBusy(true); if (await pick(o.id)) box.current?.close(); setBusy(false); }}>
              <span><b>{whoIs({ id: o.id, name: cx.cfg.names ? o.name : "" })}{cx.cfg.names && o.name ? ` ${shortId(o.id)}` : ""}</b><small>{[cx.cfg.device && o.device.model, cx.cfg.device && o.device.br, cx.cfg.ip && placeOf(o)].filter(Boolean).join(", ")} · <Day at={o.last} tz={cx.tz} /></small></span>
              {o.same && <em>{o.same}</em>}
            </button>
          ))}
        </div>
        <div className="confirm-btns"><button type="button" className="b-out" onClick={() => box.current?.close()}><I n="x" />Cancel</button></div>
      </div>
    </dialog>
  );
}
