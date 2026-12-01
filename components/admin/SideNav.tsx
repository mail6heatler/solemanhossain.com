"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteSectionFromMenu, renameSectionOnSite, saveAdminNav, setSectionVisible } from "@/app/actions";
import { copySection } from "@/app/toolActions";
import type { NavLook, NavLooks } from "@/lib/adminNav";
import NavMenu, { NavLogo, type Anchor, type MenuActs, type MenuTarget } from "./NavMenu";

/*
 * The dashboard's left menu, arranged by the owner (2026-11-28, the owner asked): any page's link can be dragged anywhere in the menu,
 * across the dividers too, and the order is kept for every device (settings.adminNav, saved by saveAdminNav). A mouse drags after moving
 * 6px; a finger after resting 0.38 s on a link (so the menu still scrolls). The link follows the pointer as a lifted copy, the others make
 * room as it passes their middle, the menu scrolls itself near its ends, and Esc puts everything back. Pages added later (a new section)
 * take their usual place after their usual neighbour. "Usual order" brings back the order the dashboard comes with.
 * SideSizer is the handle on the menu's right edge: dragging it makes the menu wider or narrower, and everything in it (logo, words, icons)
 * grows or shrinks with it (`--side-w`, `--side-z` on <html>, kept per device in localStorage `lc_admin_side` and set before the first
 * paint by the dashboard layout's script).
 * Each link also has a ⋯ button (and a right-click) for its own name, logo and colour, pinning, hiding from the menu and, for a section,
 * the site's switches, duplicating and deleting (NavMenu.tsx, settings.adminNavLook). Pinned links sit above the rest, hidden ones in
 * the Hidden drawer at the foot; only the main list is draggable (`data-k`), and every row that has a menu carries `data-m`.
 */
export type NavLink = {
  href: string; label: string; icon: string; emoji?: string; color?: string; hidden?: boolean; badge?: number;
  /** how the dashboard names it, before the owner's own name and logo */
  base?: { label: string; icon: string };
  /** a section: its id and whether visitors see it */
  sec?: { id: number; visible: boolean };
  /** where it is on the site, for Open on site */
  site?: string;
};
export const DIV = "|";

/** the saved order applied to today's pages: unknown or repeated ones dropped, the dividers kept to the usual number, missing ones put after their usual neighbour */
export function arrange(saved: string[], def: string[]): string[] {
  if (!saved.length) return def;
  const have = new Set(def.filter((k) => k !== DIV)), seen = new Set<string>();
  const out = saved.filter((k) => { if (k === DIV) return true; if (!have.has(k) || seen.has(k)) return false; seen.add(k); return true; });
  const divs = def.filter((k) => k === DIV).length;
  let n = out.filter((k) => k === DIV).length;
  for (; n > divs; n--) out.splice(out.lastIndexOf(DIV), 1);
  for (; n < divs; n++) out.push(DIV);
  def.forEach((k, i) => {
    if (k === DIV || seen.has(k)) return;
    let j = i - 1;
    while (j >= 0 && (def[j] === DIV || !seen.has(def[j]))) j--;
    out.splice(j < 0 ? 0 : out.indexOf(def[j]) + 1, 0, k);
    seen.add(k);
  });
  return out;
}
/** where a link ("/admin/…") or a divider ("|2", the third divider) is in an order */
function indexOf(order: string[], key: string) {
  if (!key.startsWith(DIV)) return order.indexOf(key);
  let n = Number(key.slice(1));
  for (let i = 0; i < order.length; i++) if (order[i] === DIV && n-- === 0) return i;
  return -1;
}

