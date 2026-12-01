"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NAV_COLORS, NAV_EMOJI_GROUPS, NAV_ICON_GROUPS, navColor, type NavLook } from "@/lib/adminNav";
import { ICON_NAMES } from "@/lib/iconNames";
import type { NavLink } from "./SideNav";

/*
 * The ⋯ menu of a link in the dashboard's left menu (2026-12-01, the owner asked): rename (for a section, optionally on the website too),
 * a logo from the palette (icons or emoji) and a colour, pin to the top, hide from the menu, and for a section: hide or show it on the site,
 * duplicate it, open it on the site, and delete it after a confirmation box. A divider's ⋯ names its group or removes its line.
 * It's portalled into `.adm` (so it has the dashboard theme's colours and isn't zoomed with the menu) and placed beside what opened it.
 */

export type Anchor = { x: number; y: number; alt: number };
export type MenuTarget = { k: string; kind: "link"; link: NavLink; locked: boolean } | { k: string; kind: "div"; label: string };
export type MenuActs = {
  put: (patch: NavLook | null) => void;
  rename: (name: string, onSite: boolean) => Promise<boolean>;
  siteVisible: (on: boolean) => void;
  duplicate: () => void;
  remove: () => Promise<boolean>;
};

export function NavLogo({ l }: { l: Pick<NavLink, "icon" | "emoji" | "color"> }) {
  if (l.emoji) return <span className="adm-emo" aria-hidden="true">{l.emoji}</span>;
  const c = navColor(l.color);
  return <i className={`ti ti-${l.icon}`} data-c={l.color || undefined} style={c ? { color: c } : undefined} />;
}

function Pop({ anchor, onClose, label, children }: { anchor: Anchor; onClose: () => void; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => { setHost(document.querySelector(".adm") || document.body); }, []);
  // beside what opened it, flipped or pushed back inside the window when there isn't room; again whenever its size changes
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const place = () => {
      const w = el.offsetWidth, h = el.offsetHeight, vw = innerWidth, vh = innerHeight;
      let left = anchor.x; if (left + w > vw - 8) left = anchor.alt - w; left = Math.max(8, Math.min(left, vw - 8 - w));
      const top = Math.max(8, Math.min(anchor.y, vh - 8 - h));
      el.style.left = `${left}px`; el.style.top = `${top}px`;
    };
    place();
    const ro = new ResizeObserver(place); ro.observe(el);
    return () => ro.disconnect();
  }, [anchor, host]);
  useEffect(() => {
    const out = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as Element).closest?.(".adm-more, dialog[open]")) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) { e.stopPropagation(); onClose(); } };
    const gone = () => onClose();
    document.addEventListener("pointerdown", out); addEventListener("keydown", key, true); addEventListener("resize", gone);
    return () => { document.removeEventListener("pointerdown", out); removeEventListener("keydown", key, true); removeEventListener("resize", gone); };
  }, [onClose]);
  useEffect(() => { ref.current?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true }); }, [host]);
  if (!host) return null;
  return createPortal(<div ref={ref} className="adm-pop" role="dialog" aria-label={label} style={{ left: -9999, top: -9999 }}>{children}</div>, host);
}

/** A confirmation box in the middle of the screen, the same as ConfirmSubmit's (Widgets.tsx): Cancel has the focus, so Enter is safe. */
function Confirm({ title, message, yes, onYes, onClose }: { title: string; message: string; yes: string; onYes: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { const d = box.current; if (!d) return; d.showModal(); cancel.current?.focus(); return () => d.close(); }, []);
  return createPortal(
    <dialog ref={box} className="info-dlg confirm-dlg" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="confirm-in">
        <span className="confirm-ico" aria-hidden="true"><i className="ti ti-alert-triangle" /></span>
        <b>{title}</b>
        <p>{message}</p>
        <div className="confirm-btns">
          <button ref={cancel} type="button" className="b-out" onClick={() => box.current?.close()}>Cancel</button>
          <button type="button" className="b-yes" onClick={() => { onYes(); box.current?.close(); }}><i className="ti ti-trash" />{yes}</button>
        </div>
      </div>
    </dialog>,
    document.querySelector(".adm") || document.body,
  );
}

