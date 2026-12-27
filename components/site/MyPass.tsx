"use client";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { askName } from "./askName";

type Box = ComponentType<{ pass: { name: string; funny: string; av: string }; names: string[]; onClose: (said: string) => void }>;
type Got = { pass: { name: string; funny: string; av: string } | null; names?: string[] };

/**
 * "My pass" beside the footer's other small buttons, for a browser that came in through the Terms box: changes the name and avatar others see.
 * The pencils beside a name open it too (`rename` in askName.ts, the event `lc-mypass`). The box itself is a separate download (PassBox.tsx).
 */
export default function MyPass() {
  const [on, setOn] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const [box, setBox] = useState<{ Box: Box; got: Got } | null>(null), wait = useRef(false);
  const open = useCallback(async () => {
    if (wait.current) return;
    wait.current = true; setBusy(true); setNote("");
    try {
      const [got, m] = await Promise.all([fetch("/api/terms?pass").then((r) => r.json() as Promise<Got>), import("./PassBox")]);
      if (got.pass) setBox({ Box: m.default, got }); else void askName(); // no pass is kept for this browser: only its name can be changed
    } catch { setNote("That didn't work. Try again."); }
    wait.current = false; setBusy(false);
  }, []);
  useEffect(() => {
    const look = () => { try { setOn(!!localStorage.getItem("lc_terms")); } catch { /* */ } };
    look();
    addEventListener("lc-name", look); // they just agreed
    addEventListener("lc-mypass", open);
    return () => { removeEventListener("lc-name", look); removeEventListener("lc-mypass", open); };
  }, [open]);
  return (<>
    {on && (
      <span className="vl-loc">
        <button type="button" disabled={busy} onClick={open}><i className="ti ti-id-badge" aria-hidden="true" />{busy ? "Opening…" : "My pass"}</button>
        <span role="status">{note}</span>
      </span>
    )}
    {box && <box.Box pass={box.got.pass!} names={box.got.names ?? []} onClose={(said) => { setBox(null); if (said) setNote(said); }} />}
  </>);
}
