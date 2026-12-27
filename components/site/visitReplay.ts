// The visitor log's light replay (2026-12-27): not a film and not a copy of the page, only where the pointer was, where a tap landed and how
// far down the page the visitor was, so the dashboard can play them over the real site (components/admin/visitors/ReplayBox.tsx). What's typed
// is never read, and neither is what a button or box says: a tap on a card notes the card's own address, nothing else.
//
// - A sample is a list of whole numbers, [ms since the page began, what, x, y, key]: 0 the pointer, 1 a tap (x and y in thousandths of the
//   screen), 2 the middle of the screen (y in ten-thousandths of the section it's in, so it lands on the same place on another size of screen).
// - The pointer is noted 8 times a second at most, and only once it has moved; nothing here runs per frame or measures during one.
// - It goes along with the recorder's own check-ins (visitLogEngine.ts), in chunks that are sent again until the server has them.
import { pageY } from "./fx";
import type { VChunk } from "@/lib/visits";

const EVERY = 120, MOST = 150_000, SEND = 24_000; // the most one page keeps and one check-in carries, in letters
const k1000 = (v: number, of: number) => Math.min(1000, Math.max(0, Math.round((v / Math.max(1, of)) * 1000)));

export function startReplay(began: number) {
  let keys: string[] = [], ev: number[][] = [], n = 0, size = 0, w = innerWidth, h = innerHeight, full = false;
  let queue: VChunk[] = [];
  const t = () => Math.max(0, Math.round(Date.now() - began));
  const key = (k: string) => { let i = keys.indexOf(k); if (i < 0) i = keys.push(k) - 1; return i; };
  const add = (e: number[]) => { if (full) return; ev.push(e); size += 18; if (size > MOST) full = true; };

  // where each section is, measured when something changed its size and never while a frame is being made
  const secs = [...document.querySelectorAll<HTMLElement>("#hero, section.chap[id]")];
  let at: { id: string; top: number; high: number }[] = [], stale = true;
  const ro = new ResizeObserver(() => { stale = true; });
  ro.observe(document.body);
  const measure = () => { stale = false; const y = pageY(); at = secs.map((s) => { const r = s.getBoundingClientRect(); return { id: s.id, top: r.top + y, high: r.height }; }).filter((s) => s.high > 0); };

  let px = 0, py = 0, moved = false, mx = -99, my = -99, lastY = -1;
  const move = (e: PointerEvent) => { if (e.pointerType !== "touch") { px = e.clientX; py = e.clientY; moved = true; } };
  const tap = (e: MouseEvent) => {
    if (!e.isTrusted || (!e.clientX && !e.clientY)) return; // Enter on a button isn't a tap
    const el = e.target as Element | null, box = el?.closest?.(".scroll-wrap, .card-foot")?.parentElement ?? null;
    const href = (el?.closest?.("a.card-link") ?? box?.querySelector("a.card-link"))?.getAttribute("href") ?? "";
    look();
    add([t(), 1, k1000(e.clientX, innerWidth), k1000(e.clientY, innerHeight), ...(/^\/s\/[\w-]{1,80}\/\d{1,9}$/.test(href) ? [key(`c:${href}`)] : [])]);
  };
  function look() {
    if (document.hidden || full) return;
    if (innerWidth !== w) { cut(); w = innerWidth; h = innerHeight; lastY = -1; stale = true; }
    const y = Math.round(pageY());
    if (y !== lastY) {
      lastY = y;
      if (stale) measure();
      const mid = y + innerHeight / 2, s = at.find((q) => mid >= q.top && mid < q.top + q.high);
      if (s) add([t(), 2, 0, Math.round(((mid - s.top) / s.high) * 10_000), key(`s:${s.id}`)]);
      else add([t(), 2, 0, Math.round((mid / Math.max(1, document.documentElement.scrollHeight)) * 10_000), key("d")]);
    }
    if (moved) { moved = false; const x = k1000(px, innerWidth), q = k1000(py, innerHeight); if (Math.abs(x - mx) + Math.abs(q - my) > 5) { mx = x; my = q; add([t(), 0, x, q]); } }
  }
  /** what's been noted so far becomes a chunk, waiting to be sent */
  function cut() { if (!ev.length) return; queue.push({ n: n++, w, h, k: keys, e: ev }); keys = []; ev = []; }

  addEventListener("pointermove", move, { passive: true, capture: true });
  addEventListener("click", tap, { passive: true, capture: true });
  const timer = window.setInterval(look, EVERY);
  look();
  return {
    /** the chunks to send with this check-in; `got` is called with them once the server has them */
    take() { look(); cut(); const out: VChunk[] = []; let sum = 0; for (const c of queue) { sum += c.e.length * 18 + 80; if (out.length && sum > SEND) break; out.push(c); } return out; },
    got(sent: VChunk[]) { queue = queue.filter((c) => !sent.includes(c)); },
    stop() { clearInterval(timer); ro.disconnect(); removeEventListener("pointermove", move, { capture: true }); removeEventListener("click", tap, { capture: true }); },
  };
}
