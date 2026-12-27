"use client";
import { useEffect, useState } from "react";

/**
 * The footer's location button (Settings → Visitors → Exact location). Nothing is asked until it's pressed; then the visitor's own browser asks
 * whether to allow it, and only a yes sends the place to the owner's visitor log.
 */
export default function ShareLocation({ label }: { label: string }) {
  const [st, setSt] = useState<"" | "ask" | "yes" | "no" | "off" | "bad" | "own">("");
  useEffect(() => {
    const look = () => { try { if (sessionStorage.getItem("lc_place")) setSt("yes"); } catch { /* */ } };
    look();
    addEventListener("lc-place", look); // shared from the Terms box
    return () => removeEventListener("lc-place", look);
  }, []);
  const ask = () => {
    if (!("geolocation" in navigator)) { setSt("off"); return; }
    setSt("ask");
    navigator.geolocation.getCurrentPosition(async (p) => {
      const r = await fetch("/api/visit/place", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }) }).then((x) => x.json() as Promise<{ ok?: boolean; own?: boolean }>).catch(() => null);
      if (r?.ok) { setSt("yes"); try { sessionStorage.setItem("lc_place", "1"); } catch { /* */ } } else setSt(r?.own ? "own" : "bad");
    }, (e) => setSt(e.code === e.PERMISSION_DENIED ? "no" : "off"), { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 });
  };
  const text = st === "ask" ? "Your browser is asking…" : st === "yes" ? "Shared, thank you" : label;
  const note = st === "no" ? "Not shared. Your browser didn't allow it." : st === "off" ? "Your browser couldn't find where you are." : st === "bad" ? "That didn't reach the site. Try again." : st === "own" ? "This is your own browser, so it isn't saved." : "";
  return (
    <span className="vl-loc">
      <button type="button" onClick={ask} disabled={st === "ask" || st === "yes"}><i className={`ti ti-${st === "yes" ? "check" : "map-pin"}`} aria-hidden="true" />{text}</button>
      <span role="status">{note}</span>
    </span>
  );
}
