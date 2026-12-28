"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { vlDelete, vlList, vlStar } from "@/app/visitorActions";
import { clockIn, dayIn, dur, shortId, srcCap, whoIs, type VFilter, type VList, type VlogSettings, type VRow } from "@/lib/visits";
import { agOne } from "@/app/termsActions";
import { Avatar, binNote, Clock, Day, HereNow, I, Name, Town, useEvery, You, type Cx } from "./parts";

type Col = "dev" | "ip" | "last" | "time" | "did" | "first" | "from" | "ag";
const COLS: [Col, string][] = [["dev", "Device"], ["ip", "Place and IP"], ["last", "Last visit"], ["time", "Time spent"], ["did", "What they did"], ["ag", "Agreed"], ["first", "First seen"], ["from", "Came from"]];
const COLS0: Record<Col, boolean> = { dev: true, ip: true, last: true, time: true, did: true, ag: true, first: false, from: false };
const FILTERS: [VFilter, string][] = [["all", "Everyone"], ["now", "Here now"], ["star", "Starred"], ["new", "New"], ["back", "Came back"], ["phone", "Phone"], ["pc", "Computer"], ["loc", "Shared location"], ["noloc", "Didn't share location"], ["read", "Read the rules"], ["me", "You"]];
const KEEP = "lc_vlg_cols";
const allowed = (c: Col, cfg: VlogSettings) => (c !== "dev" || cfg.device) && (c !== "ip" || cfg.ip);

/** what they did, as small marks with a number */
function Did({ v, cfg }: { v: VRow; cfg: VlogSettings }) {
  const m = [
    v.r > 0 && (["heart", v.r, "Reactions and votes"] as const), v.c > 0 && (["message", v.c, "Comments and messages"] as const),
    cfg.clicks && v.d > 0 && (["file-text", v.d, "Résumé and links opened"] as const), cfg.loc && v.loc && (["map-pin", 0, "Shared their exact location"] as const),
    cfg.replay && v.rep && (["player-play", 0, "Has a replay"] as const),
  ].filter((x) => !!x);
  return m.length ? <div className="vlg-did">{m.map(([i, n, t]) => <span key={i} title={t} aria-label={n ? `${t}: ${n}` : t}><I n={i} />{n || ""}</span>)}</div> : <small>Just looked around</small>;
}

