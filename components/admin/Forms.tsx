"use client";
import { useActionState } from "react";
import { changePassword } from "@/app/actions";
import PasswordInput from "./PasswordInput";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="f">
      <div className="f3">
        <div className="fl"><label htmlFor="pw-cur">Current password</label><PasswordInput id="pw-cur" name="current" required autoComplete="current-password" /></div>
        <div className="fl"><label htmlFor="pw-new">New password</label><PasswordInput id="pw-new" name="next" required minLength={8} autoComplete="new-password" /></div>
        <div className="fl"><label htmlFor="pw-rep">Repeat new password</label><PasswordInput id="pw-rep" name="confirm" required minLength={8} autoComplete="new-password" /></div>
      </div>
      {state?.error && <div className="err">{state.error}</div>}
      {state?.ok && <div style={{ color: "var(--icon)", fontSize: 12.5 }}>✓ {state.ok}</div>}
      <div><button className="b-dark" disabled={pending}><i className="ti ti-key" />{pending ? "Saving…" : "Change password"}</button></div>
    </form>
  );
}
