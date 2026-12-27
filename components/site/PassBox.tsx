"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { anyAv, AV_COLORS, AV_KEYS, AV_N, avInk, avOf, avSvg } from "@/lib/avatars";
import { PASS_NAME } from "@/lib/terms";
import { cleanName } from "@/lib/names";

const store = { get: (k: string) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } } };
type Pass = { name: string; funny: string; av: string };

/** My pass (the footer's button, and the pencils beside a name): another name or face for someone who came in through the Terms box. Nothing changes until Save. */
export default function PassBox({ pass, names, onClose }: { pass: Pass; names: string[]; onClose: (said: string) => void }) {
  const box = useRef<HTMLDialogElement>(null), said = useRef(""), free = useRef(names);
  const [name, setName] = useState(pass.name), [av, setAv] = useState(pass.av), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const cur = avOf(av), typed = cleanName(name).slice(0, PASS_NAME).trim(), same = (typed || pass.funny) === pass.name && av === pass.av;
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);
  const roll = () => {
    const n = free.current.shift();
    if (n) setName(n);
    setAv(anyAv(cur.k)); setNote("");
    if (free.current.length < 4) void fetch("/api/terms?names").then((r) => r.json() as Promise<{ names?: string[] }>).then((r) => free.current.push(...(r.names ?? []))).catch(() => {});
  };
  const save = async () => {
    if (busy) return;
    setBusy(true); setNote("");
    type A = { ok: true; name: string; av: string } | { ok: false; say?: string };
    const r = await fetch("/api/terms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "pass", name: typed, av }) }).then((x) => x.json() as Promise<A>).catch((): A => ({ ok: false }));
    setBusy(false);
    if (!r.ok) { setNote(r.say || "That didn't reach the site. Check your connection and press it again."); return; }
    const was = store.get("lc_name");
    store.set("lc_name", r.name); store.set("lc_av", r.av);
    if (!store.get("lc_chat_name") || store.get("lc_chat_name") === was) store.set("lc_chat_name", r.name);
    window.dispatchEvent(new Event("lc-name"));
    said.current = `You're ${r.name} from now on.`;
    box.current?.close();
  };
  return createPortal(
    <dialog ref={box} className="pas" aria-labelledby="pas-t" onClose={() => onClose(said.current)} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <form className="pas-in" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="pas-head"><h2 id="pas-t">My pass</h2><button type="button" className="pas-x" aria-label="Close" onClick={() => box.current?.close()}><i className="ti ti-x" aria-hidden="true" /></button></div>
        <div className="pas-top">
          <span className="pas-face" dangerouslySetInnerHTML={{ __html: avSvg(av) }} />
          <div>
            <label htmlFor="pas-n">Your name here</label>
            <input id="pas-n" value={name} maxLength={PASS_NAME} placeholder={pass.funny} autoComplete="nickname" onChange={(e) => { setName(e.target.value); setNote(""); }} />
            <button type="button" className="pas-roll" onClick={roll}><i className="ti ti-dice-5" aria-hidden="true" />Roll a new one</button>
          </div>
        </div>
        <div className="pas-cols" role="group" aria-label="Colour">{Array.from({ length: AV_N }, (_, i) => <button key={i} type="button" aria-label={AV_COLORS[i]} aria-pressed={i === cur.c} style={{ background: avInk(i) }} onClick={() => setAv(`${cur.k}:${i}`)} />)}</div>
        <div className="pas-grid" role="group" aria-label="Face">{AV_KEYS.map((k) => <button key={k} type="button" aria-label={k} title={k} aria-pressed={k === cur.k} onClick={() => setAv(`${k}:${cur.c}`)} dangerouslySetInnerHTML={{ __html: avSvg(`${k}:${cur.c}`) }} />)}</div>
        <div className="pas-foot">
          <p role="status">{note || "Your comments, reactions and shares change with it. The agreement you signed keeps the old name."}</p>
          <button className="pas-ok" disabled={busy || same}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </dialog>,
    document.querySelector(".site") ?? document.body,
  );
}
