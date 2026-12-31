import { HOLD_MS, clamp, one, over, playHere, pointAt, startShows, wait, type Ctl, type Kit } from "./cardShows";
import { dotsPath, yearOf } from "@/lib/ideaCard";

/**
 * What G4's experiments do (IdeaCard.tsx draws them finished; ProjectFx.tsx downloads this): a page to shred and mend, a mic that brings up the next topic, a
 * mirror to read backwards writing in, a tank to drain, an Enter key, a stone that tells visitors about their own screen, lightning to lead, hours to slide,
 * a machine to feed. When they play by themselves is cardShows.ts: as the shelf's lamp reaches them.
 */
const list = (text: string | undefined): string[] => { try { const v = JSON.parse(text ?? "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
const id = <T extends Element = HTMLElement>(el: Element, key: string) => el.querySelector<T>(`[data-id="${key}"]`);
const pop = (el: Element | null) => el?.animate([{ transform: "scale(.8)", opacity: 0.2 }, { transform: "scale(1.04)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 300, easing: "ease-out" });

/** What a page can tell about the screen it's on, worked out here and kept here. "" when it can't. */
const SEES: Record<string, () => string> = {
  device() {
    const u = navigator.userAgent;
    if (/iPhone/.test(u)) return "an iPhone";
    if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "an iPad";
    if (/Android/.test(u)) return /Mobile/.test(u) ? "an Android phone" : "an Android tablet";
    return /Windows/.test(u) ? "a Windows computer" : /Macintosh/.test(u) ? "a Mac" : /CrOS/.test(u) ? "a Chromebook" : /Linux/.test(u) ? "a Linux computer" : "";
  },
  time() { const d = new Date(), h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 4 || h >= 21 ? "at night" : h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : "in the evening"}`; },
  language() { try { return new Intl.DisplayNames(["en"], { type: "language" }).of(navigator.language.split("-")[0]) ?? ""; } catch { return ""; } },
  place() { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return z.includes("/") && !z.startsWith("Etc/") ? z.split("/").pop()!.replace(/_/g, " ") : ""; } catch { return ""; } },
  screen: () => `${window.screen.width} by ${window.screen.height}`,
  minutes() { const m = Math.floor(performance.now() / 60000); return m < 1 ? "less than a minute" : m === 1 ? "a minute" : `${m} minutes`; },
};
/** A line with the visitor's own details in place of its {words}; "" if one of them can't be worked out. */
function seen(line: string) {
  let missing = false;
  const out = line.replace(/\{(\w+)\}/g, (all, k: string) => { const v = SEES[k]?.() ?? ""; if (!v) missing = true; return v || all; });
  return missing ? "" : out;
}

const cards: Record<string, (k: Kit) => Ctl> = {
  /** pressed, the page falls into strips; pressed again, they find their places */
  shred(k) {
    const btn = one(k.el, ".id-go");
    const cut = (yes: boolean) => { k.el.classList.toggle("id-cut", yes); if (btn) btn.textContent = (yes ? btn.dataset.b : btn.dataset.a) ?? ""; };
    if (btn) k.on(btn, "click", () => { k.used(); cut(!k.el.classList.contains("id-cut")); });
    return { async show(ok) { await wait(500); if (ok()) cut(true); await wait(1900); if (ok()) cut(false); await wait(1100); }, rest: () => cut(false) };
  },

  /** each press on the mic goes on air with the next thing they talk about */
  studio(k) {
    const mic = one(k.el, ".id-mic"), say = id(k.el, "topic"), no = id(k.el, "no"), says = list(say?.dataset.says);
    let at = 0, timer = 0;
    const live = (on: boolean, ms = 0) => { clearTimeout(timer); k.el.classList.toggle("id-live", on); if (on && ms) timer = window.setTimeout(() => live(false), ms); };
    const go = (i: number) => {
      if (!says.length || !say) return;
      at = i % says.length;
      say.textContent = says[at];
      if (no) no.textContent = `${at + 1}/${says.length}`;
      if (k.lively()) say.animate([{ transform: "translateY(9px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
    };
    if (mic) k.on(mic, "click", () => { k.used(); live(true, 5000); go(at + 1); });
    return {
      async show(ok) { live(true); for (let i = 1; i <= Math.min(2, says.length - 1); i++) { await wait(1500); if (!ok()) return; go(i); } await wait(1500); if (ok()) { go(0); live(false); } },
      rest() { live(false); if (at) go(0); },
      off: () => clearTimeout(timer),
    };
  },

  /** the mirror goes where the mouse or a finger is, and turns the letters under it the right way round */
  mirrorink(k) {
    const box = one(k.el, ".id-folio"), mir = one(k.el, ".id-mir"), glass = one(k.el, ".id-glass"), gin = one(k.el, ".id-gin"), rim = one(k.el, ".id-rim");
    let w = 0, g = 0, back = 0;
    const size = () => { w = mir?.clientWidth ?? 0; g = glass?.offsetWidth ?? 0; };
    const to = (x: number) => {
      if (!glass || !gin || !rim || !w) return;
      const c = clamp(x * w, g / 2 - 6, w - g / 2 + 6);
      glass.style.transform = rim.style.transform = `translateX(${(c - g / 2).toFixed(1)}px)`;
      gin.style.transform = `translateX(${(c - w + g / 2).toFixed(1)}px)`; // a reflection: it slides twice as fast as the glass
    };
    const home = () => { if (glass && gin && rim) glass.style.transform = gin.style.transform = rim.style.transform = ""; };
    if (box) {
      k.on(box, "pointerenter", () => { clearTimeout(back); size(); });
      pointAt(k, box, (x) => { if (!w) size(); clearTimeout(back); to(x); }, () => { back = window.setTimeout(home, 2500); });
    }
    return {
      async show(ok) {
        size();
        const pts = [0.5, 0.2, 0.8, 0.5], n = pts.length - 1;
        await over(4200, ok, (p) => { const q = Math.min(n - 0.001, p * n), i = q | 0, u = q - i, e = u * u * (3 - 2 * u); to(pts[i] + (pts[i + 1] - pts[i]) * e); });
        if (ok()) home();
      },
      rest: home,
      off: () => clearTimeout(back),
    };
  },

  /** every question takes a share of the tank; the last one empties it, and then it can be filled again */
  tank(k) {
    const btn = one(k.el, ".id-go"), q = id(k.el, "q"), water = one<HTMLElement>(k.el, ".id-water"), drip = one(k.el, ".id-drip"), says = list(q?.dataset.says), all = Math.max(2, says.length);
    let n = 0, timer = 0;
    const say = (text: string) => { if (q && text) { q.textContent = text; if (k.lively()) pop(q); } };
    const level = () => { if (water) water.style.transform = n ? `translateY(${(14 + (84 * n) / all).toFixed(1)}%)` : ""; if (btn) btn.textContent = (n >= all ? btn.dataset.b : btn.dataset.a) ?? ""; };
    const fill = () => { clearTimeout(timer); n = 0; level(); if (q && says[0]) q.textContent = says[0]; };
    const ask = () => {
      if (n >= all) { fill(); return; }
      n++;
      say(says[n % says.length] ?? "");
      level();
      if (k.lively()) drip?.animate([{ opacity: 1, transform: "none" }, { opacity: 1, transform: "translateY(20px)", offset: 0.85 }, { opacity: 0, transform: "translateY(24px)" }], { duration: 380, iterations: 3, easing: "ease-in" });
      clearTimeout(timer);
      if (n >= all) timer = window.setTimeout(() => say(q?.dataset.end ?? ""), 1100);
    };
    if (btn) k.on(btn, "click", () => { k.used(); ask(); });
    return { async show(ok) { for (let i = 0; i < 2; i++) { await wait(i ? 1500 : 600); if (!ok()) return; ask(); } await wait(1700); if (ok()) fill(); await wait(900); }, rest: fill, off: () => clearTimeout(timer) };
  },

  /** Enter types the next line; after the last it starts over */
  retro(k) {
    const btn = one(k.el, ".id-enter"), term = one(k.el, ".id-term"), says = list(term?.dataset.says);
    let n = says.length, turn = 0;
    const put = async (to: number, slow: boolean, ok: () => boolean = () => true) => {
      if (!term) return;
      const mine = ++turn, text = says[to - 1] ?? "";
      n = to;
      term.replaceChildren(...says.slice(0, to).map((x) => { const p = document.createElement("p"); p.textContent = x; return p; }));
      const last = term.lastElementChild;
      if (!slow || !last) return;
      last.textContent = "";
      let shown = -1;
      await over(text.length * 26, () => ok() && mine === turn, (p) => { const c = Math.ceil(p * text.length); if (c !== shown) { shown = c; last.textContent = text.slice(0, c); } });
      if (mine === turn) last.textContent = text;
    };
    if (btn) k.on(btn, "click", () => { k.used(HOLD_MS + 1500); void put(n >= says.length ? 1 : n + 1, k.lively()); });
    return {
      async show(ok) { for (let i = 1; i <= says.length; i++) { if (!ok()) return; await put(i, true, ok); await wait(280); } },
      rest() { if (says.length) void put(says.length, false); },
    };
  },

  /** each touch, the mist turns and it says the next thing it sees */
  orb(k) {
    const btn = one(k.el, ".id-stone"), see = id(k.el, "see"), says = list(btn?.dataset.says), calm = see?.textContent ?? "";
    let at = -1, timer = 0;
    const stir = (ms: number) => { if (!k.lively()) return; clearTimeout(timer); k.el.classList.add("id-stir"); timer = window.setTimeout(() => k.el.classList.remove("id-stir"), ms); };
    const say = (text: string) => { if (!see) return; see.textContent = text; see.classList.toggle("s", text.length > 34); if (k.lively()) see.animate([{ opacity: 0, transform: "scale(.86)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "ease-out" }); };
    const next = () => { for (let i = 0; i < says.length; i++) { at = (at + 1) % says.length; const text = seen(says[at]); if (text) { say(text); return; } } };
    if (btn) k.on(btn, "click", () => { k.used(HOLD_MS + 2000); stir(1500); next(); });
    return { async show() { stir(3200); await wait(3300); }, rest() { clearTimeout(timer); k.el.classList.remove("id-stir"); if (at >= 0 && see) { at = -1; see.textContent = calm; see.classList.toggle("s", calm.length > 34); } }, off: () => clearTimeout(timer) };
  },

  /** lightning from the top of the coil to the mouse or a finger, or all about when it's switched on; the bulb needs no wire */
  coil(k) {
    const room = one(k.el, ".id-room"), tower = one<Element>(k.el, ".id-tower"), sky = one<HTMLCanvasElement>(k.el, ".id-sky"), btn = one(k.el, ".id-go"), ctx = sky?.getContext("2d") ?? null;
    let w = 0, h = 0, ox = 0, oy = 0, raf = 0, drawn = 0, until = 0, storm = false, tx = 0, ty = 0;
    const size = () => {
      if (!room || !tower || !sky || !ctx) return;
      const r = room.getBoundingClientRect(), t = tower.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = room.clientWidth; h = room.clientHeight;
      const z = r.width / (w || 1) || 1;
      ox = (t.left + t.width / 2 - r.left) / z; oy = (t.top + t.height * 0.11 - r.top) / z;
      if (sky.width !== Math.round(w * dpr) || sky.height !== Math.round(h * dpr)) { sky.width = Math.round(w * dpr); sky.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = ctx.lineJoin = "round";
    };
    /** a crooked way from one point to another: every stretch is bent in its middle, again and again */
    const crooked = (x1: number, y1: number, x2: number, y2: number, bend: number) => {
      let pts: [number, number][] = [[x1, y1], [x2, y2]];
      for (let b = bend; b > 2.5; b /= 2) pts = pts.flatMap((a, i) => { const c = pts[i + 1]; return c ? [a, [(a[0] + c[0]) / 2 + (Math.random() - 0.5) * b, (a[1] + c[1]) / 2 + (Math.random() - 0.5) * b] as [number, number]] : [a]; });
      return pts;
    };
    const line = (pts: [number, number][], thick: number) => {
      if (!ctx) return;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (const [width, colour] of [[thick * 5, "rgba(120,190,255,.16)"], [thick * 2.2, "rgba(150,215,255,.42)"], [thick, "#f3fbff"]] as const) { ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.stroke(); }
    };
    const strike = () => {
      if (!ctx || !w) return;
      ctx.clearRect(0, 0, w, h);
      const ends: [number, number][] = storm ? Array.from({ length: 3 }, (_, i) => { const a = (i * 2.1 + Math.random() * 2.1) - 0.4, far = 0.35 + Math.random() * 0.6; return [ox + Math.cos(a) * w * far * 0.6, oy + Math.sin(a) * h * far * 0.7]; }) : [[tx, ty]];
      for (const [x, y] of ends) {
        const main = crooked(ox, oy, x, y, Math.hypot(x - ox, y - oy) * 0.42);
        line(main, 1.9);
        const from = main[Math.floor(main.length * (0.35 + Math.random() * 0.4))];
        if (from) line(crooked(from[0], from[1], from[0] + (Math.random() - 0.5) * 70, from[1] + Math.random() * 46, 22), 1);
      }
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; storm = false; until = 0; ctx?.clearRect(0, 0, w, h); k.el.classList.remove("id-storm"); btn?.setAttribute("aria-pressed", "false"); };
    // a new bolt about eight times a second, thin and in one place: alive, but nothing on the screen flashes
    const loop = (t: number) => {
      if (t > until) return stop();
      if (t - drawn > 125 && !document.documentElement.classList.contains("scrolling")) { drawn = t; strike(); }
      raf = requestAnimationFrame(loop);
    };
    const run = (ms: number) => {
      until = Math.max(until, performance.now() + ms);
      if (raf) return;
      size();
      k.el.classList.add("id-storm");
      if (!k.lively()) { strike(); raf = window.setTimeout(stop, ms) as unknown as number; return; }
      drawn = 0;
      raf = requestAnimationFrame(loop);
    };
    if (room) pointAt(k, room, (x, y) => { if (!w) size(); storm = false; tx = x * w; ty = y * h; run(700); }, () => {});
    if (btn) k.on(btn, "click", () => { k.used(); if (storm) return stop(); storm = true; btn.setAttribute("aria-pressed", "true"); run(4000); });
    return { async show(ok) { await wait(400); if (!ok()) return; storm = true; run(2600); await wait(2700); }, rest: stop, play(on) { if (!on) stop(); }, off: stop };
  },

  /** sliding the hours fills the year's days */
  dots(k) {
    const input = one<HTMLInputElement>(k.el, ".id-hours input"), gone = id<SVGPathElement>(k.el, "gone"), h = id(k.el, "h"), hw = id(k.el, "hw"), days = id(k.el, "days"), until = id(k.el, "until");
    const start = Number(input?.defaultValue ?? 5);
    let now = start;
    const set = (hours: number) => {
      if (hours === now) return;
      now = hours;
      const y = yearOf(hours);
      gone?.setAttribute("d", dotsPath(y.days));
      if (h) h.textContent = String(hours);
      if (hw) hw.textContent = hours === 1 ? "hour" : "hours";
      if (days) days.textContent = String(y.days);
      if (until) until.textContent = y.until;
      input?.setAttribute("aria-valuetext", `${hours} hours a day, ${y.days} days a year`);
    };
    const home = () => { if (input) input.value = String(start); set(start); };
    if (input) {
      k.on(input, "pointerdown", () => k.used());
      k.on(input, "input", () => { k.used(); set(Number(input.value)); });
    }
    return {
      async show(ok) { await wait(300); await over(2400, ok, (p) => { const v = Math.round(start * (1 - Math.pow(1 - p, 3)) * 2) / 2; if (input) input.value = String(v); set(v); }); if (ok()) home(); },
      rest: home,
    };
  },

  /** a book flies off the pile into its mouth; it chews, spits paper and says something */
  muncher(k) {
    const btn = one(k.el, ".id-go"), bot = one(k.el, ".id-bot"), jaw = one(k.el, ".id-jaw"), fly = one(k.el, ".id-fly"), pile = one(k.el, ".id-pile"), say = id(k.el, "say"), num = id(k.el, "n");
    const says = list(say?.dataset.says), names = list(pile?.dataset.names), books = Array.from(k.el.querySelectorAll<HTMLElement>(".id-bk")), bits = Array.from(k.el.querySelectorAll<HTMLElement>(".id-bits i"));
    let n = 0, turn = 0, busy = false;
    const label = () => books.forEach((b, i) => { if (names.length) b.textContent = names[(n + i) % names.length]; });
    const talk = () => { if (!say || says.length < 2) return; say.textContent = says[1 + ((n - 1) % (says.length - 1))]; if (k.lively()) pop(say); };
    const feed = async () => {
      if (busy) return;
      const mine = ++turn;
      if (k.lively() && bot && fly && books[0]) {
        busy = true;
        // where the book starts and where the mouth is, asked once before anything moves
        const r = bot.getBoundingClientRect(), b = books[0].getBoundingClientRect(), z = r.width / (bot.offsetWidth || 1) || 1;
        const x = (b.left - r.left) / z, y = (b.top - r.top) / z, mx = (r.width / z - b.width / z) / 2, my = (r.height / z) * 0.66 - b.height / z / 2;
        fly.textContent = names.length ? names[n % names.length] : "";
        fly.style.width = `${(b.width / z).toFixed(1)}px`;
        books[0].style.opacity = "0";
        await fly.animate([
          { opacity: 1, transform: `translate(${x}px, ${y}px)` },
          { opacity: 1, transform: `translate(${(x + mx) / 2}px, ${Math.min(y, my) - 34}px) rotate(-14deg)`, offset: 0.5 },
          { opacity: 1, transform: `translate(${mx}px, ${my}px) rotate(4deg) scale(.86)`, offset: 0.88 },
          { opacity: 0, transform: `translate(${mx}px, ${my + 12}px) scale(.6)` },
        ], { duration: 780, easing: "cubic-bezier(.4,.1,.5,1)" }).finished.catch(() => {});
        books[0].style.opacity = "";
        busy = false;
        if (mine !== turn) return;
        jaw?.animate([{ transform: "none" }, { transform: "translateY(-6%)" }, { transform: "none" }], { duration: 210, iterations: 5, easing: "ease-in-out" });
        bits.forEach((d, i) => { const side = i % 2 ? 1 : -1, far = 18 + Math.random() * 52; d.animate([{ opacity: 1, transform: "none" }, { opacity: 1, transform: `translate(${side * far}px, ${-14 - Math.random() * 22}px) rotate(${side * 120}deg)`, offset: 0.35 }, { opacity: 0, transform: `translate(${side * far * 1.5}px, ${34 + Math.random() * 20}px) rotate(${side * 300}deg)` }], { duration: 900, delay: (i % 6) * 95, easing: "ease-out" }); });
      }
      n++;
      label();
      if (num) num.textContent = String(n);
      talk();
    };
    if (btn) k.on(btn, "click", () => { k.used(); void feed(); });
    return {
      async show(ok) { await wait(500); if (ok()) await feed(); await wait(1900); if (ok()) await feed(); await wait(1200); },
      rest() { turn++; n = 0; label(); if (num) num.textContent = "0"; if (say && says[0]) say.textContent = says[0]; },
    };
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "id-");
/** the live editor's Play button: this card's show, once */
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "id-", ok);
