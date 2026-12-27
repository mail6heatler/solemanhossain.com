"use client";
import { useEffect, useState } from "react";
import type { Agreement } from "@/lib/terms";

/** the visitor's own copy of what they agreed to (the Terms box), as a PDF. Only the browser that agreed can fetch it. */
export async function keepCopy(): Promise<string> {
  try {
    const { copy } = await fetch("/api/terms?copy").then((r) => r.json() as Promise<{ copy: Agreement | null }>);
    if (!copy) return "There's no copy kept for this browser.";
    await (await import("../agreementPdf")).agreementPdf([copy]);
    return "Saved to your downloads.";
  } catch { return "That didn't work. Try again."; }
}

/** beside the footer's location button, for a browser that has agreed */
export default function MyAgreement() {
  const [on, setOn] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  useEffect(() => {
    const look = () => { try { setOn(!!localStorage.getItem("lc_terms")); } catch { /* */ } };
    look();
    addEventListener("lc-name", look); // they just agreed
    return () => removeEventListener("lc-name", look);
  }, []);
  if (!on) return null;
  return (
    <span className="vl-loc">
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); setNote(await keepCopy()); setBusy(false); }}><i className="ti ti-file-text" aria-hidden="true" />{busy ? "Making the PDF…" : "My agreement"}</button>
      <span role="status">{note}</span>
    </span>
  );
}
