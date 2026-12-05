"use client";
import { useEffect, useRef, useState } from "react";
import { causeOf, lightOf, mainOff, POWER_CITIES, POWER_DAYS, POWER_LIGHTS, POWER_TIMERS, schedNow, type LightKey, type PowerCfg, type PowerSlot } from "@/lib/power";
import type { PowerLive } from "@/lib/powerServer";
import { powerClearLog, powerLive, powerSet } from "@/app/powerActions";
import type { PowerStudioMsg } from "@/components/site/PowerCut";
import { SaveBar, SiteScreens } from "./ChromeStudio";

type Sec = { slug: string; name: string };
const TRAVEL = 140;

/* sounds, only after the owner switches them on */
let AC: AudioContext | null = null;
function audio(on: boolean) {
  if (!on) return null;
  try { AC = AC || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); } catch { return null; }
  return AC;
}
function noise(on: boolean, dur: number, vol: number) {
  const a = audio(on); if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(a.destination); s.start();
}
function clunk(on: boolean) {
  const a = audio(on); if (!a) return; const t = a.currentTime;
  const o = a.createOscillator(), g = a.createGain(); o.type = "square";
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + .2);
  g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .24);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + .26); noise(on, .14, .35);
}
function sparks(box: HTMLElement | null) {
  if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
    s.style.setProperty("--dx", `${Math.cos(a) * d}px`); s.style.setProperty("--dy", `${Math.sin(a) * d + 30}px`); s.style.animationDuration = `${.35 + Math.random() * .35}s`;
    s.addEventListener("animationend", () => s.remove()); box.appendChild(s);
  }
}