export default function NavMenu({ target, anchor, look, binOn, onClose, acts }: {
  target: MenuTarget; anchor: Anchor; look?: NavLook; binOn: boolean; onClose: () => void; acts: MenuActs;
}) {
  const [view, setView] = useState<"main" | "rename" | "logo">(target.kind === "div" ? "rename" : "main");
  const [ask, setAsk] = useState(false);
  if (target.kind === "div") return <Pop anchor={anchor} onClose={onClose} label="Divider options"><DividerView label={target.label} acts={acts} onClose={onClose} /></Pop>;
  const l = target.link, sec = l.sec, base = l.base ?? { label: l.label, icon: l.icon };
  const custom = !!(look && (look.label || look.icon || look.emoji || look.color));
  const go = (fn: () => void) => () => { fn(); onClose(); };
  return (
    <>
      <Pop anchor={anchor} onClose={ask ? () => {} : onClose} label={`Options for ${l.label}`}>
        {view === "main" && (
          <div className="adm-pop-list" role="menu">
            <div className="adm-pop-h"><NavLogo l={l} /><span>{l.label}</span></div>
            <button type="button" role="menuitem" onClick={() => setView("rename")}><i className="ti ti-pencil" />Rename</button>
            <button type="button" role="menuitem" onClick={() => setView("logo")}><i className="ti ti-palette" />Logo &amp; colour</button>
            <button type="button" role="menuitem" onClick={go(() => acts.put({ pin: !look?.pin }))}><i className={`ti ti-${look?.pin ? "pinned-off" : "pin"}`} />{look?.pin ? "Unpin" : "Pin to top"}</button>
            {!target.locked && <button type="button" role="menuitem" onClick={go(() => acts.put({ hidden: true, pin: false }))}><i className="ti ti-eye-off" />Hide from this menu</button>}
            {(sec || l.site) && <hr />}
            {sec && <button type="button" role="menuitem" onClick={go(() => acts.siteVisible(!sec.visible))}><i className={`ti ti-${sec.visible ? "world-off" : "world"}`} />{sec.visible ? "Hide on site" : "Show on site"}</button>}
            {sec && <button type="button" role="menuitem" onClick={go(acts.duplicate)}><i className="ti ti-copy" />Duplicate section</button>}
            {l.site && <a role="menuitem" href={l.site} target="_blank" rel="noreferrer" onClick={onClose}><i className="ti ti-external-link" />Open on site</a>}
            {custom && <><hr /><button type="button" role="menuitem" onClick={go(() => acts.put({ label: "", icon: "", emoji: "", color: "" }))}><i className="ti ti-arrow-back-up" />Usual name &amp; logo</button></>}
            {sec && <><hr /><button type="button" role="menuitem" className="danger" onClick={() => setAsk(true)}><i className="ti ti-trash" />Delete section…</button></>}
          </div>
        )}
        {view === "rename" && <RenameView l={l} base={base.label} custom={!!look?.label} acts={acts} onBack={() => setView("main")} onClose={onClose} />}
        {view === "logo" && <LogoView l={l} base={base.icon} look={look} acts={acts} onBack={() => setView("main")} />}
      </Pop>
      {ask && sec && (
        <Confirm title={`Delete “${l.label}”?`}
          message={binOn
            ? "The section and all its entries leave the site and the dashboard. They go to the Recycle bin (Settings → Backups), where you can put them back."
            : "The section and all its entries are deleted for good: the Recycle bin is switched off in Settings → Backups, so this can't be undone."}
          yes="Yes, delete" onClose={() => setAsk(false)}
          onYes={() => { void acts.remove(); onClose(); }} />
      )}
    </>
  );
}

function Back({ onBack, title }: { onBack: () => void; title: string }) {
  return <div className="adm-pop-h"><button type="button" className="adm-pop-back" onClick={onBack} aria-label="Back"><i className="ti ti-arrow-left" /></button><span>{title}</span></div>;
}

function RenameView({ l, base, custom, acts, onBack, onClose }: { l: NavLink; base: string; custom: boolean; acts: MenuActs; onBack: () => void; onClose: () => void }) {
  const [v, setV] = useState(l.label);
  const [site, setSite] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const n = v.replace(/\s+/g, " ").trim();
    if (!n) return;
    setBusy(true);
    const ok = await acts.rename(n, site && !!l.sec);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <form className="adm-pop-form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <Back onBack={onBack} title="Rename" />
      <input className="inp" value={v} maxLength={40} onChange={(e) => setV(e.target.value)} aria-label="New name" onFocus={(e) => e.target.select()} />
      {l.sec && (
        <label className="adm-pop-tick"><input type="checkbox" checked={site} onChange={(e) => setSite(e.target.checked)} />
          <span>Also change it on the website<small>the section&apos;s big title and its word in the site&apos;s menu bar</small></span></label>
      )}
      <div className="adm-pop-btns">
        {custom && <button type="button" className="b-out b-sm" onClick={() => { acts.put({ label: "" }); onClose(); }} title={`Back to “${base}”`}>Usual name</button>}
        <span style={{ flex: 1 }} />
        <button type="button" className="b-out b-sm" onClick={onClose}>Cancel</button>
        <button type="submit" className="b-mint b-sm" disabled={busy || !v.trim()}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}

