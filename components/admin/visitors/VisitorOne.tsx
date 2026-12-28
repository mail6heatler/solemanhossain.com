"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { vlDelete, vlForget, vlMerge, vlMine, vlName, vlNote, vlOne, vlSplit, vlStar } from "@/app/visitorActions";
import { dur, shortId, srcSay, VLOG_MAX, whoIs, type VFull, type VVisit } from "@/lib/visits";
import { agDrop, agOne } from "@/app/termsActions";
import MergeBox from "./MergeBox";
import ReplayBox from "./ReplayBox";
import { Avatar, Bars, binNote, Clock, Day, I, useEvery, You, type Cx } from "./parts";

/** a visit as a list of steps: when, where or what, and how long */
function Steps({ v, cx }: { v: VVisit; cx: Cx }) {
  const list = v.steps.filter((s) => (cx.cfg.clicks || (s.kind !== "d" && s.kind !== "l")) && (cx.cfg.loc || s.kind !== "g"));
  const max = Math.max(1, ...list.map((s) => s.secs));
  if (!list.length) return <p className="vlg-none">They left before anything could be noted.</p>;
  return (
    <ol className="vlg-steps">{list.map((s, i) => {
      const place = s.kind === "s" || s.kind === "o";
      return <li key={i}><time dateTime={s.at}><Clock at={s.at} tz={cx.tz} /></time><I n={s.icon} /><span>{s.label}</span><div>{place && <i style={{ width: `${Math.max(1, (s.secs / max) * 100)}%` }} />}</div><b>{place ? dur(s.secs) : ""}</b></li>;
    })}</ol>
  );
}

