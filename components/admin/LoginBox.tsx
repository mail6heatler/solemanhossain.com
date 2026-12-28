"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { login } from "@/app/actions";
import PasswordInput from "./PasswordInput";
import { clockIn, dayIn } from "@/lib/visits";

/**
 * The dashboard's sign-in (2026-12-28, the owner: "give the login page a new look with animation, liveliness, framework, motion").
 * Design in `app/login.css`; GSAP (loaded only here, when the page is idle) plays the card and the heading in, and shakes the card on a wrong
 * password. Everything is already in its finished state in CSS, so the page works with no JavaScript at all.
 *
 * Fast sign-in: a browser that has signed in before is greeted by the name the owner gave it (`knownDevice` in lib/auth.ts, from this browser's
 * own secret cookie), and "remember my details" keeps the username on this device while the **browser's own vault** keeps the password — the
 * owner's choice on 2026-12-28, so the password is never in the site's storage.
 */
const KEEP = "lc_admin_user";
const hi = (h: number) => (h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night");

export default function LoginBox({ nick, site, initial, tz, device, gone }: {
  nick: string; site: string; initial: string; tz: string; device: { name: string; main: boolean } | null; gone: boolean;
}) {
  const [state, action, pending] = useActionState(login, undefined);
  const box = useRef<HTMLDivElement>(null), pw = useRef<HTMLInputElement>(null), user = useRef<HTMLInputElement>(null);
  const [keep, setKeep] = useState(true), [now, setNow] = useState("");
  const code = state?.step === "code";

  // the username this device remembered, so the password is all that's left to type (or for the vault to fill)
  useEffect(() => {
    let saved = "";
    try { saved = localStorage.getItem(KEEP) ?? ""; } catch { /* a blocked store only costs the greeting */ }
    setKeep(!!saved || !device);
    if (saved && user.current && !user.current.value) { user.current.value = saved; pw.current?.focus(); } else user.current?.focus();
  }, [device]);

  // the live line: the owner's own clock, kept right without touching the page every second
  useEffect(() => {
    const tick = () => { const d = new Date(); setNow(`${hi(Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz }).format(d)))} · ${dayIn(d.toISOString(), tz)}, ${clockIn(d.toISOString(), tz)}`); };
    tick();
    const t = setInterval(tick, 20_000);
    return () => clearInterval(t);
  }, [tz]);

  // the way in: the card rises, the heading's letters follow, the fields come one by one
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !box.current) return;
    let dead = false;
    void (async () => {
      const g = (await import("gsap")).gsap;
      if (dead || !box.current) return;
      const q = (s: string) => Array.from(box.current!.querySelectorAll<HTMLElement>(s));
      const tl = g.timeline({ defaults: { ease: "power3.out" } });
      tl.from(box.current, { y: 26, opacity: 0, scale: .97, duration: .6 })
        .from(q(".lgn-key"), { scale: .4, rotate: -14, opacity: 0, duration: .5, ease: "back.out(2)" }, "-=.35")
        .from(q("h1 span"), { y: 16, opacity: 0, duration: .45, stagger: .028 }, "-=.3")
        .from(q(".lgn-live, .lgn-hi, .lgn-said, .lgn-f > *"), { y: 12, opacity: 0, duration: .4, stagger: .055 }, "-=.25");
    })();
    return () => { dead = true; };
  }, [code]);

  // a wrong password shakes the card, as a door that won't open
  const err = state?.error ?? "";
  useEffect(() => {
    if (!err || !box.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = box.current;
    el.classList.remove("shake");
    void el.offsetWidth; // so a second wrong try shakes again
    el.classList.add("shake");
    const t = setTimeout(() => el.classList.remove("shake"), 500);
    return () => clearTimeout(t);
  }, [err, state]);

  const remember = (ev: React.FormEvent<HTMLFormElement>) => {
    const name = new FormData(ev.currentTarget).get("username");
    try { if (keep && typeof name === "string" && name.trim()) localStorage.setItem(KEEP, name.trim()); else if (!keep) localStorage.removeItem(KEEP); } catch { /* nothing to remember with */ }
  };

  const head = `${nick} admin`;
  return (
    <div className="lgn-box" ref={box}>
      <div className="lgn-key" aria-hidden>{initial}</div>
      <h1>{Array.from(head).map((c, i) => <span key={i}>{c}</span>)}</h1>
      <p className="lgn-live"><i aria-hidden />{now ? <b suppressHydrationWarning>{now}</b> : <b>sign in to manage {site}</b>}</p>

      {gone && <div className="lgn-said" role="status"><i className="ti ti-shield-lock" aria-hidden /><span>You were signed out because the dashboard was closed. That&apos;s the lock you asked for &mdash; sign in and carry on.</span></div>}
      {device && !code && <div className="lgn-hi"><i className={`ti ti-${device.main ? "star-filled" : "device-laptop"}`} aria-hidden /><span>Welcome back on <b>{device.name}</b>{device.main ? " · your default device" : ""}</span></div>}

      {code ? (
        <form action={action} className="lgn-f" key="code">
          <input type="hidden" name="ticket" value={state?.ticket ?? ""} />
          <input type="hidden" name="username" value={state?.username ?? ""} />
          <label htmlFor="c">6-digit code from your authenticator app</label>
          <div className="lgn-iw"><i className="ti ti-shield-lock" aria-hidden /><input id="c" name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus placeholder="123 456" maxLength={20} /></div>
          <details className="lgn-forgot"><summary>lost your phone?</summary><p>Type one of the recovery codes you saved when you set up two-step login. Each works once.</p></details>
          {err && <p className="lgn-err" role="alert">{err}</p>}
          <button className="lgn-go" disabled={pending}><i className="ti ti-login-2" aria-hidden />{pending ? "checking…" : "sign in"}</button>
        </form>
      ) : (
        <form action={action} className="lgn-f" onSubmit={remember} key="pw">
          <label htmlFor="u">username</label>
          <div className="lgn-iw"><i className="ti ti-user" aria-hidden /><input ref={user} id="u" name="username" autoComplete="username" required defaultValue={state?.username ?? ""} /></div>
          <label htmlFor="p">password</label>
          <div className="lgn-iw"><i className="ti ti-lock" aria-hidden /><PasswordInput ref={pw} id="p" name="password" autoComplete="current-password" required placeholder="••••••••••" className="" wrap="pw-in" /></div>
          <label className="lgn-tick">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><s aria-hidden />
            <span>Remember my sign-in details<small>Your username stays on this device; your browser offers to keep the password in its own vault, so it fills in wherever you&apos;re signed into it.</small></span>
          </label>
          {err && <p className="lgn-err" role="alert">{err}</p>}
          <button className="lgn-go" disabled={pending}><i className="ti ti-login-2" aria-hidden />{pending ? "signing in…" : "sign in"}</button>
          <details className="lgn-forgot"><summary>forgot password?</summary><p>The password saved as <b>ADMIN_PASSWORD</b> in your Vercel project settings always works as a recovery key. Use it to sign in, then set a new password in Settings.</p></details>
        </form>
      )}
    </div>
  );
}
