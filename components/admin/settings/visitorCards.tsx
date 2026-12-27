"use client";
import type { VlogSettings } from "@/lib/visits";
import { DEFAULT_VLOG, VLOG_MAX } from "@/lib/visits";
import { Card, Txt, useOps } from "./kit";

type Flag = { [K in keyof VlogSettings]: VlogSettings[K] extends boolean ? K : never }[keyof VlogSettings];
/** one box per feature (the owner's rule), each with its own switch: what it is, and what stays when it's off */
const BOXES: { k: Flag; icon: string; title: string; text: string; off?: string }[] = [
  { k: "ip", icon: "world", title: "IP and place", text: "The full IP address, and the rough city it comes from. The city is a guess from the internet connection, so it can be a nearby one." },
  { k: "device", icon: "device-mobile", title: "Device details", text: "Phone model, system, browser, screen size and language. Android phones tell their model in Chrome. iPhones only say “iPhone”, except inside Facebook and Messenger." },
  { k: "names", icon: "star", title: "Names, stars and notes", text: "Label any visitor. A name they type while reacting, commenting or chatting fills in by itself." },
  { k: "find", icon: "search", title: "Search and download", text: "The search box, the filters, the Columns button and the spreadsheet file for Excel." },
];

/** Settings → Visitors: the visitor log's boxes, above the ones that were already there. They share one group of settings (ops.vlog), so each works out for itself whether it has something unsaved. */
export default function VisitorCards() {
  const { ops, base, set } = useOps(), v = ops.vlog;
  const waits = (...ks: (keyof VlogSettings)[]) => ks.some((k) => v[k] !== base.vlog[k]);
  const put = (p: Partial<VlogSettings>) => set("vlog", p);
  return (<>
    <Card title="Visitor log" icon="users" waits={waits("on")} flag={{ value: v.on, set: (on) => put({ on }) }} onLabel="Recording" offLabel="Off">
      <div className="hint">The main switch. It records each visitor&apos;s ID, the date and time, how long they stayed, and the sections and entries they opened. Off stops all recording, and what you already have stays. Only you can delete it: nothing goes by itself.</div>
      <div className="btns"><a className="b-mint b-sm" href="/admin?visitors"><i className="ti ti-arrows-maximize" />Open the log</a></div>
    </Card>
    <Card title="Show the box on the Overview" icon="layout-dashboard" waits={waits("box")} flag={{ value: v.box, set: (box) => put({ box }) }} onLabel="Shown" offLabel="Hidden" choice>
      <div className="hint">Who is here now and the latest five visitors, on your Overview. While it&apos;s hidden the log keeps recording, and Open the log (above) still takes you in.</div>
    </Card>
    {BOXES.map((b) => (
      <Card key={b.k} title={b.title} icon={b.icon} waits={waits(b.k)} flag={{ value: v[b.k], set: (on) => put({ [b.k]: on }) }}>
        <div className="hint">{b.text}{b.off ? ` ${b.off}` : ""}</div>
      </Card>
    ))}
    <Card title="Footer note" icon="note" waits={waits("note")} state={<span className={`ops-count${v.on ? " on" : ""}`}>{v.on ? "Shows while the log is on" : "Hidden: the log is off"}</span>}>
      <Txt id="ops-vn" label="The line at the bottom of your site that tells visitors" value={v.note} max={VLOG_MAX.note} placeholder={DEFAULT_VLOG.note} onChange={(note) => put({ note })} />
    </Card>
  </>);
}
