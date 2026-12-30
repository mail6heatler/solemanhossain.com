"use client";
import { useEffect, useState } from "react";
import type { Question } from "@/lib/fingerprint";
import { GUARD_MAX } from "@/lib/ops";
import { safetyOf, type SafetyFacts } from "@/lib/safety";
import type { MascotSettings } from "@/lib/mascot";
import { toonVars } from "@/components/site/AwardToon";
import { fingerForget, fingerSave, fingerStart } from "@/app/fingerActions";
import { canScan, enroll } from "../finger";
import HelloPop from "../HelloPop";
import LoginGuard, { type GuardLevel } from "../LoginGuard";
import PasswordInput from "../PasswordInput";
import SafetyRing from "../SafetyRing";
import type { Known } from "./tabs";
import { Card, Sure, Txt, useAct, useOps } from "./kit";

// Three boxes of Login & security (2026-12-29, the owner's picks): the safety score with what to do next, fingerprint or face on this browser,
// and Mini Shourobh on guard at the sign-in page.

/** the score as saved, and what it becomes with the switches still waiting for Save; each line leads to its box */
export function SafetyCard({ facts }: { facts: SafetyFacts }) {
  const { ops, base } = useOps();
  const now = safetyOf(base, facts), then = safetyOf(ops, facts), rows = [...then.rows].sort((a, b) => Number(a.ok) - Number(b.ok) || b.points - a.points);
  return (
    <Card title="Safety score" icon="shield-check" state={<span className={`ops-count${now.level === "ok" ? " on" : ""}`}>{now.word}</span>}>
      <div className="sfs-top">
        <SafetyRing score={now.score} level={now.level} />
        <div>
          <b>{now.next ? `Next: ${now.next.name}` : "Everything is on. Nothing left to do."}</b>
          {now.next && <small>{now.next.say} It adds {now.next.points} points.</small>}
          {then.score !== now.score && <small className="sfs-then">{then.score} after you press Save</small>}
          <small>Only your own choices count. Wrong tries by strangers never lower it.</small>
        </div>
      </div>
      <ul className="ops-list">{rows.map((r) => (
        <li key={r.k}>
          <i className={`ti ti-${r.ok ? "circle-check" : "alert-circle"} ops-li${r.ok ? "" : " sfs-todo"}`} aria-hidden />
          <div className="grow"><b>{r.name}</b><small>{r.say}</small></div>
          <span className="sfs-pts" title={r.ok ? "Points you have" : "Points to win"}>{r.ok ? "" : "+"}{r.points}</span>
          {!r.ok && <a className="b-out b-sm" href={r.tab === "backups" ? "/admin/settings?tab=backups" : `#box-${r.k}`}>Go to it<i className="ti ti-arrow-right" aria-hidden /></a>}
        </li>
      ))}</ul>
    </Card>
  );
}

/** a finger or face for the browser this page is open in: the password first, then the device asks for it (lib/fingerprint.ts) */
export function FingerCard({ known, here }: { known: Known[]; here: string }) {
  const { ops, base, set } = useOps();
  const a = useAct();
  const [can, setCan] = useState<boolean | null>(null), [pw, setPw] = useState(""), [q, setQ] = useState<Question | null>(null);
  useEffect(() => { void canScan().then(setCan); }, []);
  const me = known.find((d) => d.did === here), list = known.filter((d) => d.kept && d.finger), on = base.finger.on && base.remember.on;
  const start = () => a.run("start", async () => { const r = await fingerStart(pw); if (r.ok) { setQ(r.q); setPw(""); } return r.ok ? { ok: true } : r; });
  const read = () => a.run("read", async () => {
    try { return await fingerSave(await enroll(q!, "Dashboard")); }
    catch { return { ok: false, error: "Nothing was read, so nothing was saved. Try again when you're ready." }; }
    finally { setQ(null); }
  });
  return (
    <Card title="Fingerprint or face" icon="fingerprint" k="finger" id="box-finger" flag={{ value: ops.finger.on, set: (v) => set("finger", { on: v }) }} state={<span className={`ops-count${list.length ? " on" : ""}`}>{list.length ? `On ${list.length} browser${list.length === 1 ? "" : "s"}` : "Not set up yet"}</span>}>
      <div className="hint">On a remembered browser, sign in with your finger or face instead of the PIN. Your device checks it by itself: the site never gets your fingerprint or a picture of you, only a yes that nobody can copy. Your PIN and password still work{base.pin.on ? "" : "; with the PIN switched off, that browser asks for the finger or face every time"}. Set it up once on each device, and again if the site moves to a new address.</div>
      <a.Msg />
      {!on ? <div className="hint"><b>{base.finger.on ? "It needs Remember this browser switched on and saved." : "Switch it on and press Save to use it."}</b></div>
        : me?.kept && me.finger ? <div className="ops-ok">✓ Set up on the browser you&apos;re using now.</div>
        : !me?.kept ? <div className="hint"><b>This browser isn&apos;t remembered yet.</b> Log out, sign in with <b>Remember this browser</b> ticked, then come back here.</div>
        : can === false ? <div className="hint"><b>This device has no fingerprint reader, face camera or screen lock the browser can use.</b> Open this page on your phone and set it up there.</div>
        : q ? <div className="btns"><button type="button" className="b-mint" disabled={!!a.busy} onClick={read}><i className={`ti ti-${a.busy ? "loader-2 spin" : "fingerprint"}`} />{a.busy ? "Waiting for your finger or face…" : "Now scan my finger or face"}</button><button type="button" className="b-out" disabled={!!a.busy} onClick={() => setQ(null)}>Cancel</button></div>
        : <div className="fl"><label htmlFor="ops-fpw">To set it up on this browser, type your password first</label>
            <div className="btns"><PasswordInput id="ops-fpw" value={pw} onChange={(e) => setPw(e.target.value)} style={{ maxWidth: 260 }} /><button type="button" className="b-mint b-sm" disabled={!pw || !!a.busy || !can} onClick={start}><i className="ti ti-arrow-right" />Next</button></div></div>}
      {!!list.length && <ul className="ops-list">{list.map((d) => (
        <li key={d.did}>
          <i className="ti ti-fingerprint ops-li" aria-hidden />
          <div className="grow"><b>{d.name || d.guess || "A browser"}{d.did === here && <span className="ops-tag">This one</span>}</b><small>{d.guess}</small></div>
          <Sure label="Remove" yes="Yes, remove it" icon="trash" disabled={!!a.busy} onYes={() => void a.run(d.did, () => fingerForget(d.did))} />
        </li>
      ))}</ul>}
    </Card>
  );
}

