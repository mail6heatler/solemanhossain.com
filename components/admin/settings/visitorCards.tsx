"use client";
import type { VlogSettings } from "@/lib/visits";
import { DEFAULT_VLOG, VLOG_MAX } from "@/lib/visits";
import { Card, Sw, Txt, useOps } from "./kit";

type Flag = { [K in keyof VlogSettings]: VlogSettings[K] extends boolean ? K : never }[keyof VlogSettings];
/** one box per feature (the owner's rule), each with its own switch: what it is, and what stays when it's off */
const BOXES: { k: Flag; icon: string; title: string; text: string; off?: string }[] = [
  { k: "ip", icon: "world", title: "IP and place", text: "The full IP address, and the rough city it comes from. The city is a guess from the internet connection, and in Bangladesh it's often another town. When someone shares their exact spot, their real town takes its place. Someone who said no in the Terms box is marked “Didn't share location”." },
  { k: "device", icon: "device-mobile", title: "Device details", text: "Phone model, system, browser, screen size and language. Android phones tell their model in Chrome. iPhones only say “iPhone”, except inside Facebook and Messenger." },
  { k: "replay", icon: "player-play", title: "Light replay", text: "Watch a visit again: the pointer, scrolling and taps, played over your real site. It never records anything they type." },
  { k: "names", icon: "star", title: "Names, stars and notes", text: "Every visitor's name and avatar from the Terms box, and your own labels. The name you give wins, then one they typed, then the funny one they got." },
  { k: "merge", icon: "arrows-join", title: "Merge visitors", text: "The same person on a phone and a computer counts as two. Merge joins them into one, with the likeliest match first, and you can separate them again." },
  { k: "time", icon: "clock-hour-4", title: "Section time", text: "How long people stay in each section, and which section they leave from." },
  { k: "charts", icon: "chart-bar", title: "Busy hours, devices and cities", text: "Charts of when people come, on what, from where, and what brought them." },
  { k: "clicks", icon: "file-text", title: "Link clicks", text: "Shows when someone opens your résumé, your social links or any other link that leaves the site." },
  { k: "links", icon: "link", title: "Personal links", text: "A link for each person, job or post, so a visit shows whose link it was. You make them in the log, under Personal links.", off: "While it's off, links you already gave out still open your site." },
  { k: "find", icon: "search", title: "Search and download", text: "The search box, the filters, the Columns button and the spreadsheet file for Excel." },
];

/** Settings → Visitors: the visitor log's boxes, above the ones that were already there. They share one group of settings (ops.vlog), so each works out for itself whether it has something unsaved. */
export default function VisitorCards({ tg }: { tg: boolean }) {
  const { ops, base, set } = useOps(), v = ops.vlog;
  const waits = (...ks: (keyof VlogSettings)[]) => ks.some((k) => v[k] !== base.vlog[k]);
  const put = (p: Partial<VlogSettings>) => set("vlog", p);
  return (<>
    <Card title="Visitor log" icon="users" waits={waits("on")} flag={{ value: v.on, set: (on) => put({ on }) }} onLabel="Recording" offLabel="Off">
      <div className="hint">The main switch. It records each visitor&apos;s ID, the date and time, how long they stayed, and the sections and entries they opened. Off stops all recording, and what you already have stays. Only you can delete it: nothing goes by itself.</div>
      <div className="btns"><a className="b-mint b-sm" href="/admin?visitors"><i className="ti ti-arrows-maximize" />Open the log</a></div>
    </Card>
    <Card title="Terms box" icon="file-certificate" state={<a className="b-out b-sm" href="/admin/terms"><i className="ti ti-arrow-right" />Open its page</a>}>
      <div className="hint">Visitors agree to your rules before they come in, pick a name and an avatar, and their browser asks for their location. Its switch, its rules and every signed agreement are on its own page. While it&apos;s on, nobody is recorded or counted before they agree.</div>
    </Card>
    <Card title="Show the box on the Overview" icon="layout-dashboard" waits={waits("box")} flag={{ value: v.box, set: (box) => put({ box }) }} onLabel="Shown" offLabel="Hidden" choice>
      <div className="hint">Who is here now and the latest five visitors, on your Overview. While it&apos;s hidden the log keeps recording, and Open the log (above) still takes you in.</div>
    </Card>
    {BOXES.map((b) => (
      <Card key={b.k} title={b.title} icon={b.icon} waits={waits(b.k)} flag={{ value: v[b.k], set: (on) => put({ [b.k]: on }) }}>
        <div className="hint">{b.text}{b.off ? ` ${b.off}` : ""}</div>
      </Card>
    ))}
    <Card title="Telegram alerts" icon="brand-telegram" waits={waits("alerts", "alertNew")} flag={{ value: v.alerts, set: (alerts) => put({ alerts }) }} state={<span className={`ops-count${tg ? " on" : ""}`}>{tg ? "Telegram connected" : "Telegram not connected"}</span>}>
      <div className="hint">A message on your phone when a visitor you starred comes back.{!v.names && " Stars are switched off (Names, stars and notes), so none are sent now."}{!tg && " It needs Telegram: connect it in “Phone alerts on Telegram”, further down this page."}</div>
      <Sw checked={v.alertNew} onChange={(alertNew) => put({ alertNew })}>Also tell me about every new visitor</Sw>
    </Card>
    <Card title="Exact location" icon="map-pin" waits={waits("loc", "locBtn")} flag={{ value: v.loc, set: (loc) => put({ loc }) }}>
      <div className="hint">Asked right after someone agrees in the Terms box, and by a small button beside the footer note. Only when they say yes in their own browser do you get their exact spot. Nobody else sees it.</div>
      <Txt id="ops-vl" label="Words on the button" value={v.locBtn} max={VLOG_MAX.locBtn} placeholder={DEFAULT_VLOG.locBtn} onChange={(locBtn) => put({ locBtn })} />
    </Card>
    <Card title="Footer note" icon="note" waits={waits("note")} state={<span className={`ops-count${v.on ? " on" : ""}`}>{v.on ? "Shows while the log is on" : "Hidden: the log is off"}</span>}>
      <Txt id="ops-vn" label="The line at the bottom of your site that tells visitors" value={v.note} max={VLOG_MAX.note} placeholder={DEFAULT_VLOG.note} onChange={(note) => put({ note })} />
    </Card>
  </>);
}