function LogoView({ l, base, look, acts, onBack }: { l: NavLink; base: string; look?: NavLook; acts: MenuActs; onBack: () => void }) {
  const [tab, setTab] = useState<"icons" | "emoji">(l.emoji ? "emoji" : "icons");
  const [q, setQ] = useState("");
  const [own, setOwn] = useState("");
  const all = useMemo(() => [...new Set([...NAV_ICON_GROUPS.flatMap((g) => g.icons), ...ICON_NAMES.split(" ")])], []);
  const term = q.trim().toLowerCase().replace(/\s+/g, "-");
  const found = term ? all.filter((n) => n.includes(term)).slice(0, 96) : null;
  const icon = (n: string) => (
    <button key={n} type="button" className={!l.emoji && l.icon === n ? "on" : ""} title={n.replace(/-/g, " ")} aria-label={n.replace(/-/g, " ")}
      onClick={() => acts.put({ icon: n === base ? "" : n, emoji: "" })}><i className={`ti ti-${n}`} style={navColor(look?.color) ? { color: navColor(look?.color) } : undefined} /></button>
  );
  return (
    <div className="adm-pop-logo">
      <Back onBack={onBack} title="Logo & colour" />
      <div className="adm-pop-colors" role="group" aria-label="Colour">
        <button type="button" className={!look?.color ? "on" : ""} onClick={() => acts.put({ color: "" })} title="The theme's own" aria-label="The theme's own colour"><i className="ti ti-ban" /></button>
        {NAV_COLORS.map((c) => <button key={c.key} type="button" className={look?.color === c.key ? "on" : ""} style={{ background: c.hex }} title={c.name} aria-label={c.name} onClick={() => acts.put({ color: c.key })} />)}
      </div>
      <div className="adm-pop-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "icons"} className={tab === "icons" ? "on" : ""} onClick={() => setTab("icons")}><i className="ti ti-icons" />Icons</button>
        <button type="button" role="tab" aria-selected={tab === "emoji"} className={tab === "emoji" ? "on" : ""} onClick={() => setTab("emoji")}>😀 Emoji</button>
      </div>
      {tab === "icons" ? (
        <>
          <div className="adm-pop-search"><i className="ti ti-search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons (map, star, code…)" aria-label="Search icons" /></div>
          <div className="adm-pop-grid-wrap">
            {found ? (found.length ? <div className="adm-pop-grid">{found.map(icon)}</div> : <p className="adm-pop-none">No icon called that. Try another word.</p>)
              : NAV_ICON_GROUPS.map((g) => <div key={g.name}><div className="adm-pop-gh">{g.name}</div><div className="adm-pop-grid">{g.icons.map(icon)}</div></div>)}
          </div>
        </>
      ) : (
        <div className="adm-pop-grid-wrap">
          <form className="adm-pop-own" onSubmit={(e) => { e.preventDefault(); const t = own.trim(); if (t) { acts.put({ emoji: [...t].slice(0, 8).join(""), icon: "" }); setOwn(""); } }}>
            <input className="inp" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or paste any emoji" aria-label="Any emoji" maxLength={16} />
            <button type="submit" className="b-out b-sm" disabled={!own.trim()}>Use</button>
          </form>
          {NAV_EMOJI_GROUPS.map((g) => (
            <div key={g.name}><div className="adm-pop-gh">{g.name}</div>
              <div className="adm-pop-grid emo">{g.emoji.map((e) => <button key={e} type="button" className={l.emoji === e ? "on" : ""} aria-label={e} onClick={() => acts.put({ emoji: e, icon: "" })}>{e}</button>)}</div>
            </div>
          ))}
        </div>
      )}
      {(look?.icon || look?.emoji || look?.color) && (
        <div className="adm-pop-btns"><button type="button" className="b-out b-sm" onClick={() => acts.put({ icon: "", emoji: "", color: "" })}><i className="ti ti-arrow-back-up" />Usual logo</button></div>
      )}
    </div>
  );
}

function DividerView({ label, acts, onClose }: { label: string; acts: MenuActs; onClose: () => void }) {
  const [v, setV] = useState(label);
  return (
    <form className="adm-pop-form" onSubmit={(e) => { e.preventDefault(); acts.put({ label: v.trim() }); onClose(); }}>
      <div className="adm-pop-h"><i className="ti ti-separator" /><span>Divider</span></div>
      <input className="inp" value={v} maxLength={40} onChange={(e) => setV(e.target.value)} placeholder="Group name (e.g. Sections)" aria-label="Group name" />
      <div className="adm-pop-btns">
        <button type="button" className="b-out b-sm" onClick={() => { acts.put({ hidden: true }); onClose(); }} title="Take the line out of the menu (bring it back at the menu's foot)"><i className="ti ti-eraser" />Remove line</button>
        <span style={{ flex: 1 }} />
        <button type="submit" className="b-mint b-sm">Save</button>
      </div>
    </form>
  );
}
