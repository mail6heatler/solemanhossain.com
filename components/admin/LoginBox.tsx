"use client";
import dynamic from "next/dynamic";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { login } from "@/app/actions";
import { fingerAsk } from "@/app/fingerActions";
import type { Question } from "@/lib/fingerprint";
import type { MascotSettings } from "@/lib/mascot";
import type { OpsSettings } from "@/lib/ops";
import { canScan, scan } from "./finger";
import { MISS } from "./GuardHello";
import LoginFace from "./LoginFace";
import type { GuardLevel } from "./loginArt";
import PinBoxes from "./PinBoxes";
import PasswordInput from "./PasswordInput";
import { clockIn, dayIn } from "@/lib/visits";

/**
 * The dashboard's sign-in (2026-12-28, the owner: "give the login page a new look with animation, liveliness, framework, motion").
 * Design and movement in `app/login.css`, the way in included. **Keep the way in there:** played by a script (GSAP, until 2026-12-29), the finished
 * card was drawn first, then hidden and played in once the script had arrived, and the owner saw it flick.
 *
 * Fast sign-in (2026-12-29): a browser the owner ticked Remember on gets one button, and the PIN if that's on. The site gave it a key of its own
 * (lib/auth.ts); neither the site nor the browser keeps the password, which is why the boxes here are `PasswordInput`s and nothing is called
 * "username" or "password" (names browsers look for).
 *
 * Where a finger or face is set up on it (finger.ts, lib/fingerprint.ts) that button asks the device for it instead, with the PIN and the password one
 * press away. The PIN is four boxes (PinBoxes.tsx) and signs in by itself with the fourth digit.
 *
 * Mini Shourobh lives in the tile (LoginFace.tsx). A wrong try brings him out of it to stand guard (LoginGuard.tsx, downloaded only then), more serious
 * each time: `level` below.
 */
