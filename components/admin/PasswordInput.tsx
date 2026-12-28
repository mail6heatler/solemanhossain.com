"use client";
import { useState } from "react";

/** a password box with an eye button that shows what's typed, and hides it again. `ref` reaches the box itself (the sign-in page focuses it). */
export default function PasswordInput({ className = "inp", wrap = "pw-wrap", ref, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { wrap?: string; ref?: React.Ref<HTMLInputElement> }) {
  const [show, setShow] = useState(false);
  return (
    <span className={wrap}>
      <input {...props} ref={ref} className={className} type={show ? "text" : "password"} />
      <button type="button" className="pw-eye" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} title={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)}>
        <i className={`ti ti-${show ? "eye-off" : "eye"}`} aria-hidden />
      </button>
    </span>
  );
}
