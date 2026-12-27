"use client";
import { useCallback, useEffect, useState } from "react";
import { vlCharts } from "@/app/visitorActions";
import { dur, srcCap, type VCharts } from "@/lib/visits";
import { Bars, I, useEvery, type Cx } from "./parts";

const SPANS: [number, string][] = [[7, "7 days"], [30, "30 days"], [90, "3 months"], [0, "All time"]];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], WEEK = [6, 0, 1, 2, 3, 4, 5]; // the week starts on Saturday in Bangladesh
const hr = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
/** with only a few visits a "busiest" anything is chance, so the title only says what the chart is */
const ENOUGH = 10;

function Card({ title, rows, none }: { title: string; rows: { name: string; n: number }[]; none: string }) {
  return <div className="c"><h3>{title}</h3>{rows.length ? <Bars rows={rows} say={String} /> : <p className="vlg-none">{none}</p>}</div>;
}

export default function VisitorCharts({ cx }: { cx: Cx }) {
  const { cfg, rev, tz } = cx;
  const [days, setDays] = useState(30), [d, setD] = useState<VCharts | null>(null), [bad, setBad] = useState(false);
  const load = useCallback(() => { vlCharts(days).then((x) => { setD(x); setBad(false); }).catch(() => setBad(true)); }, [days]);
  useEffect(load, [load, rev]);
  useEvery(60_000, true, load);
  const span = <div className="vlg-chips" role="group" aria-label="How far back">{SPANS.map(([n, l]) => <button key={n} type="button" className={days === n ? "on" : ""} aria-pressed={days === n} onClick={() => { setD(null); setDays(n); }}>{l}</button>)}</div>;
  if (bad && !d) return <>{span}<p className="vlg-none">The charts couldn&apos;t be loaded. <button type="button" className="b-out b-sm" onClick={load}>Try again</button></p></>;
  if (!d) return <>{span}<p className="vlg-none">Loading…</p></>;
  if (!d.visits) return <>{span}<p className="vlg-none">No visits in this time yet.</p></>;

  const enough = d.visits >= ENOUGH, city = tz.split("/").pop()?.replace(/_/g, " ") ?? tz;
  const maxT = Math.max(1, ...d.sections.map((s) => s.avg)), maxL = Math.max(1, ...d.sections.map((s) => s.left));
  const often = d.sections.filter((s) => s.n >= 3), most = [...(often.length ? often : d.sections)].sort((a, b) => b.avg - a.avg)[0], leave = [...d.sections].sort((a, b) => b.left - a.left)[0];
  // the three hours in a row with the most visits
  const three = d.hours.map((_, h) => d.hours[h] + d.hours[(h + 1) % 24] + d.hours[(h + 2) % 24]), at = three.indexOf(Math.max(...three)), maxH = Math.max(1, ...d.hours);
  const hot = (h: number) => enough && [at, (at + 1) % 24, (at + 2) % 24].includes(h);
  const bestDay = d.days.indexOf(Math.max(...d.days));
  return (<>
    {span}
    <p className="vlg-lead"><b>{d.visits}</b> visit{d.visits === 1 ? "" : "s"} from <b>{d.people}</b> {d.people === 1 ? "person" : "people"}, staying {dur(d.stay)} on average.</p>
    {cfg.time && d.sections.length > 0 && (
      <div className="c">
        <h3>{enough && most && leave ? `${most.name} holds people longest${leave.left ? `. More leave at ${leave.name} than anywhere else` : ""}.` : "Time in each section, and where they left"}</h3>
        <div className="vlg-sec" role="table" aria-label="Time in each section and where visitors left">
          <div role="row" className="h"><span role="columnheader">Section</span><span role="columnheader">Average time</span><span role="columnheader">Left here</span></div>
          {d.sections.map((s) => (
            <div role="row" key={s.name}><span role="cell">{s.name}</span>
              <span role="cell" className="p">{s.avg > 0 ? <i className={s.avg === maxT ? "" : "dim"} style={{ width: `${Math.max(1, (s.avg / maxT) * 100)}%` }} /> : <span />}<b>{dur(s.avg)}</b></span>
              <span role="cell" className="p">{s.left > 0 ? <i className={s.left === maxL ? "" : "dim"} style={{ width: `${Math.max(1, (s.left / maxL) * 100)}%` }} /> : <span />}<b>{Math.round((s.left / Math.max(1, d.ended)) * 100)}%</b></span></div>
          ))}
        </div>
      </div>
    )}
    {cfg.charts && (
      <div className="c">
        <h3>{enough ? `The busiest time is ${hr(at)} to ${hr((at + 3) % 24)}` : "When they come"}</h3>
        <small>Visits by hour, {city} time. Point at a bar, or tap it, for its number.</small>
        <div className="vlg-cols">{d.hours.map((n, h) => <button key={h} type="button" data-tip={`${hr(h)}: ${n} visit${n === 1 ? "" : "s"}`} aria-label={`${hr(h)}: ${n} visit${n === 1 ? "" : "s"}`}><i className={hot(h) || !enough ? "" : "dim"} style={{ height: n ? `${Math.max(2, (n / maxH) * 100)}%` : 0 }} /></button>)}</div>
        <div className="vlg-ax"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span></div>
      </div>
    )}
    <div className="vlg-two vlg-charts">
      {cfg.charts && <Card title={enough ? `${DAYS[bestDay]} is the busiest day` : "Days of the week"} rows={WEEK.map((i) => ({ name: DAYS[i], n: d.days[i] }))} none="" />}
      {cfg.charts && <Card title="Where they came from" rows={d.from.map((x) => ({ ...x, name: srcCap(x.name) }))} none="Nothing yet." />}
      {cfg.charts && cfg.device && <Card title="Top devices" rows={d.devices} none="Nothing yet." />}
      {cfg.charts && cfg.ip && <Card title="Top places" rows={d.places} none="No places yet." />}
      {cfg.clicks && <Card title="What they pressed" rows={d.clicks} none="Nobody has opened your résumé or a link in this time." />}
    </div>
    <p className="vlg-foot"><span><I n="info-circle" /> Your own visits aren&apos;t counted here.</span></p>
  </>);
}