const LoginGuard = dynamic(() => import("./LoginGuard"));
const hiBy = (h: number) => (h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night");
const note = (n: number) => { try { sessionStorage.setItem(MISS, String(n)); } catch { /* he starts again next time */ } };
const live = (tz: string) => { const d = new Date(); return `${hiBy(Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz }).format(d)))} · ${dayIn(d.toISOString(), tz)}, ${clockIn(d.toISOString(), tz)}`; };

export default function LoginBox({ nick, initial, face, tz, device, gone, here, canRemember, guard, wait }: {
  nick: string; initial: string; tz: string; device: { name: string; main: boolean } | null; gone: boolean; canRemember: boolean;
  /** his picture for the tile, or the first letter without it */
  face: { art: string; vars: React.CSSProperties } | null;
  /** this browser is remembered: does its PIN work (and may it be one from when they could be longer), is a finger or face set up, is neither possible, and the username, for when the password is used after all */
  here: { pin: boolean; longer: boolean; finger: boolean; closed: boolean; username: string } | null;
  /** Mini Shourobh on guard, when he's switched on */
  guard: { m: MascotSettings; lines: OpsSettings["guard"] } | null;
  /** minutes this place is still locked out for */
  wait: number;
}) {
  const [state, action, pending] = useActionState(login, undefined);
  const box = useRef<HTMLDivElement>(null), first = useRef<HTMLInputElement>(null), go = useRef<HTMLButtonElement>(null), pw = useRef<HTMLInputElement>(null);
  const [keep, setKeep] = useState(!!here), [byPw, setByPw] = useState(false), [now, setNow] = useState(() => live(tz)); // in the page from the start, so the line never changes under the eye
  // which step shows: what the server asked for next, else this browser's own way in, else the password
  const step = state?.step ?? (here && !here.closed && !byPw && !state?.usePw ? "browser" : "pw");

  useEffect(() => { if (state?.usePw) setByPw(true); }, [state]);

  // the finger or face: its question is asked ahead, because a phone only opens its reader straight from a press
  const [byPin, setByPin] = useState(false), [q, setQ] = useState<{ q: Question; at: number } | null>(null), [scanning, setScanning] = useState(false), [said, setSaid] = useState("");
  const pinWorks = !!here?.pin && !state?.pinShut, finger = step === "browser" && !!here?.finger && !(byPin && pinWorks);
  const noFinger = () => { if (pinWorks) setByPin(true); else setByPw(true); };
  const ready = async () => { const x = await fingerAsk().catch(() => null); setQ(x && { q: x, at: Date.now() }); return x; };
  useEffect(() => {
    if (!finger) return;
    let on = true;
    void canScan().then((can) => { if (on && !can) noFinger(); else if (on) void ready(); });
    return () => { on = false; };
  }, [finger, state]); // eslint-disable-line react-hooks/exhaustive-deps
  const byFinger = async () => {
    setSaid(""); setScanning(true);
    try {
      const x = q && Date.now() - q.at < 240_000 ? q.q : await ready();
      if (!x) { setSaid("The finger or face isn't set up here now."); noFinger(); return; }
      const fd = new FormData();
      fd.set("how", "browser");
      fd.set("finger", JSON.stringify(await scan(x)));
      startTransition(() => action(fd));
    } catch { setSaid("Nothing was read. Try another way in."); } // closed, or it took too long: not a wrong try
    finally { setScanning(false); }
  };
  // the dashboard is a program of its own on the host, asleep until somebody opens it, and waking it takes a second or two. It's woken while the owner
  // types, so it opens at once; without a session it only answers "sign in first" (requireAdmin), which nobody sees
  useEffect(() => { void fetch("/admin", { redirect: "manual", cache: "no-store" }).catch(() => {}); }, []);
  // the username used to be kept here; a browser is remembered by its key now
  useEffect(() => { try { localStorage.removeItem("lc_admin_user"); } catch { /* nothing was kept */ } }, []);
  // ready to type, or to press Enter on
  useEffect(() => { if (step === "pw" && first.current?.value) pw.current?.focus(); else (first.current ?? go.current)?.focus(); }, [step, finger, state]);
  const form = useRef<HTMLFormElement>(null), again = useRef<HTMLInputElement>(null), send = () => form.current?.requestSubmit();

  // the live line: the owner's own clock, kept right without touching the page every second
  useEffect(() => {
    const t = setInterval(() => setNow(live(tz)), 20_000);
    return () => clearInterval(t);
  }, [tz]);

  // a wrong password shakes the card, as a door that won't open
  const born = useRef(0), lock = state ? state.wait ?? 0 : step === "pw" ? wait : 0;
  const [left, setLeft] = useState(lock), mins = `${left} minute${left === 1 ? "" : "s"}`;
  const err = said || (left && (state?.at ?? "pw") === step ? `Too many wrong tries. Try again in ${mins}.` : state?.wait ? "You can try again now." : state?.error && (state.at ?? "pw") === step ? state.error : "");
  useEffect(() => { setSaid(""); }, [state, step]);
  // locked out: the minutes count down, here and in what he says
  useEffect(() => {
    born.current ||= Date.now();
    setLeft(lock);
    if (!lock) return;
    const end = (state ? Date.now() : born.current) + lock * 60_000;
    const t = setInterval(() => { const n = Math.max(0, Math.ceil((end - Date.now()) / 60_000)); setLeft(n); if (!n) { setMiss(0); setRoom(false); note(0); clearInterval(t); } }, 5000);
    return () => clearInterval(t);
  }, [lock, state]);

  // Mini Shourobh: the wrong tries of this visit, also after a reload, until the dashboard greets whoever got in (GuardHello.tsx)
  const [miss, setMiss] = useState(0), [room, setRoom] = useState(false), [no, setNo] = useState(0), seen = useRef(state);
  const tried = () => { try { return Number(sessionStorage.getItem(MISS)) || 0; } catch { return 0; } };
  // the room is still there after a reload, for as long as its reason is
  useEffect(() => { if (guard && (wait || here?.closed) && tried() > 4) { setMiss(tried()); setRoom(true); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (seen.current === state) return;
    seen.current = state;
    if (state?.miss) setNo((x) => x + 1);
    if (!guard || !(state?.miss || state?.wait)) { setMiss(0); setRoom(false); return; }
    const shut = !!(state.room || state.wait), n = Math.max(tried() + 1, shut ? 5 : 1);
    note(n);
    setMiss(n);
    // the room: the PIN has just shut or the place is locked out, or it's the fifth wrong password; nobody gets out of it by one more mistake
    if (shut || (n > 4 && state.tries !== 1 && state.at !== "browser")) setRoom(true);
  }, [state, guard]);
  // what he says stays true: "one left" is the server's count, where it has one (a refused finger has no limit, so he never says it then)
  const level = left || room ? 5 : !miss ? 0 : state?.tries === 1 ? 4 : Math.min(miss, state?.tries || state?.at === "browser" ? 3 : 4);

  useEffect(() => {
    if (!state?.error || !box.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = box.current;
    el.classList.remove("shake");
    void el.offsetWidth; // so a second wrong try shakes again
    el.classList.add("shake");
    const t = setTimeout(() => el.classList.remove("shake"), 500);
    return () => clearTimeout(t);
  }, [state]);

  // said again after two PINs that don't match
  const old = useRef(false);
  if (state?.step === "pin" && state.oldPin !== undefined) old.current = state.oldPin;
  const oldPin = old.current, head = `${nick} admin`;
  return (
    <div className="lgn-wrap">
      {/* beside the card, not in it: the card shakes after a wrong try, and nothing of his may move with it */}
      {guard && level > 0 && <LoginGuard m={guard.m} lines={guard.lines} level={level as GuardLevel} turn={Math.max(1, miss)} left={left} />}
    <div className="lgn-box" ref={box}>
      {face ? <LoginFace art={face.art} vars={face.vars} wait={pending} out={!!guard && level > 0} no={guard ? 0 : no} /> : <div className="lgn-key" aria-hidden>{initial}</div>}
      <h1>{Array.from(head).map((c, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{c}</span>)}</h1>
      <p className="lgn-live"><i aria-hidden /><b suppressHydrationWarning>{now}</b></p>

      {/* what the page has to say floats above the card (.lgn-tell), so the card is always one size and the page never grows a scrollbar (2026-12-29).
          While Mini Shourobh is out, that space is his and he is the message. */}
      {level === 0 && (gone || (device && (step === "pw" || step === "browser"))) && <div className="lgn-tell">
        {gone && <div className="lgn-said" role="status"><i className="ti ti-shield-lock" aria-hidden /><span>You were signed out: the dashboard was closed here, or this browser was signed out from Settings. Sign in and carry on.</span></div>}
        {device && (step === "pw" || step === "browser") && <div className="lgn-hi"><i className={`ti ti-${device.main ? "star-filled" : "device-laptop"}`} aria-hidden /><span>Welcome back on <b>{device.name}</b>{device.main ? " · your default device" : ""}</span></div>}
      </div>}

      <form action={action} className={`lgn-f${state || byPw ? " lgn-next" : ""}`} key={step} ref={form} autoComplete="off">
        <input type="hidden" name="how" value={step} />
        {state?.ticket && <input type="hidden" name="ticket" value={state.ticket} />}

        {step === "browser" && <>
          {finger ? <>
            <p className="lgn-err" role="alert">{err}</p>
            <button type="button" className="lgn-go lgn-finger" ref={go} disabled={pending || scanning} onClick={byFinger}><i className="ti ti-fingerprint" aria-hidden />{pending ? "opening…" : scanning ? "waiting for your finger or face…" : `continue as ${nick}`}</button>
            {pinWorks && <button type="button" className="lgn-alt" onClick={() => { setSaid(""); setByPin(true); }}>use my PIN instead</button>}
          </> : <>
          {pinWorks && <>
            <label htmlFor="n" className="lgn-mid">your PIN</label>
            <PinBoxes ref={first} id="n" name="pin" reset={state} bad={!!state?.miss} busy={pending} onFull={send} />
            {here?.longer && <p className="lgn-note lgn-old">PINs have 4 digits now. Was yours longer? Use your password once and choose a new one.</p>}
          </>}
          <p className="lgn-err" role="alert">{err}</p>
          <button className="lgn-go" ref={go} disabled={pending}><i className="ti ti-login-2" aria-hidden />{pending ? "opening…" : `continue as ${nick}`}</button>
          {here?.finger && <button type="button" className="lgn-alt" onClick={() => { setSaid(""); setByPin(false); }}>use my finger or face</button>}
          </>}
          <button type="button" className="lgn-alt" onClick={() => setByPw(true)}>use my password instead</button>
        </>}

        {step === "pw" && <>
          <label htmlFor="u">username</label>
          <div className="lgn-iw"><i className="ti ti-user" aria-hidden /><input ref={first} id="u" name="who" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} required defaultValue={state?.username || here?.username || ""} /></div>
          <label htmlFor="p">password</label>
          <div className="lgn-iw"><i className="ti ti-lock" aria-hidden /><PasswordInput ref={pw} id="p" name="word" required placeholder="••••••••••" className="" wrap="pw-in" /></div>
          {canRemember && <label className="lgn-tick">
            <input type="checkbox" name="remember" value="yes" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><s aria-hidden />
            <span>Remember this browser<small>Next time there&apos;s no password to type here. The password itself is never saved, and you can take this back from Settings on any device. Not on a computer other people use.</small></span>
          </label>}
          <p className="lgn-err" role="alert">{err}</p>
          <button className="lgn-go" disabled={pending}><i className="ti ti-login-2" aria-hidden />{pending ? "signing in…" : "sign in"}</button>
          <details className="lgn-forgot"><summary>forgot password?</summary><p>The password saved as <b>ADMIN_PASSWORD</b> in your Vercel project settings always works as a recovery key. Use it to sign in, then set a new password in Settings.</p></details>
        </>}

        {step === "code" && <>
          <input type="hidden" name="who" value={state?.username ?? ""} />
          <input type="hidden" name="remember" value={state?.remember ?? ""} />
          <label htmlFor="c">6-digit code from your authenticator app</label>
          <div className="lgn-iw"><i className="ti ti-shield-lock" aria-hidden /><input ref={first} id="c" name="code" inputMode="numeric" autoComplete="one-time-code" required placeholder="123 456" maxLength={20} /></div>
          <p className="lgn-err" role="alert">{err}</p>
          <button className="lgn-go" disabled={pending}><i className="ti ti-login-2" aria-hidden />{pending ? "checking…" : "sign in"}</button>
          <details className="lgn-forgot"><summary>lost your phone?</summary><p>Type one of the recovery codes you saved when you set up two-step login. Each works once.</p></details>
        </>}

        {step === "pin" && <>
          <p className="lgn-note">{oldPin ? "One more thing: PINs have 4 digits now, so choose yours again. It's for all your remembered browsers." : "One more thing: choose a PIN. Your remembered browsers ask for it instead of the password, so nobody else at this one gets in."}</p>
          <label htmlFor="n1" className="lgn-mid">new PIN, 4 digits</label>
          <PinBoxes ref={first} id="n1" name="pin" reset={state} bad={!!state?.error} busy={pending} onFull={() => again.current?.focus()} />
          <label htmlFor="n2" className="lgn-mid">the same PIN again</label>
          <PinBoxes ref={again} id="n2" name="pin2" reset={state} bad={!!state?.error} busy={pending} onFull={send} />
          <p className="lgn-err" role="alert">{err}</p>
          <button className="lgn-go" disabled={pending}><i className="ti ti-login-2" aria-hidden />{pending ? "saving…" : "save and go in"}</button>
          <button className="lgn-alt" name="skip" value="1" formNoValidate disabled={pending}>don&apos;t remember this browser</button>
        </>}
      </form>
    </div>
    </div>
  );
}