export default function VisitorList({ cx, on }: { cx: Cx; on: boolean }) {
  const { cfg, tz, go, ask, say, rev, bump } = cx;
  const [q, setQ] = useState(""), [f, setF] = useState<VFilter>("all"), [limit, setLimit] = useState(50);
  const [data, setData] = useState<VList | null>(null), [bad, setBad] = useState(false), [sel, setSel] = useState<string[]>([]);
  const [cols, setCols] = useState(COLS0), [pop, setPop] = useState(false), [busy, setBusy] = useState(false), [pdfing, setPdfing] = useState("");
  const turn = useRef(0), popBox = useRef<HTMLDivElement>(null);
  const load = useCallback(() => {
    const t = ++turn.current;
    vlList({ q: cfg.find ? q : "", f: cfg.find ? f : "all", limit }).then((d) => { if (t === turn.current) { setData(d); setBad(false); } }).catch(() => { if (t === turn.current) setBad(true); });
  }, [q, f, limit, cfg.find]);
  useEffect(() => { if (!on) return; const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, on, rev, q]);
  useEvery(10_000, on, load);
  useEffect(() => { try { const k = JSON.parse(localStorage.getItem(KEEP) || "null") as Record<Col, boolean> | null; if (k) setCols({ ...COLS0, ...k }); } catch { /* the usual columns */ } }, []);
  useEffect(() => {
    if (!pop) return;
    const out = (e: PointerEvent) => { if (!popBox.current?.contains(e.target as Node)) setPop(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setPop(false); } };
    addEventListener("pointerdown", out); addEventListener("keydown", esc, true);
    return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc, true); };
  }, [pop]);

  const shown = COLS.filter(([c]) => cols[c] && allowed(c, cfg)), rows = data?.rows ?? [];
  const cell: Record<Col, (v: VRow) => React.ReactNode> = {
    dev: (v) => <><b>{v.device.model || "Unknown device"}</b><small>{[v.device.os, v.device.br].filter(Boolean).join(", ")}</small></>,
    ip: (v) => <Town v={v} />,
    last: (v) => (v.now ? <HereNow v={v} /> : <><b><Day at={v.last} tz={tz} /></b><small><Clock at={v.last} tz={tz} /></small></>),
    time: (v) => <><b>{dur(v.secs)}</b><small>{v.n} visit{v.n === 1 ? "" : "s"}</small></>,
    did: (v) => <Did v={v} cfg={cfg} />,
    ag: (v) => (v.ag ? <><b><Day at={v.ag.at} tz={tz} /></b><small>{v.ag.read ? "read it all" : "skipped"}, {dur(v.ag.secs)}</small><button type="button" className="b-out b-sm vlg-pdf" disabled={!!pdfing} aria-label={`${whoIs(v)}'s agreement as a PDF`} onClick={() => void paper(v)}><I n="file-download" />{pdfing === v.id ? "Making…" : "PDF"}</button></> : <small>not yet</small>),
    first: (v) => <><b><Day at={v.first} tz={tz} /></b><small>first seen, <Clock at={v.first} tz={tz} /></small></>,
    from: (v) => <><b>{srcCap(v.src) || "Unknown"}</b><small>came from</small></>,
  };
  const paper = async (v: VRow) => {
    setPdfing(v.id);
    try { const a = v.ag && await agOne(v.ag.id); if (a) await (await import("../../agreementPdf")).agreementPdf([a]); else say("That agreement isn't kept any more"); } catch { say("The PDF couldn't be made. Try again."); }
    setPdfing("");
  };
  const del = (what: { ids: string[] } | "all") => {
    const n = what === "all" ? 0 : what.ids.length;
    ask({
      h: what === "all" ? "Delete the whole visitor log?" : `Delete ${n} visitor${n === 1 ? "" : "s"}?`,
      p: (what === "all" ? "Every visitor, visit, note, location and replay. Recording carries on from now." : "All their visits, notes and replays go with them.") + (rows.some((v) => v.ag) ? " Whoever comes back goes through the Terms box again." : "") + binNote(cx.bin),
      yes: what === "all" ? "Yes, delete everything" : "Yes, delete",
      tick: rows.some((v) => v.ag && (what === "all" || what.ids.includes(v.id))) ? "Also delete the agreements they gave. Without them you have no proof they agreed." : undefined,
      run: async (papers) => { const r = await vlDelete(what, papers).catch(() => ({ ok: false as const, error: "That didn't work. Check your connection and try again." })); if (r.ok) { setSel([]); say(what === "all" ? "The log is empty" : "Deleted", r.bin); bump(); } else say(r.error); },
    });
  };
  const star = async () => { const r = await vlStar(sel, true).catch(() => null); say(r?.ok ? "Starred" : "That didn't work. Try again."); setSel([]); bump(); };
  const setCol = (c: Col, v: boolean) => { const n = { ...cols, [c]: v }; setCols(n); try { localStorage.setItem(KEEP, JSON.stringify(n)); } catch { /* */ } };

  /** visitors.csv, for Excel: the visitors being looked at, with every column that's on */
  const download = async () => {
    setBusy(true);
    try {
      const all = (await vlList({ q, f, limit: 5000 })).rows, cs = shown.filter(([c]) => c !== "did");
      const when = (t: string) => `${dayIn(t, tz)} ${clockIn(t, tz)}`;
      const val: Record<string, (v: VRow) => string> = {
        dev: (v) => [v.device.model, v.device.code && `(${v.device.code})`, v.device.os, v.device.br].filter(Boolean).join(" "), ip: (v) => [v.city && v.sure === "guess" ? `${v.city} (a guess)` : v.city, v.country, v.ip].filter(Boolean).join(", "),
        last: (v) => when(v.last), time: (v) => dur(v.secs), first: (v) => when(v.first), from: (v) => v.src, ag: (v) => (v.ag ? `${when(v.ag.at)}, ${v.ag.read ? "read it all" : "skipped"}` : "not yet"),
      };
      const head = ["Visitor", "Given name", "ID", ...cs.map((c) => c[1]), "Visits", "Reactions", "Comments and messages"];
      // a name someone typed must not run as a formula in Excel
      const safe = (s: string | number) => `"${String(s).replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`;
      const text = [head, ...all.map((v) => [cfg.names ? v.name : "", cfg.names ? v.funny : "", v.id, ...cs.map(([c]) => val[c](v)), v.n, v.r, v.c])].map((r) => r.map(safe).join(",")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" })); a.download = "visitors.csv"; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      say(`Downloaded ${all.length} visitor${all.length === 1 ? "" : "s"}`);
    } catch { say("The download didn't work. Try again."); }
    setBusy(false);
  };

  return (
    <div hidden={!on}>
      <p className="vlg-lead">{data ? <><b>{data.now}</b> here now. </> : ""}Press anyone to see everything they did.</p>
      {cfg.find && (<>
        <div className="vlg-row">
          <label className="vlg-find"><I n="search" /><input className="inp" type="search" placeholder="Name, phone, city, IP, what they opened…" aria-label="Search visitors" value={q} onChange={(e) => { setQ(e.target.value); setLimit(50); }} /></label>
          <div className="vlg-pop" ref={popBox}>
            <button type="button" className="b-out" aria-expanded={pop} onClick={() => setPop((x) => !x)}><I n="columns-3" />Columns</button>
            {pop && <div>{COLS.filter(([c]) => allowed(c, cfg)).map(([c, l]) => <label key={c}><input type="checkbox" checked={cols[c]} onChange={(e) => setCol(c, e.target.checked)} />{l}</label>)}</div>}
          </div>
          <button type="button" className="b-out" disabled={busy || !rows.length} onClick={download}><I n="download" />{busy ? "Preparing…" : "Download"}</button>
        </div>
        <div className="vlg-chips">{FILTERS.filter(([k]) => (k !== "star" || cfg.names) && ((k !== "loc" && k !== "noloc") || cfg.loc) && ((k !== "noloc" && k !== "read") || (data?.counts[k] ?? 0) > 0 || f === k) && (k !== "me" || (data?.counts.me ?? 0) > 0) && ((k !== "phone" && k !== "pc") || cfg.device)).map(([k, l]) => (
          <button key={k} type="button" className={f === k ? "on" : ""} aria-pressed={f === k} onClick={() => { setF(k); setLimit(50); setSel([]); }}>{l} <small>{data?.counts[k] ?? ""}</small></button>
        ))}</div>
      </>)}
      <div className="c vlg-list">
        {sel.length > 0 && <div className="vlg-bulk"><span>{sel.length} selected</span>{cfg.names && <button type="button" className="b-out b-sm" onClick={star}><I n="star" />Star</button>}<button type="button" className="b-danger b-sm" onClick={() => del({ ids: sel })}><I n="trash" />Delete</button><button type="button" className="b-out b-sm" onClick={() => setSel([])}>Clear</button></div>}
        {bad ? <p className="vlg-none">The list couldn&apos;t be loaded. <button type="button" className="b-out b-sm" onClick={load}>Try again</button></p>
          : !data ? <p className="vlg-none">Loading…</p>
          : !rows.length ? <p className="vlg-none">{q || f !== "all" ? "Nobody matches that." : "Nobody yet. The next visitor shows up here by themselves."}</p> : (
          <table>
            <thead><tr><th className="t-sel"><span className="vlg-sr">Select</span></th><th>Visitor</th>{shown.map(([c, l]) => <th key={c}>{l}</th>)}</tr></thead>
            <tbody>{rows.map((v) => (
              <tr key={v.id} className={`${v.me ? "vlg-mine" : ""}${sel.includes(v.id) ? " sel" : ""}`} onClick={(e) => { if (!(e.target as Element).closest("button,input,.t-sel")) go(v.id); }}>
                <td className="t-sel"><input type="checkbox" aria-label={`Select ${whoIs(v)}`} checked={sel.includes(v.id)} onChange={(e) => setSel(e.target.checked ? [...sel, v.id] : sel.filter((x) => x !== v.id))} /></td>
                <td className="t-name"><div className="vlg-who">{cfg.names && <Avatar v={v} />}<div><button type="button" onClick={() => go(v.id)}><Name v={v} cfg={cfg} /></button><You v={v} />{cfg.names && v.star && <span className="vlg-star" title="Starred"><I n="star-filled" /></span>}<small>{cfg.names && v.name ? `${shortId(v.id)}${v.funny && v.funny !== v.name ? ` · was ${v.funny}` : ""}` : v.n === 1 ? "first visit" : `came ${v.n} times`}</small></div></div></td>
                {shown.map(([c]) => <td key={c} className={`t-${c}`}>{cell[c](v)}</td>)}
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      {data && data.total > rows.length && <div className="vlg-more"><button type="button" className="b-out" onClick={() => setLimit((n) => n + 50)}><I n="chevron-down" />Show more ({data.total - rows.length} left)</button></div>}
      <div className="vlg-foot"><span>Nothing is deleted unless you delete it.{(data?.no ?? 0) > 0 && ` ${data?.no} ${data?.no === 1 ? "person" : "people"} pressed Reject. Only the number is kept.`}</span>{(data?.counts.all ?? 0) > 0 && <button type="button" className="b-danger b-sm" onClick={() => del("all")}><I n="trash" />Delete everything</button>}</div>
    </div>
  );
}