/* a split-flap line: each changed letter flips */
const Flip = ({ text, amber }: { text: string; amber?: boolean }) => (
  <span className={`pws-flip${amber ? " amber" : ""}`} aria-label={text}>{[...text].map((ch, i) => <span key={`${i}-${ch}`} aria-hidden>{ch === " " ? " " : ch}</span>)}</span>
);
/* a dial with a needle */
function Gauge({ value, max, step, unit }: { value: number; max: number; step: number; unit: string }) {
  const cx = 70, cy = 82, r = 58, deg = -90 + 180 * Math.min(1, Math.max(0, value / max));
  const ticks: React.ReactNode[] = [];
  for (let v = 0; v <= max; v += step) {
    const a = (-90 + 180 * v / max) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
    ticks.push(<g key={v}><line x1={cx + s * (r - 2)} y1={cy - c * (r - 2)} x2={cx + s * (r - 11)} y2={cy - c * (r - 11)} stroke="#2a2a22" strokeWidth={2} /><text x={cx + s * (r - 21)} y={cy - c * (r - 21) + 3} textAnchor="middle" fontSize={9} fill="#2a2a22">{v}</text></g>);
  }
  const a54 = Math.PI / 180 * 54;
  return (
    <svg viewBox="0 0 140 96" aria-hidden>
      <path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="#efe8cf" stroke="#7c7660" strokeWidth={2} />
      <path d={`M${cx + r * Math.sin(a54)} ${cy - r * Math.cos(a54)} A${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#d4402a" strokeWidth={5} opacity={.75} />
      {ticks}
      <text x={cx} y={cy - 14} textAnchor="middle" fontSize={9} fontWeight={600} fill="#5d574a">{unit}</text>
      <g className="pws-needle" style={{ transform: `rotate(${deg}deg)` }}><line x1={cx} y1={cy} x2={cx} y2={cy - r + 8} stroke="#b3261e" strokeWidth={3} strokeLinecap="round" /></g>
      <circle cx={cx} cy={cy} r={6} fill="#2a2a22" />
    </svg>
  );
}
/* a small knife-switch lever: green up is on, red down is off */
const Mini = ({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) => (
  <button type="button" className="pws-mini" aria-pressed={on} aria-label={`${label}: ${on ? "on" : "off"}`} onClick={onClick}><span className="slot"><i /></span><span>{label}</span></button>
);
const Rocker = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
  <button type="button" className="pws-rocker" aria-pressed={on} aria-label={label} onClick={onClick}><i /></button>
);
const Panel = ({ id, title, sub, children }: { id?: string; title: string; sub?: string; children: React.ReactNode }) => (
  <section className="pws-pnl" id={id}><div className="pws-pnl-t"><span className="pws-plate">{title}</span>{sub && <small>{sub}</small>}</div>{children}</section>
);

const NODES: Record<string, [number, number]> = { Rangpur: [64, 30], Mymensingh: [152, 52], Sylhet: [236, 48], Rajshahi: [40, 96], Dhaka: [150, 110], Khulna: [66, 170], Barishal: [146, 178], Chattogram: [234, 166], Abroad: [278, 112] };
const fmtMin = (m: number) => (m >= 60 ? `${m / 60} h` : `${m} min`);
const dhakaTime = (ms: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));

/**
 * The Power Station (lib/power.ts): the real homepage on two screens (`/?power=studio`, which follows this page at once and never counts as a
 * visitor) and the switchboard beside it. Every lever and switch shows on the two screens at once and reaches visitors when Save is pressed
 * (powerSet; the owner, 2026-12-05: nothing saves by itself), within 5 to 8 seconds. ZAP is an action and happens when pressed. The gauges, grid
 * map and log book check in every 5 seconds (powerLive). "Try it on the screens only" plays a cut in the screens alone.
 */
export default function PowerStudio({ first, sections }: { first: PowerLive; sections: Sec[] }) {
  const [live, setLive] = useState(first);
  const [cfg, setCfg] = useState(first.cfg);
  const [cover, setCover] = useState(false);
  const [test, setTest] = useState(0);
  const [sound, setSound] = useState(false);
  const [note, setNote] = useState<{ t: string; bad?: boolean } | null>(null);
  const [now, setNow] = useState(first.now);
  const [hy, setHy] = useState(first.cfg.main ? 0 : TRAVEL);
  const [lines, setLines] = useState({ cut: first.cfg.cutLines, back: first.cfg.backLines });
  const [slot, setSlot] = useState<PowerSlot>({ t: "20:30", m: 30, d: "Daily" });
  const offset = useRef(first.now - Date.now()), pending = useRef(0), sparkBox = useRef<HTMLDivElement>(null), drag = useRef<{ y0: number; h0: number; moved: boolean } | null>(null);
  const names = Object.fromEntries(sections.map((s) => [s.slug, s.name]));

  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 4500); return () => clearTimeout(t); }, [note]);
  // what's been changed and waits for Save; the gauges' check-ins never undo it
  const [wait, setWait] = useState<Partial<PowerCfg>>({});
  const waitRef = useRef(wait); waitRef.current = wait;
  const [saving, setSaving] = useState(false);
  const take = (l: PowerLive) => { offset.current = l.now - Date.now(); setLive(l); if (!pending.current) setCfg({ ...l.cfg, ...waitRef.current }); };
  useEffect(() => {
    let t = 0;
    const loop = async () => {
      if (!document.hidden && !pending.current) { const r = await powerLive().catch(() => null); if (r?.ok) take(r.live); }
      t = window.setTimeout(loop, 5000);
    };
    t = window.setTimeout(loop, 5000);
    const c = window.setInterval(() => setNow(Date.now() + offset.current), 1000);
    return () => { clearTimeout(t); clearInterval(c); };
  }, []);

  const set = (patch: Partial<PowerCfg>) => { setCfg((c) => ({ ...c, ...patch })); setWait((w) => ({ ...w, ...patch })); };
  const dirty = (Object.keys(wait) as (keyof PowerCfg)[]).some((k) => JSON.stringify(wait[k]) !== JSON.stringify(live.cfg[k]));
  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true); pending.current++;
    const r = await powerSet(waitRef.current).catch(() => null);
    pending.current--; setSaving(false);
    if (r?.ok) { setWait({}); waitRef.current = {}; take(r.live); setNote({ t: "Saved. Visitors get it within a few seconds." }); }
    else setNote({ t: r && !r.ok ? r.error : "That didn't reach the switchboard. Check your connection and try again.", bad: true });
  };
  const discard = () => { setWait({}); waitRef.current = {}; setCfg(live.cfg); setLines({ cut: live.cfg.cutLines, back: live.cfg.backLines }); };
  /** ZAP: a flicker for everyone on the site right now, an action rather than a setting, so it happens when pressed */
  const zap = async () => {
    pending.current++;
    const r = await powerSet({ surgeAt: 1 }).catch(() => null);
    pending.current--;
    if (r?.ok) take(r.live); else setNote({ t: "That didn't reach the switchboard. Check your connection and try again.", bad: true });
  };

  const off = mainOff(cfg, now), sch = schedNow(cfg, now), cutAll = cfg.on && (off || sch.on);
  const partial = cfg.on && !cutAll && (cfg.secOff.length > 0 || cfg.devOff.length > 0 || cfg.cityOff.length > 0);
  const cause = causeOf(cfg, now, names);
  const status = !cfg.on ? "Load-shedding mode is off: nothing of it shows on your site" : cutAll ? `Load shedding · ${cause}` : partial ? `Partial cut · ${cause}` : "Grid on · everyone has power";
  useEffect(() => { if (!drag.current) setHy(off ? TRAVEL : 0); }, [off]);

  const pull = (down: boolean) => {
    setHy(down ? TRAVEL : 0);
    if (down === off) return;
    sparks(sparkBox.current); clunk(sound);
    set({ main: !down });
    setNote({ t: down ? `Lever down. Press Save to cut the power for everyone${cfg.timerMin ? `; it comes back by itself ${fmtMin(cfg.timerMin)} later` : ""}.` : "Lever up. Press Save to bring the power back for everyone." });
  };
  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!cover) return;
    drag.current = { y0: e.clientY, h0: hy, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const y = Math.min(TRAVEL, Math.max(0, d.h0 + e.clientY - d.y0));
    if (Math.abs(y - d.h0) > 4) d.moved = true;
    setHy(y);
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (!d) { if (!cover) setNote({ t: "Lift the red safety cover first." }); return; }
    if (!d.moved) pull(!off); else pull(hy >= TRAVEL * .5);
  };
  const knob = () => {
    const i = POWER_TIMERS.indexOf(cfg.timerMin as (typeof POWER_TIMERS)[number]);
    const next = POWER_TIMERS[(i + 1) % POWER_TIMERS.length];
    noise(sound, .03, .25); set({ timerMin: next });
  };
  const toggleList = <K extends "secOff" | "cityOff">(k: K, v: string) => {
    const l = cfg[k] as string[], was = l.includes(v);
    clunk(sound); set({ [k]: was ? l.filter((x) => x !== v) : [...l, v] } as Partial<PowerCfg>);
  };
  const toggleDev = (v: "desk" | "phone") => { clunk(sound); set({ devOff: cfg.devOff.includes(v) ? cfg.devOff.filter((x) => x !== v) : [...cfg.devOff, v] }); };
  const kAng = [-120, -60, 0, 60, 120][Math.max(0, POWER_TIMERS.indexOf(cfg.timerMin as (typeof POWER_TIMERS)[number]))];
  const left = off && cfg.offUntil ? Math.max(0, Math.ceil((cfg.offUntil - now) / 60000)) : 0;
  const nextTxt = sch.on ? `ON NOW · ${Math.max(1, Math.ceil((sch.until - now) / 60000))} MIN LEFT` : !cfg.schedOn ? "SCHEDULE OFF" : live.next < 0 ? "NOTHING PLANNED" : `${String(Math.floor(live.next / 60)).padStart(2, "0")}H ${String(live.next % 60).padStart(2, "0")}M`;
  const deadCity = (c: string) => !cfg.on || off || sch.on || cfg.cityOff.includes(c);
  const draft: PowerStudioMsg = { type: "lc-power-draft", cfg, test };
  const lightCounts = Object.entries(live.lights) as [LightKey, number][];

  return (
    <div className="stu cs pws">
      <header className="stu-top">
        <div className="stu-name"><h1 className="adm-h">Power Station</h1><p className="adm-sub"><i className={`pws-lamp${cutAll ? " off blink" : partial ? " off" : !cfg.on ? " dim" : ""}`} /> {status}{dirty ? " · changes not saved" : ""}</p></div>
        <div className="btns stu-topbtns">
          <label className="switch cs-show"><input type="checkbox" checked={cfg.on} onChange={(e) => set({ on: e.target.checked })} />{cfg.on ? "On on your site" : "Off on your site"}</label>
          <button type="button" className="b-out b-sm" aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? "🔊 Sound on" : "🔇 Sound off"}</button>
          <a href="/" target="_blank" className="b-out b-sm"><i className="ti ti-eye" />View site</a>
        </div>
      </header>
      {note && <div className={`adm-toast${note.bad ? " bad" : ""}`} role="status">{note.t}</div>}

      <div className="cs-work">
        <SiteScreens src="/?power=studio" draft={draft} ready="lc-power-ready" hint="Your real homepage, following the switchboard at once. Move the mouse over it in the dark and pick a light" />

        <div className="cs-grid">
          <div className="cs-panel pws-panel">
            <div className="mzs-bench">
              <div className="mzs-bench-top"><b>Try it first</b><span className="hint">A 20-second cut on the two screens only. Visitors don&apos;t see it.</span></div>
              <div className="hst-chips"><button type="button" className="hst-chip on" onClick={() => setTest((n) => n + 1)}>▶ Cut the power on the screens</button></div>
            </div>

            <Panel id="pws-main" title="Main breaker" sub="Lift the red cover, then drag the lever down: the power goes for everyone. Drag it up to bring it back.">
              <div className="pws-main-row">
                <div className="pws-brwrap">
                  <div className="pws-breaker">
                    <div className="pws-brbox" /><div className="pws-brtrack" />
                    <span className="pws-bron">ON</span><span className="pws-broff">OFF</span>
                    <button type="button" className="pws-handle" style={{ transform: `translateY(${hy}px)`, transition: drag.current ? "none" : undefined }}
                      aria-label={off ? "Main breaker is off. Press to bring the power back" : "Main breaker is on. Press to cut the power"}
                      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; setHy(off ? TRAVEL : 0); }}
                      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && cover) { e.preventDefault(); pull(!off); } }}>
                      <span className="arm" /><span className="grip" />
                    </button>
                    <div className="pws-sparks" ref={sparkBox} />
                    <button type="button" className={`pws-cover${cover ? " open" : ""}`} aria-pressed={cover} aria-label={cover ? "Close the safety cover" : "Lift the safety cover"} onClick={() => { setCover(!cover); noise(sound, .05, .2); }}><span>LIFT<br />COVER</span></button>
                  </div>
                </div>
                <div className="pws-side">
                  <div className="pws-timer">
                    <span className="pws-plate small">Comes back by itself after</span>
                    <div className="pws-knobwrap">
                      <button type="button" className="pws-knob" aria-label={`Timer: ${cfg.timerMin ? fmtMin(cfg.timerMin) : "off"}. Click to change`} onClick={knob}><i style={{ transform: `rotate(${kAng}deg)` }} /></button>
                      {POWER_TIMERS.map((m, i) => { const a = [-120, -60, 0, 60, 120][i] * Math.PI / 180; return <span key={m} className={`pws-kl${cfg.timerMin === m ? " on" : ""}`} style={{ left: 59 + Math.sin(a) * 46, top: 52 - Math.cos(a) * 46 }}>{m ? (m >= 60 ? `${m / 60}h` : `${m}m`) : "OFF"}</span>; })}
                    </div>
                    <div className="pws-tside">
                      <span className="pws-nixie small">{off ? (cfg.offUntil ? `${left} MIN` : "MANUAL") : cfg.timerMin ? fmtMin(cfg.timerMin).toUpperCase() : "MANUAL"}</span>
                      <span className="pws-note">{off && cfg.offUntil ? `Back at ${dhakaTime(cfg.offUntil).split(", ").pop()} (Dhaka)` : cfg.timerMin ? "Pull the lever: it comes back by itself." : "Click the knob for a timer, then pull the lever."}</span>
                    </div>
                  </div>
                  <div className="pws-btns">
                    <div className="pws-col"><span className="pws-plate small">Surge</span><button type="button" className="pws-surge" aria-label="Surge: everyone's lights flicker for 2 seconds" onClick={() => { noise(sound, .4, .3); void zap(); setNote({ t: "Zap! Everyone on the site right now sees the lights flicker." }); }}>ZAP</button></div>
                    <div className="pws-col"><span className="pws-plate small">Generator</span><Rocker on={cfg.gen} label="Generator" onClick={() => set({ gen: !cfg.gen })} /><span className="pws-note">Dim yellow light during a cut, and a hum visitors can switch on</span></div>
                  </div>
                </div>
              </div>
            </Panel>

            <Panel id="pws-zones" title="Zone levers" sub="Cut the power for one part only. Green is on, red is off.">
              <div className="pws-zone"><b>Sections</b><div className="pws-minis">{sections.map((s) => <Mini key={s.slug} label={s.name} on={!cfg.secOff.includes(s.slug)} onClick={() => toggleList("secOff", s.slug)} />)}</div></div>
              <div className="pws-zone"><b>Devices</b><div className="pws-minis"><Mini label="Computers" on={!cfg.devOff.includes("desk")} onClick={() => toggleDev("desk")} /><Mini label="Phones" on={!cfg.devOff.includes("phone")} onClick={() => toggleDev("phone")} /></div></div>
              <div className="pws-zone"><b>Cities</b><div className="pws-minis">{POWER_CITIES.map((c) => <Mini key={c} label={c} on={!cfg.cityOff.includes(c)} onClick={() => toggleList("cityOff", c)} />)}</div></div>
              <div className="pws-ips"><b>IPS</b><span>Keep</span>
                <select className="inp" value={cfg.ips} aria-label="Section kept lit" onChange={(e) => set({ ips: e.target.value })}><option value="">nothing</option>{sections.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select>
                <span>lit during any cut</span></div>
            </Panel>

            <Panel id="pws-gauges" title="Live gauges" sub="Real visitors, every 5 seconds.">
              <div className="pws-gauges">
                <figure className="pws-gauge"><Gauge value={live.load} max={Math.max(10, Math.ceil(live.load / 10) * 10)} step={Math.max(2, Math.ceil(live.load / 10) * 2)} unit="MW" /><figcaption>Load · MW<br /><small>= people on your site now</small></figcaption></figure>
                <figure className="pws-gauge"><Gauge value={cfg.on && (off || sch.on) ? 0 : 220} max={250} step={50} unit="V" /><figcaption>Voltage<br /><small>drops when the grid is down</small></figcaption></figure>
                <figure className="pws-gauge nix"><span className="pws-nixie">{String(live.dark).padStart(2, "0")}</span><figcaption>In the dark<br /><small>visitors right now</small></figcaption></figure>
              </div>
              <div className="pws-inuse"><b>Lights in use</b>{lightCounts.length ? lightCounts.map(([k, n]) => <span key={k} className="pws-chip">{lightOf(k)[1]} {n}</span>) : <span className="pws-chip">None right now</span>}</div>
            </Panel>

            <Panel id="pws-grid" title="Grid map · Current ase?" sub='A lamp per city. The number is how many visitors there said "Current gese" in the last 30 minutes.'>
              <svg className="pws-map" viewBox="0 0 300 206" role="img" aria-label="Grid map of cities">
                {POWER_CITIES.filter((c) => c !== "Dhaka").map((c) => <path key={c} className={`gm-line${deadCity(c) ? " dead" : ""}`} d={`M150 110 L${NODES[c][0]} ${NODES[c][1]}`} />)}
                <rect x={128} y={120} width={44} height={18} rx={3} fill="#ece4c8" /><text x={150} y={133} textAnchor="middle" className="gm-n">PLANT</text>
                {POWER_CITIES.map((c) => {
                  const [x, y] = NODES[c], dead = deadCity(c), n = live.reports[c] || 0;
                  return (
                    <g key={c}>
                      <circle cx={x} cy={y} r={10} fill={dead ? "#3a1410" : "#5ad08f"} stroke="#141b19" strokeWidth={2} className={dead ? "" : "glow"} />
                      {dead && <circle cx={x} cy={y} r={4} fill="#d4402a" />}
                      <text x={x} y={y + (y > 150 ? 24 : -15)} textAnchor="middle" className="gm-name">{c.toUpperCase()}</text>
                      {n > 0 && <><rect x={x + 7} y={y - 6} width={n > 9 ? 22 : 16} height={13} rx={6} fill="#f0a73a" /><text x={x + (n > 9 ? 18 : 15)} y={y + 4} textAnchor="middle" className="gm-n">{n}</text></>}
                    </g>
                  );
                })}
              </svg>
            </Panel>

            <Panel id="pws-sched" title="Schedule board" sub="Load shedding at set times in Dhaka time, like a DESCO notice. Visitors who come then get it.">
              <label className="switch"><input type="checkbox" checked={cfg.schedOn} onChange={(e) => set({ schedOn: e.target.checked })} />{cfg.schedOn ? "The schedule runs" : "The schedule is off (kept, not deleted)"}</label>
              <div className="pws-board">
                {cfg.sched.length ? cfg.sched.map((s, i) => (
                  <div key={i} className="pws-brow"><Flip text={`${s.d.toUpperCase().padEnd(5)} ${s.t}  ${String(s.m).padStart(3)} MIN  ALL SITE`} />
                    <button type="button" className="x" aria-label={`Remove ${s.t}`} onClick={() => set({ sched: cfg.sched.filter((_, j) => j !== i) })}>×</button></div>
                )) : <div className="pws-brow"><Flip text="NO CUTS PLANNED" /></div>}
              </div>
              <div className="pws-brow"><span className="pws-plate small">Next cut in</span><Flip amber text={nextTxt} /></div>
              <div className="pws-form">
                <input className="inp" type="time" value={slot.t} aria-label="Time" onChange={(e) => setSlot({ ...slot, t: e.target.value || "20:30" })} />
                <select className="inp" value={slot.m} aria-label="How long" onChange={(e) => setSlot({ ...slot, m: +e.target.value })}>{[15, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{fmtMin(m)}</option>)}</select>
                <select className="inp" value={slot.d} aria-label="Days" onChange={(e) => setSlot({ ...slot, d: e.target.value })}>{POWER_DAYS.map((d) => <option key={d}>{d}</option>)}</select>
                <button type="button" className="b-out b-sm" onClick={() => set({ sched: [...cfg.sched, slot].slice(0, 12), schedOn: true })}>Add to board</button>
              </div>
            </Panel>

            <Panel id="pws-tray" title="Light tray & visitor side" sub="What visitors get when the lights go out.">
              <div className={`pws-show${cfg.trayOn ? "" : " off"}`}>
                <div><b>Light tray on the site</b><span>{cfg.trayOn ? "Showing: visitors in the dark see the Load shedding box with its lights." : "Hidden: nobody sees the box; visitors keep the first light in the list."}</span></div>
                <div className="pws-seg" role="group" aria-label="Light tray on the site">
                  <button type="button" aria-pressed={cfg.trayOn} onClick={() => { if (!cfg.trayOn) set({ trayOn: true }); }}>👁 Show</button>
                  <button type="button" aria-pressed={!cfg.trayOn} onClick={() => { if (cfg.trayOn) set({ trayOn: false }); }}>🙈 Hide</button>
                </div>
              </div>
              <div className="pws-zone"><b>Lights in the tray</b>
                <div className="hst-chips">{POWER_LIGHTS.map(([k, e, n]) => { const on = cfg.tray.includes(k); return <button key={k} type="button" className={`hst-chip${on ? " on" : ""}`} aria-pressed={on} onClick={() => { if (on && cfg.tray.length === 1) { setNote({ t: "Keep at least one light in the tray." }); return; } set({ tray: on ? cfg.tray.filter((x) => x !== k) : POWER_LIGHTS.map(([x]) => x).filter((x) => x === k || cfg.tray.includes(x)) }); }}>{e} {n}</button>; })}</div></div>
              <div className="pws-form">
                <label>A candle lasts <select className="inp" value={cfg.candleMin} onChange={(e) => set({ candleMin: +e.target.value })}>{[5, 10, 15, 30, 60, 120].map((m) => <option key={m} value={m}>{fmtMin(m)}</option>)}</select></label>
                <label>Matches in a box <select className="inp" value={cfg.matches} onChange={(e) => set({ matches: +e.target.value })}>{[5, 10, 20, 30].map((m) => <option key={m}>{m}</option>)}</select></label>
              </div>
              <label className="switch"><input type="checkbox" checked={cfg.others} onChange={(e) => set({ others: e.target.checked })} />Show other visitors&apos; lights (their city and light; where it wanders is made up)</label>
              <label className="switch"><input type="checkbox" checked={cfg.charger} onChange={(e) => set({ charger: e.target.checked })} />Notice the charger stopping and ask &quot;Did the power go out?&quot; (Chrome and Edge share this; iPhones don&apos;t)</label>
              <label className="switch"><input type="checkbox" checked={cfg.wifi} onChange={(e) => set({ wifi: e.target.checked })} />Notice the Wi-Fi dropping and ask the same</label>
              <label className="switch"><input type="checkbox" checked={cfg.react} onChange={(e) => set({ react: e.target.checked })} />Reaction buttons in the tray (😩 😂 😱 🥵 ❤️), counted in the log book</label>
              <label className="switch"><input type="checkbox" checked={cfg.mz} onChange={(e) => set({ mz: e.target.checked })} />Mini Shourobh holds his lantern and talks</label>
              <div className="fl"><label>The &quot;Current ase?&quot; pill (bottom left, with the Current gese button)</label>
                <div className="hst-chips">{([["always", "Always"], ["cuts", "Only when someone nearby has no power"], ["off", "Never"]] as const).map(([k, l]) => <button key={k} type="button" className={`hst-chip${cfg.ase === k ? " on" : ""}`} aria-pressed={cfg.ase === k} onClick={() => set({ ase: k })}>{l}</button>)}</div>
                <div className="hint">Visitors can hide it for their visit with ✕. Without it, iPhone visitors can&apos;t start their own power cut.</div></div>
              <div className="fl"><label htmlFor="pws-cut">When the lights go, he says (one per line, one is picked)</label><textarea id="pws-cut" className="inp" rows={3} maxLength={600} value={lines.cut} onChange={(e) => { setLines({ ...lines, cut: e.target.value }); set({ cutLines: e.target.value }); }} /></div>
              <div className="fl"><label htmlFor="pws-back">When they come back</label><textarea id="pws-back" className="inp" rows={2} maxLength={600} value={lines.back} onChange={(e) => { setLines({ ...lines, back: e.target.value }); set({ backLines: e.target.value }); }} /></div>
              <div className="hint">Always there, so nobody gets stuck: the visitor&apos;s &quot;I have IPS 🔋&quot; button, which brings the light back just for them.</div>
            </Panel>

            <Panel id="pws-log" title="Log book" sub="Every cut, written in as it ends: yours, and visitors' own.">
              <div className="pws-logbook">
                <p className="head">When (Dhaka) · how long · what · caught · reactions · lights</p>
                {live.log.length ? live.log.map((e) => {
                  const mins = Math.max(1, Math.round(((e.end || now) - e.start) / 60000));
                  const re = Object.entries(e.reacts).map(([k, v]) => `${k} ×${v}`).join("  ");
                  const li = Object.entries(e.lights).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${lightOf(k)[1]} ${v}`).join(" ");
                  return <p key={e.id} className={e.kind === "own" ? "own" : ""}>{dhakaTime(e.start)} · {e.end ? `${mins} min` : "still on"} · {e.cause || "Cut"}{e.city ? ` (${e.city})` : ""} · {e.caught} visitor{e.caught === 1 ? "" : "s"}{re ? ` · ${re}` : ""}{li ? ` · ${li}` : ""}</p>;
                }) : <p>No cuts yet. Pull the lever and the first line appears here.</p>}
              </div>
              {live.log.some((e) => e.end) && <div className="hst-chips"><button type="button" className="hst-chip" onClick={async () => { const r = await powerClearLog().catch(() => null); if (r?.ok) take(r.live); }}><i className="ti ti-trash" /> Clear finished lines</button></div>}
            </Panel>
          </div>
        </div>
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={discard} />
    </div>
  );
}