export default function SideNav({ links, def, saved, isOn, tail, looks, onLooks, locked, binOn }: {
  links: NavLink[]; def: string[]; saved: string[]; isOn: (href: string) => boolean; tail?: React.ReactNode;
  looks: NavLooks; onLooks: (next: NavLooks) => Promise<boolean>; locked: string[]; binOn: boolean;
}) {
  const byHref = new Map(links.map((l) => [l.href, l]));
  const router = useRouter();
  const [menu, setMenu] = useState<{ k: string; anchor: Anchor } | null>(null);
  const looksRef = useRef(looks); looksRef.current = looks;
  const [order, setOrder] = useState(() => arrange(saved, def));
  const [dragK, setDragK] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const navRef = useRef<HTMLElement>(null);
  const orderRef = useRef(order); orderRef.current = order;
  const busy = useRef(false), clickedAt = useRef(0), before = useRef<Map<string, DOMRect> | null>(null), noteT = useRef(0);
  const sig = `${def.join(",")}#${saved.join(",")}`;
  useEffect(() => { if (!busy.current) setOrder(arrange(saved, def)); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // the others glide into their new places (each from where it was a moment ago)
  useLayoutEffect(() => {
    const prev = before.current, nav = navRef.current;
    before.current = null;
    if (!prev || !nav || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    nav.querySelectorAll<HTMLElement>("[data-k]").forEach((el) => {
      const p = prev.get(el.dataset.k as string); if (!p) return;
      const r = el.getBoundingClientRect(), dx = p.left - r.left, dy = p.top - r.top;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 170, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }, [order]);

  const say = (t: string) => { setNote(t); clearTimeout(noteT.current); noteT.current = window.setTimeout(() => setNote(""), 2600); };
  const keep = async (next: string[], done: string) => {
    say("Keeping the order…");
    const r = await saveAdminNav(next).catch(() => null);
    say(r?.ok ? done : "That didn't keep. Check your connection and drag again.");
  };
  const place = (next: string[]) => {
    const nav = navRef.current;
    if (nav) before.current = new Map([...nav.querySelectorAll<HTMLElement>("[data-k]")].map((el) => [el.dataset.k as string, el.getBoundingClientRect()]));
    orderRef.current = next; setOrder(next);
  };

  function down(e: React.PointerEvent) {
    if (e.button !== 0 || busy.current) return;
    if ((e.target as Element).closest(".adm-more, input, button")) return;
    const el = (e.target as Element).closest<HTMLElement>(".adm-li[data-k]"), nav = navRef.current;
    const face = el?.querySelector<HTMLElement>(".adm-item");
    if (!el || !nav || !face) return;
    const k = el.dataset.k as string, id = e.pointerId, touch = e.pointerType !== "mouse", sx = e.clientX, sy = e.clientY, from = orderRef.current;
    const navCs = getComputedStyle(nav), row = navCs.display === "flex" && navCs.flexDirection.startsWith("row");
    let live = false, timer = 0, raf = 0, ghost: HTMLElement | null = null, ox = 0, oy = 0, z = 1, x = sx, y = sy;

    const paintGhost = () => { if (ghost) ghost.style.transform = `translate(${x - ox}px, ${y - oy}px) scale(${z}) rotate(-1.5deg)`; };
    const begin = () => {
      live = true; busy.current = true;
      setMenu(null);
      const r = face.getBoundingClientRect();
      z = face.offsetWidth ? r.width / face.offsetWidth : 1; ox = x - r.left; oy = y - r.top;
      ghost = face.cloneNode(true) as HTMLElement;
      ghost.classList.add("adm-ghost"); ghost.style.width = `${face.offsetWidth}px`;
      (el.closest(".adm") || document.body).appendChild(ghost);
      paintGhost();
      document.documentElement.classList.add("adm-sorting");
      setDragK(k);
      if (touch) navigator.vibrate?.(12);
      const roll = () => { // near the menu's ends it scrolls itself
        const r2 = nav.getBoundingClientRect(), edge = 40;
        const d = row ? (x < r2.left + edge ? -1 : x > r2.right - edge ? 1 : 0) : (y < r2.top + edge ? -1 : y > r2.bottom - edge ? 1 : 0);
        if (d) { if (row) nav.scrollLeft += d * 9; else nav.scrollTop += d * 9; aim(); }
        raf = requestAnimationFrame(roll);
      };
      raf = requestAnimationFrame(roll);
    };
    /** the link goes before or after whatever the pointer is over (by its middle), or to an end past the first or last */
    const aim = () => {
      const cur = orderRef.current, t = document.elementFromPoint(x, y)?.closest<HTMLElement>(".adm-nav [data-k]");
      let next: string[] | null = null;
      if (t && nav.contains(t) && t.dataset.k !== k) {
        const r = t.getBoundingClientRect(), after = row ? x > r.left + r.width / 2 : y > r.top + r.height / 2;
        next = cur.slice(); next.splice(next.indexOf(k), 1);
        const ti = indexOf(next, t.dataset.k as string);
        if (ti < 0) return;
        next.splice(after ? ti + 1 : ti, 0, k);
      } else if (!t) {
        const all = nav.querySelectorAll<HTMLElement>("[data-k]");
        if (!all.length) return;
        const first = all[0].getBoundingClientRect(), last = all[all.length - 1].getBoundingClientRect();
        const pastEnd = row ? x > last.right : y > last.bottom && y < nav.getBoundingClientRect().bottom, beforeStart = row ? x < first.left : y < first.top && y > nav.getBoundingClientRect().top;
        if (pastEnd) next = [...cur.filter((q) => q !== k), k];
        else if (beforeStart) next = [k, ...cur.filter((q) => q !== k)];
      }
      if (next && next.join() !== cur.join()) place(next);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      x = ev.clientX; y = ev.clientY;
      const far = Math.hypot(x - sx, y - sy);
      if (!live) {
        if (touch) { if (far > 10) end(false); return; }
        if (far < 6) return;
        begin();
      }
      ev.preventDefault();
      paintGhost(); aim();
    };
    const stopTouch = (ev: TouchEvent) => { if (live) ev.preventDefault(); }; // a finger dragging a link doesn't scroll the page
    const noMenu = (ev: Event) => ev.preventDefault(); // no "open link in new tab" menu from a long press
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape" && live) { place(from); end(false); } };
    const up = (ev: PointerEvent) => { if (ev.pointerId === id) end(ev.type === "pointerup"); };
    function end(drop: boolean) {
      clearTimeout(timer); cancelAnimationFrame(raf);
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      removeEventListener("touchmove", stopTouch); removeEventListener("keydown", key); el?.removeEventListener("contextmenu", noMenu);
      if (!live) return;
      clickedAt.current = Date.now(); // the click that follows a drop doesn't open the page
      ghost?.remove(); ghost = null; live = false; busy.current = false;
      document.documentElement.classList.remove("adm-sorting");
      setDragK(null);
      const now = orderRef.current;
      if (drop && now.join() !== from.join()) void keep(now, "Order kept on every device ✓");
      else if (!drop && now.join() !== from.join()) place(from);
    }
    addEventListener("pointermove", move, { passive: false });
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    addEventListener("touchmove", stopTouch, { passive: false });
    addEventListener("keydown", key);
    el.addEventListener("contextmenu", noMenu);
    if (touch) timer = window.setTimeout(begin, 380);
  }

  // ---------- the owner's own names, logos, pins and hidden links (NavMenu.tsx) ----------
  const putLook = (k: string, patch: NavLook | null) => {
    const cur = { ...(looksRef.current[k] || {}), ...(patch || {}) } as Record<string, unknown>;
    for (const f of Object.keys(cur)) if (cur[f] === "" || cur[f] === false || cur[f] == null) delete cur[f];
    const next = { ...looksRef.current };
    if (!patch || !Object.keys(cur).length) delete next[k]; else next[k] = cur as NavLook;
    looksRef.current = next;
    say("Keeping it…");
    void onLooks(next).then((ok) => say(ok ? "Kept on every device ✓" : "That didn't keep. Check your connection and try again."));
  };
  const openMenu = (k: string, btn: HTMLElement) => {
    if (menu?.k === k) { setMenu(null); return; }
    const r = btn.getBoundingClientRect();
    setMenu({ k, anchor: { x: r.right + 8, y: r.top - 6, alt: r.left - 8 } });
  };
  const actsFor = (k: string, l?: NavLink): MenuActs => {
    const sec = l?.sec;
    return {
      put: (patch) => putLook(k, patch),
      rename: async (name, onSite) => {
        if (onSite && sec) {
          say("Renaming on the site…");
          const r = await renameSectionOnSite(sec.id, name);
          if (!r.ok) { say(r.error); return false; }
          if (looksRef.current[k]?.label) putLook(k, { label: "" });
          router.refresh(); say("Renamed here and on the site ✓");
          return true;
        }
        putLook(k, { label: name === (l?.base?.label ?? l?.label) ? "" : name });
        return true;
      },
      siteVisible: (on) => {
        if (!sec) return;
        say(on ? "Showing it on the site…" : "Hiding it on the site…");
        void setSectionVisible(sec.id, on).then((r) => { say(r.ok ? (on ? "Showing on the site ✓" : "Hidden on the site ✓") : r.error); router.refresh(); });
      },
      duplicate: () => {
        if (!sec) return;
        say("Making a copy…");
        void copySection(sec.id).then((r) => { say(r.ok ? (r.note ?? "Copied ✓") : r.error); router.refresh(); });
      },
      remove: async () => {
        if (!sec) return false;
        say("Deleting…");
        const r = await deleteSectionFromMenu(sec.id);
        if (!r.ok) { say(r.error); return false; }
        say(binOn ? "Deleted. It's in the Recycle bin ✓" : "Deleted ✓");
        if (isOn(k)) router.push("/admin"); else router.refresh();
        return true;
      },
    };
  };
  const menuTarget = ((): MenuTarget | null => {
    if (!menu) return null;
    if (menu.k.startsWith(DIV)) return { k: menu.k, kind: "div", label: looks[menu.k]?.label ?? "" };
    const l = byHref.get(menu.k);
    return l ? { k: menu.k, kind: "link", link: l, locked: locked.includes(menu.k) } : null;
  })();

  const shown = (k: string) => k !== DIV && byHref.has(k);
  const pinned = order.filter((k) => shown(k) && looks[k]?.pin && !looks[k]?.hidden);
  const hiddenKs = order.filter((k) => shown(k) && looks[k]?.hidden);
  const goneDivs = Object.keys(looks).filter((k) => k.startsWith(DIV) && looks[k].hidden);
  const custom = order.join() !== def.join();
  const row = (k: string, drag: boolean) => {
    const l = byHref.get(k);
    return l ? <Row key={k} k={k} l={l} on={isOn(k)} lifted={dragK === k} drag={drag} pin={!!looks[k]?.pin} open={menu?.k === k} onMore={openMenu} /> : null;
  };
  let d = 0;
  return (
    <nav ref={navRef} className={`adm-nav${dragK ? " sorting" : ""}`} onPointerDown={down}
      onClickCapture={(e) => { if (Date.now() - clickedAt.current < 450) { e.preventDefault(); e.stopPropagation(); } }}
      onContextMenu={(e) => {
        if (e.defaultPrevented || dragK) return;
        const t = (e.target as Element).closest<HTMLElement>("[data-m]");
        if (!t || !navRef.current?.contains(t)) return;
        e.preventDefault();
        setMenu({ k: t.dataset.m as string, anchor: { x: e.clientX + 4, y: e.clientY - 4, alt: e.clientX - 4 } });
      }}
      onDragStart={(e) => e.preventDefault()}>
      {pinned.length > 0 && <div className="adm-pinned" aria-label="Pinned">{pinned.map((k) => row(k, false))}</div>}
      {order.map((k) => {
        if (k === DIV) {
          const dk = `${DIV}${d++}`, lk = looks[dk];
          return (
            <div key={dk} data-k={dk} data-m={lk?.hidden ? undefined : dk} className={`adm-divider${lk?.label && !lk.hidden ? " named" : ""}${lk?.hidden ? " gone" : ""}${menu?.k === dk ? " menu-open" : ""}`}>
              {lk?.label && !lk.hidden && <span>{lk.label}</span>}
              {!lk?.hidden && <button type="button" className="adm-more" aria-label="Divider options: name the group or remove the line" title="Name this group or remove the line" onClick={(e) => openMenu(dk, e.currentTarget)}><i className="ti ti-dots" /></button>}
            </div>
          );
        }
        if (looks[k]?.pin || looks[k]?.hidden) return null;
        return row(k, true);
      })}
      {tail}
      {hiddenKs.length > 0 && (
        <details className="adm-hiddenbox">
          <summary><i className="ti ti-eye-off" />Hidden ({hiddenKs.length})</summary>
          {hiddenKs.map((k) => {
            const l = byHref.get(k) as NavLink;
            return (
              <div key={k} className="adm-li hid">
                <a href={l.href} draggable={false} className={`adm-item ${isOn(k) ? "on" : ""}`}><NavLogo l={l} /><span className="adm-lbl">{l.label}</span></a>
                <button type="button" className="adm-more show" onClick={() => putLook(k, { hidden: false })} title="Show it in the menu again" aria-label={`Show ${l.label} in the menu again`}><i className="ti ti-eye" /></button>
              </div>
            );
          })}
        </details>
      )}
      {(custom || note || goneDivs.length > 0) && (
        <div className="adm-navfoot">
          {note ? <span className="adm-navnote" role="status">{note}</span> : (
            <>
              {custom && <button type="button" className="adm-navreset" onClick={() => { place(def); void keep([], "Usual order back ✓"); }} title="Put the menu back in the order the dashboard comes with"><i className="ti ti-arrow-back-up" />Usual order</button>}
              {goneDivs.length > 0 && <button type="button" className="adm-navreset" onClick={() => goneDivs.forEach((k) => putLook(k, { hidden: false }))} title="Bring back the divider lines you removed"><i className="ti ti-separator" />Bring back lines ({goneDivs.length})</button>}
            </>
          )}
        </div>
      )}
      {menu && menuTarget && (
        <NavMenu key={menu.k} target={menuTarget} anchor={menu.anchor} look={looks[menu.k]} binOn={binOn}
          onClose={() => setMenu(null)} acts={actsFor(menu.k, menuTarget.kind === "link" ? menuTarget.link : undefined)} />
      )}
    </nav>
  );
}

function Row({ k, l, on, lifted, drag, pin, open, onMore }: { k: string; l: NavLink; on: boolean; lifted: boolean; drag: boolean; pin: boolean; open: boolean; onMore: (k: string, btn: HTMLElement) => void }) {
  return (
    <div className={`adm-li${on ? " on" : ""}${open ? " menu-open" : ""}`} data-k={drag ? k : undefined} data-m={k}>
      <a href={l.href} draggable={false} className={`adm-item ${on ? "on" : ""} ${l.hidden ? "hidden-sec" : ""} ${lifted ? "lifted" : ""}`}
        title={`${l.hidden ? "Hidden from the site · " : ""}${drag ? "Drag to move · " : ""}right-click or ⋯ for more`}>
        <NavLogo l={l} /><span className="adm-lbl">{l.label}</span>{l.hidden && <i className="ti ti-eye-off" style={{ fontSize: 12 }} />}
        {pin && <i className="ti ti-pin pinmark" aria-label="Pinned" />}
        {!!l.badge && <span className="badge">{l.badge}</span>}
        {drag && !l.badge && <i className="ti ti-grip-vertical grip" aria-hidden="true" />}
      </a>
      <button type="button" className="adm-more" aria-label={`Options for ${l.label}`} aria-haspopup="menu" aria-expanded={open} title="Rename, logo, hide…" onClick={(e) => onMore(k, e.currentTarget)}><i className="ti ti-dots" /></button>
    </div>
  );
}

const SIDE = { min: 170, max: 400, base: 214 };
/** the handle on the menu's right edge: drag to make the menu wider or narrower, double-click for the usual width, or the arrow keys */
export function SideSizer() {
  const [w, setW] = useState(SIDE.base);
  useEffect(() => { setW(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--side-w")) || SIDE.base); }, []);
  const apply = (v: number) => {
    const n = Math.round(Math.min(SIDE.max, Math.max(SIDE.min, v))), h = document.documentElement.style;
    h.setProperty("--side-w", `${n}px`); h.setProperty("--side-z", (n / SIDE.base).toFixed(4));
    return n;
  };
  const keep = (n: number) => { setW(n); try { if (n === SIDE.base) localStorage.removeItem("lc_admin_side"); else localStorage.setItem("lc_admin_side", String(n)); } catch {} };
  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.preventDefault();
    const side = e.currentTarget.parentElement as HTMLElement, sx = e.clientX, sw = side.getBoundingClientRect().width;
    let n = sw, raf = 0, x = sx;
    e.currentTarget.setPointerCapture(e.pointerId);
    document.documentElement.classList.add("adm-resizing");
    const move = (ev: PointerEvent) => { x = ev.clientX; if (!raf) raf = requestAnimationFrame(() => { raf = 0; n = apply(sw + x - sx); }); };
    const up = () => {
      cancelAnimationFrame(raf); n = apply(sw + x - sx); keep(n);
      document.documentElement.classList.remove("adm-resizing");
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }
  return (
    <div className="adm-sizer" role="separator" aria-orientation="vertical" aria-label="Menu width" aria-valuemin={SIDE.min} aria-valuemax={SIDE.max} aria-valuenow={w} tabIndex={0}
      title="Drag to make the menu wider or narrower · double-click for the usual size"
      onPointerDown={down} onDoubleClick={() => keep(apply(SIDE.base))}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 40 : 10, v = e.key === "ArrowRight" ? w + step : e.key === "ArrowLeft" ? w - step : e.key === "Home" ? SIDE.min : e.key === "End" ? SIDE.max : null;
        if (v === null) return; e.preventDefault(); keep(apply(v));
      }}>
      <span className="adm-sizer-knob" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg>
      </span>
    </div>
  );
}