type Turn = GuardLevel | 6 | 7; // the room's five turns, its shut door, and the salute
const SHOW: [Turn, string][] = [[1, "1st wrong try"], [2, "2nd"], [3, "3rd"], [4, "4th, one left"], [5, "5th, the room"], [6, "Locked out"], [7, "You get in"]];
/** his face in the sign-in page's tile (LoginFace.tsx) */
export function FaceCard({ art, m }: { art: string; m: MascotSettings }) {
  const { ops, set } = useOps();
  return (
    <Card title="Your mini me on the sign-in page" icon="user" k="face" id="box-face" flag={{ value: ops.face.on, set: (v) => set("face", { on: v }) }}>
      <div className="sfs-face"><span style={toonVars(m)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />
        <div className="hint">{ops.face.on ? "Mini Shourobh waves from the tile above your name. His eyes follow what you type, and he covers them while you type your password or PIN. His hair, beard and glasses are the ones on the Mascot page." : "Off: the tile shows the first letter of your name."}</div></div>
    </Card>
  );
}

/** his switch, his lines, and each of his turns to look at, drawn by the same component as at the sign-in page */
export function GuardCard({ m }: { m: MascotSettings }) {
  const { ops, set } = useOps(), g = ops.guard;
  const [at, setAt] = useState<Turn>(1), [turn, setTurn] = useState(1), [hi, setHi] = useState(0);
  const level = Math.min(at, 5) as GuardLevel;
  // pressed again it says its next line
  const show = (k: Turn) => { if (k === 7) { setHi((n) => n + 1); return; } setAt(k); setTurn((n) => (k === at ? n + 1 : Math.min(k, 5))); };
  const line = (k: "first" | "caught" | "stern" | "last" | "sit" | "locked" | "hi", label: string) => <Txt id={`ops-g-${k}`} label={label} value={g[k]} max={GUARD_MAX} onChange={(v) => set("guard", { [k]: v })} />;
  return (
    <Card title="Mini Shourobh on guard" icon="mood-smile" k="guard" id="box-guard" flag={{ value: g.on, set: (v) => set("guard", { on: v }) }}>
      <div className="hint">A wrong password, PIN or code brings him out of his picture, and he gets more serious each time: he peeks, comes with a torch, stands there with his arms crossed, points a pistol at whoever is reading when one try is left, and at the fifth the page is an interrogation room. Five wrong PINs lead to the full password there; too many wrong passwords shut the door until the time is up. If it was you and you get in after all, he salutes you here. He never says which part was wrong. He&apos;s there for fun: the limits themselves are what stop guessing.</div>
      <div className="lgg-demo" aria-hidden="true"><div><span /><LoginGuard m={m} lines={g} key={at > 4 ? at : 0} level={level} turn={turn} left={at === 6 ? 14 : 0} still={0.6} /></div></div>
      <div className="btns">{SHOW.map(([k, label]) => <button key={k} type="button" className={`b-out b-sm${k === at ? " sfs-on" : ""}`} onClick={() => show(k)}><i className="ti ti-player-play" />{label}</button>)}</div>
      <div className="f2">{line("first", "1st wrong try")}{line("caught", "2nd wrong try")}</div>
      <div className="f2">{line("stern", "3rd wrong try")}{line("last", "When one try is left")}</div>
      <div className="f2">{line("sit", "In the interrogation room")}{line("locked", "Locked out ({min} becomes “14 minutes”)")}</div>
      {line("hi", "When you get in after a mistake")}
      <div className="hint">Put | between lines to let him take turns with them. An emptied box goes back to his usual words.</div>
      {hi > 0 && <HelloPop key={hi} m={m} line={g.hi} onDone={() => setHi(0)} />}
    </Card>
  );
}
