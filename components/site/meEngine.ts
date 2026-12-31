import { HOLD_MS, one, over, playHere, pointAt, startShows, wait, type Ctl, type Kit } from "./cardShows";

/**
 * What G1's drawn cards do (MeCard.tsx draws them finished; ProjectFx.tsx downloads this): a toy that talks, a lantern to carry, a magnet to turn, a disc to
 * spin, an eye that follows, a dial to turn, couplets that write themselves, a bottle to spray. When and how often they play is cardShows.ts.
 */
const list = <T,>(text: string | undefined): T[] => { try { const v = JSON.parse(text ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const me = <T extends HTMLElement = HTMLElement>(el: Element, key: string) => el.querySelector<T>(`[data-me="${key}"]`);
let snowTile = "";
/** A tile of TV snow, drawn once and slid about. */
function snow() {
  if (snowTile) return snowTile;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  if (!x) return "";
  const d = x.createImageData(64, 64);
  for (let i = 0; i < d.data.length; i += 4) { const n = 40 + Math.random() * 200; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  return (snowTile = c.toDataURL());
}

const cards: Record<string, (k: Kit) => Ctl> = {
  /** pressed, the toy says its next line and the pack jumps */
  toybox(k) {
    const btn = one(k.el, ".me-try"), say = me(k.el, "say"), bub = one(k.el, ".me-bub"), toy = one(k.el, ".me-blister"), says = list<string>(btn?.dataset.says);
    let at = 0;
    const talk = (i: number) => {
      at = i % Math.max(1, says.length);
      if (say && says[at]) say.textContent = says[at];
      if (!k.lively()) return;
      bub?.animate([{ transform: "scale(.72)", opacity: 0.2 }, { transform: "scale(1.04)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      toy?.animate([0, -3, 3, -2, 2, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: 420, easing: "ease-in-out" });
    };
    if (btn) k.on(btn, "click", () => { k.used(); talk(at + 1); });
    return {
      async show(ok) { for (let i = 1; i <= Math.min(2, says.length - 1); i++) { await wait(i === 1 ? 700 : 2600); if (!ok()) return; talk(i); } await wait(2600); if (ok()) talk(0); },
    };
  },

  /** the lantern goes about the dark, then stops over the middle; the mouse or a finger carries it */
  lantern(k) {
    const box = one(k.el, ".me-dark"), lit = one(k.el, ".me-lit"), pic = one(k.el, ".me-litin"), lamp = one<HTMLElement>(k.el, ".me-lamp");
    let w = 0, h = 0, s = 0, back = 0;
    const size = () => { w = box?.clientWidth ?? 0; h = box?.clientHeight ?? 0; s = lit?.offsetWidth ?? 0; };
    const to = (x: number, y: number) => {
      if (!lit || !pic || !lamp || !w) return;
      const px = x * w, py = y * h;
      lit.style.transform = `translate(${(px - s / 2).toFixed(1)}px, ${(py - s / 2).toFixed(1)}px)`;
      pic.style.transform = `translate(${(s / 2 - px).toFixed(1)}px, ${(s / 2 - py).toFixed(1)}px)`;
      lamp.style.transform = `translate(${(px - 17).toFixed(1)}px, ${(py - 26).toFixed(1)}px)`;
    };
    const home = () => { k.el.classList.remove("me-moving"); if (lit && pic && lamp) lit.style.transform = pic.style.transform = lamp.style.transform = ""; };
    if (box && lit) {
      k.on(box, "pointerenter", () => { clearTimeout(back); size(); });
      pointAt(k, box, (x, y) => { if (!w) size(); clearTimeout(back); k.el.classList.add("me-moving"); to(x, y); }, () => { back = window.setTimeout(home, 1200); });
    }
    return {
      async show(ok) {
        size();
        if (!w || !lit) return;
        k.el.classList.add("me-moving");
        const pts = [[0.5, 0.47], [0.22, 0.3], [0.4, 0.78], [0.78, 0.66], [0.72, 0.24], [0.5, 0.47]], n = pts.length - 1;
        await over(4800, ok, (p) => { const q = Math.min(n - 0.001, p * n), i = q | 0, u = q - i, e = u * u * (3 - 2 * u); to(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * e, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * e); });
        if (ok()) home();
      },
      rest: home,
      off: () => clearTimeout(back),
    };
  },

  /** each button turns the magnet to its own words */
  magnet(k) {
    const qs = Array.from(k.el.querySelectorAll<HTMLButtonElement>(".me-two button")), say = one(k.el, ".me-says"), bad = one(k.el, ".me-ws.b"), good = one(k.el, ".me-ws.g");
    const turn = (n: number) => {
      k.el.classList.toggle("me-bad", n === 1);
      qs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
      (n ? good : bad)?.setAttribute("aria-hidden", "true"); (n ? bad : good)?.removeAttribute("aria-hidden");
      if (say) say.textContent = qs[n]?.dataset.say ?? "";
    };
    qs.forEach((b, i) => k.on(b, "click", () => { k.used(); turn(i); }));
    return { async show(ok) { if (qs.length < 2) return; await wait(900); if (ok()) turn(1); await wait(2600); if (ok()) turn(0); }, rest() { if (qs.length > 1) turn(0); } };
  },

  /** Play spins the disc and counts how often it's been round the song */
  discman(k) {
    const btn = one(k.el, ".me-play"), count = me(k.el, "count"), track = me(k.el, "track");
    let n = 0, timer = 0, mine = false;
    const set = (on: boolean) => {
      clearInterval(timer);
      k.el.classList.toggle("me-spin", on && k.lively());
      btn?.setAttribute("aria-pressed", String(on)); btn?.setAttribute("aria-label", on ? "Pause" : "Play");
      if (track) track.textContent = on ? "PLAYING" : "TRACK 01";
      if (on) { const more = () => { n++; if (count) count.textContent = `REPEAT ${n}`; }; more(); timer = window.setInterval(() => { if (!document.documentElement.classList.contains("scrolling")) more(); }, 1900); }
    };
    if (btn) k.on(btn, "click", () => { k.used(HOLD_MS + 4000); mine = btn.getAttribute("aria-pressed") !== "true"; set(mine); });
    return {
      async show(ok) { if (mine) return; set(true); for (let i = 0; i < 20 && ok(); i++) await wait(350); if (!mine) set(false); },
      play(on) { if (!on) { mine = false; set(false); } },
      off: () => clearInterval(timer),
    };
  },

  /** the eye looks at the mouse (or the last tap), blinks, and the book opens when pressed */
  novel(k) {
    const book = one(k.el, ".me-bk"), iris = one<HTMLElement>(k.el, ".me-iris"), lid = one(k.el, ".me-lidtop");
    let r: DOMRect | null = null, at = 0, on = false;
    const look = (x: number, y: number) => { if (iris) iris.style.transform = `translate(${(x * 34).toFixed(1)}%, ${(y * 17).toFixed(1)}%)`; };
    const blink = () => { if (k.lively()) lid?.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)", offset: 0.45 }, { transform: "scaleY(0)" }], { duration: 260, easing: "ease-in-out" }); };
    const open = (yes?: boolean) => { const is = k.el.classList.toggle("me-open", yes); book?.setAttribute("aria-expanded", String(is)); };
    const see = (e: PointerEvent) => {
      if (!on || !iris || document.documentElement.classList.contains("scrolling")) return;
      if (!r || performance.now() - at > 300) { r = book?.getBoundingClientRect() ?? null; at = performance.now(); }
      if (!r) return;
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2), d = Math.hypot(x, y) || 1, far = Math.min(1, d / 170);
      look((x / d) * far, (y / d) * far);
    };
    if (iris) { iris.style.transition = "transform .16s ease-out"; k.on(window, "pointermove", see, { passive: true }); k.on(window, "pointerdown", see, { passive: true }); }
    if (book) k.on(book, "click", () => { k.used(HOLD_MS + 2000); open(); });
    return {
      async show(ok) {
        for (const [x, y] of [[-1, 0.2], [1, 0], [0.2, -1], [0, 0]]) { if (!ok()) return; look(x, y); await wait(620); }
        if (!ok()) return;
        blink(); await wait(650);
        if (ok()) open(true);
        await wait(3000);
        if (ok()) open(false);
      },
      play(is) { on = is; r = null; if (!is) { open(false); look(0, 0); } },
    };
  },

  /** the dial: snow, then the next channel; the pictures come first and the test card last */
  telly(k) {
    const btn = one(k.el, ".me-tv"), strip = one(k.el, ".me-chs"), flake = one(k.el, ".me-snow"), knob = me(k.el, "knob"), n = strip?.children.length ?? 0;
    let at = 0, turns = 0, timer = 0;
    const go = (i: number, ms = 420) => {
      if (!strip || !n) return;
      if (flake && !flake.style.backgroundImage) flake.style.backgroundImage = `url(${snow()})`;
      at = i % n; turns++;
      if (knob) knob.style.transform = `rotate(${turns * 62}deg)`;
      clearTimeout(timer);
      const land = () => { strip.style.transform = at ? `translateY(${-100 * at}%)` : ""; k.el.classList.remove("me-static"); };
      if (!k.lively()) return land();
      k.el.classList.add("me-static");
      timer = window.setTimeout(land, ms);
    };
    if (btn) k.on(btn, "click", () => { k.used(); go(at + 1); });
    const clear = () => { clearTimeout(timer); at = 0; if (strip) strip.style.transform = ""; k.el.classList.remove("me-static"); };
    return { async show(ok) { go(n - 1, 1200); await wait(2300); if (ok()) go(0, 900); await wait(1300); }, rest: clear, off: () => clearTimeout(timer) };
  },

  /** a pen writes the couplet a word at a time; Next (or a tap on the page) writes the next one */
  couplet(k) {
    const page = one(k.el, ".me-page"), box = one(k.el, ".me-vs"), p = me(k.el, "verse"), by = me(k.el, "by"), no = me(k.el, "no"), pen = one<HTMLElement>(k.el, ".me-pen"), next = one(k.el, ".me-next");
    const all = list<{ lines: string[]; by: string }>(box?.dataset.verses);
    let at = 0, turn = 0;
    const fit = (lines: string[]) => { const most = Math.max(...lines.map((x) => x.length), 0); box?.classList.toggle("long", most > 34 || lines.length > 2); box?.classList.toggle("vlong", most > 64 || lines.length > 3); };
    const put = async (i: number, slow: boolean, ok: () => boolean) => {
      const v = all[i];
      if (!v || !p || !page) return;
      const mine = ++turn;
      at = i;
      fit(v.lines);
      const words: HTMLElement[] = [];
      p.replaceChildren(...v.lines.map((line) => {
        const row = document.createElement("span");
        row.className = "me-vl";
        line.split(/\s+/).forEach((w, n) => { if (n) row.append(" "); const b = document.createElement(slow ? "i" : "span"); b.textContent = w; row.append(b); words.push(b); });
        return row;
      }));
      if (by) by.textContent = slow ? "" : v.by;
      if (no) no.textContent = `${i + 1} of ${all.length}`;
      if (!slow || !pen) return;
      // where each word ends, asked once before anything moves
      const zoom = page.getBoundingClientRect().width / (page.offsetWidth || 1) || 1, from = page.getBoundingClientRect(), ends = words.map((w) => { const q = w.getBoundingClientRect(); return [(q.right - from.left) / zoom, (q.bottom - from.top) / zoom]; });
      k.el.classList.add("me-writing");
      for (let n = 0; n < words.length; n++) {
        if (mine !== turn) return;
        if (!ok()) { words.forEach((w) => w.classList.add("w")); break; }
        words[n].classList.add("w");
        pen.style.transform = `translate(${ends[n][0].toFixed(0)}px, ${(ends[n][1] - 48).toFixed(0)}px)`;
        await wait(150 + words[n].textContent!.length * 12);
      }
      if (mine !== turn) return;
      if (by) by.textContent = v.by;
      await wait(250);
      if (mine === turn) k.el.classList.remove("me-writing");
    };
    const on = () => { k.used(HOLD_MS + 3000); void put((at + 1) % all.length, k.lively(), () => true); };
    if (page && all.length > 1) k.on(page, "click", on);
    if (all[0]) fit(all[0].lines);
    void next;
    return {
      show: (ok) => put(at, true, ok),
      rest() { k.el.classList.remove("me-writing"); if (all.length) void put(at, false, () => true); },
    };
  },

  /** a press on the bottle or the button: the cap goes down, a puff leaves it, and the next name is on the label */
  perfume(k) {
    const bot = one(k.el, ".me-bot"), btn = one(k.el, ".me-spr"), label = me(k.el, "label"), liq = one<HTMLElement>(k.el, ".me-liq"), drops = Array.from(k.el.querySelectorAll<HTMLElement>(".me-mist i")), names = list<string>(bot?.dataset.names);
    let at = 0, left = 0;
    const spray = (change: boolean) => {
      k.el.classList.add("me-press");
      setTimeout(() => k.el.classList.remove("me-press"), 140);
      left = (left + 1) % 7;
      if (liq) liq.style.transform = left ? `translateY(${left * 7}%)` : "";
      if (change && names.length > 1 && label) { at = (at + 1) % names.length; label.textContent = names[at]; }
      if (!k.lively()) return;
      drops.forEach((d, i) => {
        const a = (-34 + (i / (drops.length - 1)) * 52) * (Math.PI / 180), far = 95 + Math.random() * 120, x = Math.cos(a) * far, y = Math.sin(a) * far;
        d.animate([{ opacity: 0, transform: "scale(.2)" }, { opacity: 0.85, transform: `translate(${x * 0.55}px, ${y * 0.55}px) scale(1)`, offset: 0.3 }, { opacity: 0, transform: `translate(${x}px, ${y + 16}px) scale(2.6)` }], { duration: 900 + Math.random() * 500, delay: i * 9, easing: "cubic-bezier(.1,.7,.4,1)" });
      });
    };
    if (bot) k.on(bot, "click", () => { k.used(); spray(true); });
    if (btn) k.on(btn, "click", () => { k.used(); spray(true); });
    return { async show(ok) { await wait(500); if (ok()) spray(false); await wait(620); if (ok()) spray(false); await wait(1200); } };
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "me-");
/** the live editor's Play */
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "me-", ok);