export default function VisitorOne({ id, cx }: { id: string; cx: Cx }) {
  const { cfg, tz, go, ask, say, rev, bump } = cx;
  const [v, setV] = useState<VFull | null | undefined>(undefined), [bad, setBad] = useState(false), [limit, setLimit] = useState(30);
  const [note, setNote] = useState<string | null>(null), [naming, setNaming] = useState(false), [merging, setMerging] = useState(false), [film, setFilm] = useState(""), [making, setMaking] = useState(false);
  const load = useCallback(() => { vlOne(id, limit).then((x) => { setV(x); setBad(false); }).catch(() => setBad(true)); }, [id, limit]);
  useEffect(load, [load, rev]);
  useEvery(v?.now ? 8000 : 25_000, true, load);
  const Back = <button type="button" className="b-out b-sm vlg-back" onClick={() => go("list")}><I n="arrow-left" />All visitors</button>;
  if (v === undefined) return <>{Back}<p className="vlg-none">{bad ? "This couldn't be loaded. It tries again by itself." : "Loading…"}</p></>;
  if (v === null) return <>{Back}<p className="vlg-none">This visitor isn&apos;t in the log any more.</p></>;

  const who = whoIs({ id: v.id, name: cfg.names ? v.name : "" });
  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => { const r = await fn().catch(() => ({ ok: false, error: "That didn't work. Check your connection and try again." })); say(r.ok ? done : r.error ?? "That didn't work."); if (r.ok) bump(); return r.ok; };
  const remove = (visit?: VVisit) => ask({
    h: visit ? "Delete this visit?" : `Delete ${who}?`, yes: "Yes, delete",
    p: (visit ? (v.n === 1 ? "It's their only visit, so the visitor goes too." : "Only this one visit goes. The visitor stays.") : "All their visits, your note and their replays go with them.") + (v.ag && (!visit || v.n === 1) ? " If they come back, they go through the Terms box again." : "") + binNote(cx.bin),
    tick: v.ag && (!visit || v.n === 1) ? "Also delete their agreement. Without it you have no proof they agreed." : undefined,
    run: async (papers) => {
      const r = await vlDelete(visit ? { visit: visit.id } : { ids: [v.id] }, papers).catch(() => ({ ok: false as const, error: "That didn't work. Check your connection and try again." }));
      if (!r.ok) return say(r.error);
      say(visit ? "Visit deleted" : "Deleted", r.bin); bump();
      if (!visit || r.gone) go("list", true);
    },
  });
  const mine = () => (v.me ? act(() => vlMine(v.id, false), "A visitor again, counted like anyone") : ask({
    h: "Is this one of your own browsers?", p: "It stays in the log, tagged You and shaded, and is left out of your visitor counts and charts from now on. The You filter shows only your own, and you can take this back any time.", yes: "Yes, it's me",
    run: async () => { await act(() => vlMine(v.id, true), "Tagged You, and out of the charts"); },
  }));

  const paper = async () => {
    setMaking(true);
    try { const a = v.ag && await agOne(v.ag.id); if (a) await (await import("../../agreementPdf")).agreementPdf([a]); else say("That agreement isn't kept any more"); } catch { say("The PDF couldn't be made. Try again."); }
    setMaking(false);
  };
  const dropPaper = () => ask({ h: `Delete ${who}'s agreement?`, p: `This is your proof that they agreed. Their visits stay.${binNote(cx.bin)}`, yes: "Yes, delete", run: async () => { const r = v.ag && await agDrop(v.ag.id).catch(() => null); say(r ? "Agreement deleted" : "That didn't work. Try again.", r ? r.bin : null); bump(); } });

  const per = new Map<string, number>();
  for (const z of v.visits) for (const s of z.steps) if (s.sec) per.set(s.sec, (per.get(s.sec) ?? 0) + s.secs);
  const times = [...per].map(([name, n]) => ({ name, n })).filter((x) => x.n >= 1).sort((a, b) => b.n - a.n);
  const d = v.device;
  const facts: [string, React.ReactNode][] = [
    ...(cfg.device ? ([["Device", `${d.model || "Unknown"}${d.code ? ` (${d.code})` : ""}`], ["System", d.os || "Unknown"], ["Browser", d.br || "Unknown"], ["Screen", d.scr || "Unknown"], ["Language", d.lang || "Unknown"]] as [string, string][]) : []),
    ...(cfg.ip ? ([["Place", v.city || v.country ? `${[v.city, v.country].filter(Boolean).join(", ")} ${v.sure === "shared" ? "(exact, they shared it)" : v.sure === "likely" ? "(likely, from someone on the same internet)" : "(a guess from their internet)"}` : "Unknown"], ["IP address", v.ip || "Not kept"]] as [string, string][]) : []),
    ["First seen", <><Day at={v.first} tz={tz} />, <Clock at={v.first} tz={tz} /></>], ["Visits", v.n], ["Time in total", dur(v.secs)], ...(cfg.names && v.funny ? ([["Name we gave them", v.funny]] as [string, string][]) : []), ["Full ID", v.id],
  ];
  const text = note ?? v.note;
  return (
    <div>
      {Back}
      <div className={`vlg-head${v.me ? " vlg-mine" : ""}`}>
        {cfg.names && <Avatar v={v} />}
        <div>
          <h2>{who}<You v={v} />{cfg.names && v.star && <span className="vlg-star" title="Starred"><I n="star-filled" /></span>}</h2>
          <p>{v.now ? <><i className="vlg-dot" />Here now{v.here && `, in ${v.here}`}</> : <>Last here <Day mid at={v.last} tz={tz} /> at <Clock at={v.last} tz={tz} /></>}{cfg.names && v.name ? ` · ${shortId(v.id)}` : ""}{v.me ? " · one of your own browsers, left out of the charts" : ""}</p>
        </div>
        <div className="vlg-row">
          {cfg.names && <button type="button" className="b-out b-sm" onClick={() => act(() => vlStar([v.id], !v.star), v.star ? "Star removed" : "Starred")}><I n={v.star ? "star-filled" : "star"} />{v.star ? "Starred" : "Star"}</button>}
          {cfg.names && <button type="button" className="b-out b-sm" onClick={() => setNaming(true)}><I n="pencil" />{v.name ? "Rename" : "Give a name"}</button>}
          {cfg.merge && <button type="button" className="b-out b-sm" onClick={() => setMerging(true)}><I n="arrows-join" />Merge</button>}
          <button type="button" className="b-out b-sm" onClick={mine}><I n="user-check" />{v.me ? "Not me" : "This is me"}</button>
          <button type="button" className="b-danger b-sm" onClick={() => remove()}><I n="trash" />Delete</button>
        </div>
      </div>
      <div className="c"><dl className="vlg-facts">{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></div>
      {v.ag && (
        <div className="c vlg-spot">
          <div><h3>Their agreement</h3><p>Agreed <Day mid at={v.ag.at} tz={tz} /> at <Clock at={v.ag.at} tz={tz} />. {v.ag.read ? "Scrolled through all the rules" : "Skipped to the end"}, {dur(v.ag.secs)}.</p><small>{v.ag.loc === "shared" ? "They allowed their location." : v.ag.loc === "no" ? "They didn't share their location." : v.ag.loc === "off" ? "Their device couldn't find their location." : "Their location wasn't answered."}</small></div>
          <div className="vlg-row"><button type="button" className="b-mint b-sm" disabled={making} onClick={paper}><I n="file-download" />{making ? "Making the PDF…" : "Download PDF"}</button>
            <button type="button" className="b-danger b-sm" aria-label="Delete this agreement" title="Delete this agreement" onClick={dropPaper}><I n="trash" /></button></div>
        </div>
      )}
      {cfg.loc && v.spot && (
        <div className="c vlg-spot">
          <div><h3>Their exact location</h3><p><b>{v.spot.lat}, {v.spot.lng}</b>, within about {v.spot.acc >= 1000 ? `${Math.round(v.spot.acc / 100) / 10} km` : `${Math.max(1, v.spot.acc)} m`}</p><small>They shared it <Day mid at={v.spot.at} tz={tz} /> at <Clock at={v.spot.at} tz={tz} />. Only you see it.</small></div>
          <div className="vlg-row"><a className="b-mint b-sm" href={`https://www.google.com/maps?q=${v.spot.lat},${v.spot.lng}`} target="_blank" rel="noopener noreferrer"><I n="map-pin" />Open in Google Maps</a>
            <button type="button" className="b-danger b-sm" aria-label="Delete this location" title="Delete this location" onClick={() => ask({ h: "Delete their location?", p: "Only the exact location goes. Their visits stay. It can't be brought back.", yes: "Yes, delete", run: async () => { await act(() => vlForget(v.id), "Location deleted"); } })}><I n="trash" /></button></div>
        </div>
      )}
      {cfg.merge && v.joined.length > 0 && (
        <div className="c vlg-joined"><h3>Joined into this visitor</h3>{v.joined.map((j) => (
          <div key={j.id} className="vlg-row"><span>{cfg.device ? j.label : shortId(j.id)} <small>{shortId(j.id)}</small></span><button type="button" className="b-out b-sm" onClick={() => act(() => vlSplit(j.id), "Separated again")}>Separate</button></div>
        ))}</div>
      )}
      {(cfg.names || (cfg.time && times.length > 0)) && (
        <div className="vlg-two">
          {cfg.time && times.length > 0 && <div className="c"><h3>They spent longest in {times[0].name}</h3><Bars rows={times} say={dur} /></div>}
          {cfg.names && (
            <div className="c vlg-notebox">
              <label htmlFor="vlg-note">Your note</label>
              <textarea id="vlg-note" className="inp" rows={4} maxLength={VLOG_MAX.text} placeholder="Only you see this" value={text} onChange={(e) => setNote(e.target.value)} />
              {text !== v.note && <div className="vlg-row"><span>Not saved yet</span><button type="button" className="b-out b-sm" onClick={() => setNote(null)}>Undo</button><button type="button" className="b-mint b-sm" onClick={async () => { if (await act(() => vlNote(v.id, text), "Note saved")) { setV({ ...v, note: text }); setNote(null); } }}><I n="device-floppy" />Save note</button></div>}
            </div>
          )}
        </div>
      )}
      <h3 className="vlg-sub">Every visit</h3>
      {v.visits.map((z) => (
        <div key={z.id} className="c vlg-visit">
          <div className="vlg-vh">
            <div><h4><span><Day at={z.at} tz={tz} />, <Clock at={z.at} tz={tz} /></span>{z.now && <span className="vlg-pill on"><i className="vlg-dot" />Now</span>}</h4>
              <small>stayed {dur(z.secs)} · came from {srcSay(z.src)}{cfg.device && z.dev && z.dev !== [d.model, d.br].filter(Boolean).join(", ") ? ` · on ${z.dev}` : ""}{cfg.ip && z.ip && z.ip !== v.ip ? ` · ${[z.place && z.sure === "guess" ? `${z.place} (a guess)` : z.place, z.ip].filter(Boolean).join(", ")}` : ""}</small></div>
            {cfg.replay && z.rep && <button type="button" className="b-mint b-sm" onClick={() => setFilm(z.id)}><I n="player-play" />Watch</button>}
            <button type="button" className="b-danger b-sm" aria-label="Delete this visit" title="Delete this visit" onClick={() => remove(z)}><I n="trash" /></button>
          </div>
          <Steps v={z} cx={cx} />
        </div>
      ))}
      {!v.visits.length && <p className="vlg-none">No visits kept for them.</p>}
      {v.more > 0 && <div className="vlg-more"><button type="button" className="b-out" onClick={() => setLimit((n) => n + 30)}><I n="chevron-down" />Older visits ({v.more})</button></div>}
      {film && <ReplayBox visit={film} who={who} tz={tz} done={() => setFilm("")} />}
      {merging && <MergeBox id={v.id} who={who} cx={cx} done={() => setMerging(false)} pick={(o) => act(() => vlMerge(v.id, o), "Merged into one visitor")} />}
      {naming && <NameBox now={v.ownName || v.typedName} typed={v.typedName} done={() => setNaming(false)} save={(n) => act(() => vlName(v.id, n), n ? "Saved" : "Name removed")} />}
    </div>
  );
}

function NameBox({ now, typed, done, save }: { now: string; typed: string; done: () => void; save: (n: string) => Promise<boolean> }) {
  const box = useRef<HTMLDialogElement>(null), [n, setN] = useState(now);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} className="info-dlg confirm-dlg" aria-label="Name this visitor" onClose={done} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <form className="confirm-in" onSubmit={async (e) => { e.preventDefault(); if (await save(n.trim())) box.current?.close(); }}>
        <b>Name this visitor</b><p>Only you see it.{typed && ` They called themselves “${typed}”.`}</p>
        <input className="inp" autoFocus maxLength={VLOG_MAX.name} aria-label="Name" value={n} onChange={(e) => setN(e.target.value)} />
        <div className="confirm-btns"><button type="button" className="b-out" onClick={() => box.current?.close()}>Cancel</button><button type="submit" className="b-mint"><i className="ti ti-check" />Save</button></div>
      </form>
    </dialog>
  );
}
