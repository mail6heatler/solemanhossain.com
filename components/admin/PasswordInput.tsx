"use client";
import { useEffect, useState } from "react";

/**
 * A password box with an eye button that shows what's typed, and hides it again. `ref` reaches the box itself (the sign-in page focuses it).
 *
 * **Browsers must not offer to save what's typed here (2026-12-29, the owner: Chrome kept the password in their Google account, so it filled in
 * wherever that Gmail was signed in).** They ignore `autocomplete="off"` on `type="password"`, so this is a plain text box whose letters are drawn as
 * dots (`.pw-mask`): no browser takes it for a password. Being plain text, it also has to say no to form history, spell-check (some send the
 * words away), capitals and copying. A browser that can't draw the dots gets the usual password box.
 */
export default function PasswordInput({ className = "inp", wrap = "pw-wrap", ref, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete"> & { wrap?: string; ref?: React.Ref<HTMLInputElement> }) {
  const [show, setShow] = useState(false), [dots, setDots] = useState(true);
  useEffect(() => { setDots(CSS.supports("-webkit-text-security", "disc")); }, []);
  const hold = (e: React.ClipboardEvent) => { if (!show) e.preventDefault(); };
  return (
    <span className={wrap}>
      <input {...props} ref={ref} className={`${className}${show ? "" : " pw-mask"}`} type={show || dots ? "text" : "password"} onCopy={hold} onCut={hold}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-1p-ignore="" data-lpignore="true" data-bwignore="" />
      <button type="button" className="pw-eye" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} title={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)}>
        <i className={`ti ti-${show ? "eye-off" : "eye"}`} aria-hidden />
      </button>
    </span>
  );
}
