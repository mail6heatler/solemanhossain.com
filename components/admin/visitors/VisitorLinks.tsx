"use client";
import { useCallback, useEffect, useState } from "react";
import { vlDropLink, vlLinks, vlMakeLink } from "@/app/visitorActions";
import type { VLinks } from "@/lib/visits";
import { VLOG_MAX, whoIs } from "@/lib/visits";
import { binNote, Clock, Day, I, useEvery, type Cx } from "./parts";

/** Personal links: one for each person, job or post. Opening it goes to the site as usual, and that visit says whose link it was. */
export default function VisitorLinks({ cx }: { cx: Cx }) {
  const { cfg, tz, host, go, ask, say, rev, bump } = cx;
  const [d, setD] = useState<VLinks | null>(null), [bad, setBad] = useState(false), [name, setName] = useState(""), [dest, setDest] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => { vlLinks().then((x) => { setD(x); setBad(false); }).catch(() => setBad(true)); }, []);
  useEffect(load, [load, rev]);
  useEvery(20_000, true, load);
  const url = (slug: string) => `${host.startsWith("localhost") ? "http" : "https"}://${host}/${slug}`;
  const copy = async (slug: string) => { try { await navigator.clipboard.writeText(url(slug)); say("Link copied"); } catch { say(url(slug)); } };
  const make = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!name.trim()) { setErr("Write who or what it's for first."); return; }
    setBusy(true);
    const r = await vlMakeLink(name, dest).catch(() => ({ ok: false as const, error: "That didn't work. Check your connection and try again." }));
    setBusy(false);
    if (!r.ok) { setErr(r.error); return; }
    setName(""); bump(); void copy(r.slug);
  };
  const drop = (l: VLinks["links"][number]) => ask({
    h: `Delete the link for ${l.name}?`, p: "Anyone who opens it later sees “not found”. Visits already recorded stay." + binNote(cx.bin), yes: "Yes, delete",
    run: async () => { const r = await vlDropLink(l.slug).catch(() => null); if (r?.ok) { say("Link deleted", r.bin); bump(); } else say("That didn't work. Try again."); },
  });
  return (<>
    <p className="vlg-lead">Give each person their own link. When it&apos;s opened, the visit shows whose link it was.</p>
    <form className="c vlg-make" onSubmit={make}>
      <div><label htmlFor="vlg-ln">Who or what is it for?</label><input id="vlg-ln" className="inp" maxLength={VLOG_MAX.name} placeholder="Rafi, a job, a Facebook post…" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div><label htmlFor="vlg-lt">Opens at</label><select id="vlg-lt" className="inp" value={dest} onChange={(e) => setDest(e.target.value)}><option value="">Homepage</option>{d?.places.map((p) => <option key={p.slug} value={p.slug}>{p.label}</option>)}</select></div>
      <button className="b-mint" disabled={busy}><I n="plus" />{busy ? "Making…" : "Make link"}</button>
      {err && <p className="err" role="alert">{err}</p>}
    </form>
    {bad && !d ? <p className="vlg-none">The links couldn&apos;t be loaded. <button type="button" className="b-out b-sm" onClick={load}>Try again</button></p> : !d ? <p className="vlg-none">Loading…</p>
      : !d.links.length ? <p className="vlg-none">No links yet. Make the first one above.</p> : d.links.map((l) => (
      <div key={l.slug} className="c vlg-link">
        <div><h3>{l.name}</h3><small>{host}/{l.slug} · opens {l.place}</small>
          {l.who.length > 0 && <p>Opened by {l.who.map((w, i) => <span key={w.id}>{i > 0 && ", "}<button type="button" onClick={() => go(w.id)}>{whoIs({ id: w.id, name: cfg.names ? w.name : "" })}</button></span>)}{l.people > l.who.length && ` and ${l.people - l.who.length} more`}</p>}</div>
        <span className={`vlg-pill${l.n ? " on" : ""}`}>{l.n ? <span>Opened {l.n} time{l.n === 1 ? "" : "s"}{l.last && <>, last <Day mid at={l.last} tz={tz} /> at <Clock at={l.last} tz={tz} /></>}</span> : "Not opened yet"}</span>
        <div className="vlg-row"><button type="button" className="b-out b-sm" onClick={() => copy(l.slug)}><I n="copy" />Copy</button><button type="button" className="b-danger b-sm" aria-label={`Delete the link for ${l.name}`} title="Delete" onClick={() => drop(l)}><I n="trash" /></button></div>
      </div>
    ))}
    <p className="vlg-foot"><span>If someone forwards their link, other people&apos;s visits show the same name.</span></p>
  </>);
}
