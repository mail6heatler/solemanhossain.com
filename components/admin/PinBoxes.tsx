"use client";
import { useEffect, useRef, useState } from "react";
import { PIN_LENGTH } from "@/lib/ops";

/**
 * The PIN, one box per digit like a one-time code (2026-12-29, the owner's ask; app/pinBoxes.css). A digit shows for a moment and becomes a dot, so
 * nobody beside the owner reads it; the next box lights up by itself, and `onFull` runs with the last one (the sign-in page signs in then).
 *
 * The boxes are only a picture: over them lies **one** real text box, so the phone's number pad, Backspace, pasting and screen readers work as anywhere.
 * It's no `type="password"` for the same reason as PasswordInput.tsx: browsers must not offer to save it.
 */
export default function PinBoxes({ id, name, label, reset, bad, busy, onFull, onChange, ref }: {
  id: string; name?: string; /** for screen readers, when no <label> points at it */ label?: string; /** the boxes are emptied when this changes */ reset?: unknown;
  /** the last one was wrong: red until typing starts again */ bad?: boolean; /** being checked: nothing more can be typed */ busy?: boolean;
  onFull?: () => void; onChange?: (pin: string) => void; ref?: React.RefObject<HTMLInputElement | null>;
}) {
  const own = useRef<HTMLInputElement>(null), box = ref ?? own, last = useRef(""), hide = useRef(0);
  const [v, setV] = useState(""), [shown, setShown] = useState(-1), [on, setOn] = useState(false);
  const put = (d: string) => { last.current = d; setV(d); onChange?.(d); };
  const take = () => {
    const el = box.current;
    if (!el) return;
    const was = last.current;
    if (busy) { el.value = was; return; }
    // digits of a Bangla keyboard count too
    const d = el.value.replace(/[\u09e6-\u09ef]/g, (c) => String(c.charCodeAt(0) - 0x9e6)).replace(/\D/g, "").slice(0, PIN_LENGTH);
    el.value = d;
    if (d === was) return;
    window.clearTimeout(hide.current);
    setShown(d.length === was.length + 1 ? d.length - 1 : -1);
    hide.current = window.setTimeout(() => setShown(-1), 650);
    put(d);
    if (d.length === PIN_LENGTH && onFull) window.setTimeout(onFull, 140); // the last box is seen filling first
  };
  // digits typed before the page had woken up, and a new try
  useEffect(() => { if (box.current?.value) take(); return () => window.clearTimeout(hide.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (box.current) box.current.value = ""; setShown(-1); put(""); }, [reset]); // eslint-disable-line react-hooks/exhaustive-deps
  /** typing always goes on at the end */
  const end = () => { const el = box.current; if (el && (el.selectionStart !== el.value.length || el.selectionEnd !== el.value.length)) el.setSelectionRange(el.value.length, el.value.length); };
  const no = (e: React.ClipboardEvent) => e.preventDefault();
  return (
    <div className={`pnb${on ? " on" : ""}${bad && !v ? " bad" : ""}${busy ? " busy" : ""}`}>
      <input ref={box} id={id} name={name} aria-label={label} type="text" inputMode="numeric" pattern={`[0-9]{${PIN_LENGTH}}`} maxLength={PIN_LENGTH} required title={`${PIN_LENGTH} digits`}
        onInput={take} onSelect={end} onFocus={() => { setOn(true); end(); }} onBlur={() => setOn(false)} onCopy={no} onCut={no}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-1p-ignore="" data-lpignore="true" data-bwignore="" />
      {Array.from({ length: PIN_LENGTH }, (_, i) => <i key={i} className={i < v.length ? (i === shown ? "digit" : "dot") : i === v.length ? "next" : ""} aria-hidden="true">{i === shown && i < v.length ? v[i] : ""}</i>)}
    </div>
  );
}
