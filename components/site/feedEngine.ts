import { clamp, one, over, playHere, pointAt, startShows, wait, type Ctl, type Kit } from "./cardShows";

/**
 * What G5's drawn cards do (FeedCard.tsx and FeedPoll.tsx draw them finished; ProjectFx.tsx downloads this). A poll's votes move its drawing by themselves (app/feed.css);
 * here it only gets its moment of noise. The others answer their button: a pigeon flies, a door turns, apps fall, a man walks on, a cassette winds, fog comes
 * back over what was wiped, a stamp comes down, paper is crumpled and thrown, a ball is really played. When they play by themselves is cardShows.ts: as the
 * flying brain reaches them.
 */
const all = <T extends Element = HTMLElement>(el: Element, s: string) => Array.from(el.querySelectorAll<T>(s));
const id = (el: Element, key: string) => el.querySelector<HTMLElement>(`[data-id="${key}"]`);
const list = <T,>(text: string | undefined): T[] => { try { const v = JSON.parse(text ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const move = (el: Element | null | undefined, frames: Keyframe[], duration: number, o: KeyframeAnimationOptions = {}) => el?.animate(frames, { duration, easing: "ease-out", ...o });
const done = (a?: Animation) => (a ? a.finished.catch(() => {}) : Promise.resolve()) as Promise<unknown>;

/** the sound word, once over the card */
const pow = (k: Kit) => {
  if (k.lively()) move(one(k.el, ".fd-pow"), [{ opacity: 0, transform: "scale(.3) rotate(-16deg)" }, { opacity: 1, transform: "scale(1.14) rotate(5deg)", offset: 0.22 }, { opacity: 1, transform: "scale(1) rotate(-2deg)", offset: 0.7 }, { opacity: 0, transform: "scale(1.06) rotate(-2deg)" }], 950);
};
/** the card's own loops, for a while */
const runner = (k: Kit) => {
  let t = 0;
  const stop = () => { clearTimeout(t); k.el.classList.remove("fd-run"); };
  return { stop, go(ms: number) { clearTimeout(t); if (!k.lively()) return; k.el.classList.add("fd-run"); t = window.setTimeout(stop, ms); } };
};
/** waits, but not longer than the show may go on; false when it should stop */
const still = async (ms: number, ok: () => boolean) => { for (let t = 0; t < ms; t += 80) { if (!ok()) return false; await wait(Math.min(80, ms - t)); } return ok(); };

/** a poll: its loops when it's reached, and the sound word with a vote */
const poll = (k: Kit, ms: number, show?: (ok: () => boolean) => Promise<void>, voted?: () => void): Ctl => {
  const r = runner(k);
  for (const b of all(k.el, ".fd-vote")) k.on(b, "click", () => { k.used(); voted?.(); r.go(Math.min(ms, 3200)); pow(k); });
  return { async show(ok) { r.go(ms); if (show) await show(ok); else await still(ms, ok); }, rest: r.stop, off: r.stop };
};

const cards: Record<string, (k: Kit) => Ctl> = {
  cutter: (k) => poll(k, 4800),
  /** they strain; what the other one has to say comes up for a moment */
  wrestle(k) {
    const l = one(k.el, ".fd-say.l"), r = one(k.el, ".fd-say.r");
    return poll(k, 3400, async (ok) => {
      if (!(await still(1700, ok))) return;
      const other = getComputedStyle(l ?? k.el).opacity === "0" ? [r, l] : [l, r];
      move(other[0], [{ opacity: 1 }, { opacity: 0, offset: 0.08 }, { opacity: 0, offset: 0.92 }, { opacity: 1 }], 2400);
      move(other[1], [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1.06)", offset: 0.1 }, { opacity: 1, transform: "none", offset: 0.92 }, { opacity: 0, transform: "none" }], 2400);
      await still(2400, ok);
    });
  },
  stand: (k) => poll(k, 3000),
  /** the messages come in one by one, and it buzzes at each */
  buzzer(k) {
    const box = one(k.el, ".fd-msgs"), says = list<string>(box?.dataset.says), spans = all(k.el, ".fd-msgs span");
    let at = 0;
    return poll(k, 1300, async (ok) => {
      for (let i = 0; i < Math.max(2, Math.min(4, says.length)); i++) {
        k.el.classList.add("fd-run");
        at++;
        if (says.length > spans.length) spans.forEach((s, n) => { s.textContent = says[(at + n) % says.length]; });
        spans.forEach((s, n) => move(s, n === spans.length - 1 ? [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.08)", opacity: 1, offset: 0.7 }, { transform: "none" }] : [{ transform: `translateY(${s.offsetHeight + 5}px)` }, { transform: "none" }], 260, { easing: "cubic-bezier(.2,.9,.3,1)" }));
        const on = await still(620, ok);
        k.el.classList.remove("fd-run");
        if (!on || !(await still(560, ok))) return;
      }
    });
  },
  /** the current goes for a second, as it does */
  blackout(k) {
    const out = (on: boolean) => k.el.classList.toggle("fd-out", on);
    const ctl = poll(k, 4600, async (ok) => {
      if (!(await still(1300, ok))) return;
      for (const [on, ms] of [[true, 70], [false, 90], [true, 1500], [false, 60], [true, 80], [false, 1200]] as const) { out(on); if (!(await still(ms, ok))) break; }
      out(false);
    }, () => out(false));
    return { ...ctl, rest: () => { out(false); ctl.rest?.(); } };
  },

  /** a win: the next pigeon goes up from his hand. A loss: one more stone in the basket; when it's full he puts them down and starts again */
  rooftop(k) {
    const birds = all(k.el, ".fd-bird"), stones = all<SVGGElement>(k.el, ".fd-stone"), him = one<SVGGElement>(k.el, ".fd-him");
    let next = 0, held = 3;
    const fly = () => {
      const b = birds[next++ % Math.max(1, birds.length)];
      if (!b) return;
      if (!k.lively()) return;
      b.classList.add("up");
      const far = getComputedStyle(b).transform;
      void done(move(b, [{ transform: "translate(0, 0) scale(.5)", opacity: 0 }, { transform: "translate(6px, -16px) scale(1)", opacity: 1, offset: 0.14 }, { transform: far, opacity: 1 }], 2100, { easing: "cubic-bezier(.3,.1,.5,1)" })).then(() => b.classList.remove("up"));
      move(him, [{ transform: "none" }, { transform: "translateY(7px)", offset: 0.3 }, { transform: "translateY(-3px)", offset: 0.6 }, { transform: "none" }], 420);
    };
    const drop = () => {
      if (held >= stones.length) {
        stones.forEach((s, i) => { if (i > 0 && k.lively()) move(s, [{ transform: "none", opacity: 1 }, { transform: `translate(${-26 - i * 5}px, 8px)`, opacity: 1, offset: 0.3 }, { transform: `translate(${-40 - i * 6}px, 150px)`, opacity: 0 }], 620, { delay: i * 40, easing: "ease-in" }); s.style.opacity = i > 0 ? "0" : "1"; });
        held = 1;
        return;
      }
      const s = stones[held++];
      s.style.opacity = "1";
      if (k.lively()) move(s, [{ transform: "translateY(-120px) rotate(-60deg)" }, { transform: "none", offset: 0.62 }, { transform: "translateY(-9px) rotate(6deg)", offset: 0.78 }, { transform: "none" }], 620, { easing: "cubic-bezier(.5,0,.9,.6)" });
    };
    const press = (win: boolean) => { if (win) { fly(); pow(k); } else drop(); };
    for (const b of all(k.el, ".fd-go")) k.on(b, "click", () => { k.used(); press(b.dataset.do === "win"); });
    return {
      async show(ok) {
        for (const win of [true, false, true, true]) { press(win); if (!(await still(1500, ok))) return; }
      },
      rest: () => { held = 3; stones.forEach((s, i) => { s.style.opacity = i > 2 ? "0" : "1"; }); },
    };
  },

  /** the old words go in, the door turns, the new ones come out */
  spindoor(k) {
    const io = one(k.el, ".fd-io"), drum = one(k.el, ".fd-drum"), was = id(k.el, "was"), now = id(k.el, "now"), a = one(k.el, ".fd-was"), b = one(k.el, ".fd-now"), pairs = list<[string, string]>(io?.dataset.pairs);
    let at = 0, turn = 0, tick = 0;
    const push = async (loud: boolean) => {
      const me = ++tick;
      at = (at + 1) % Math.max(1, pairs.length);
      const [old, fresh] = pairs[at] ?? ["", ""];
      if (!k.lively()) { if (was) was.textContent = old; if (now) now.textContent = fresh; return; }
      if (loud) pow(k);
      move(b, [{ transform: "none", opacity: 1 }, { transform: "translateX(24px)", opacity: 0 }], 200, { fill: "forwards" });
      if (was) was.textContent = old;
      const type = move(a, [{ transform: "translateY(-10px)", opacity: 0 }, { transform: "none", opacity: 1 }], 220);
      await done(type);
      await wait(280);
      if (me !== tick) return;
      void done(move(a, [{ transform: "none", opacity: 1 }, { transform: "translateX(-90px) scale(.55)", opacity: 0, offset: 0.55 }, { transform: "translateX(-90px) scale(.55)", opacity: 0, offset: 0.9 }, { transform: "none", opacity: 1 }], 1500, { easing: "ease-in" }));
      const from = turn;
      turn += 180;
      move(drum, [{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${turn}deg)` }], 1150, { easing: "cubic-bezier(.35,.05,.35,1)" });
      await wait(760);
      if (me !== tick) return;
      if (now) now.textContent = fresh;
      b?.getAnimations().forEach((x) => x.cancel());
      move(b, [{ transform: "translateX(-70px) scale(.4)", opacity: 0 }, { transform: "translateX(5px) scale(1.04)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420);
    };
    const btn = one(k.el, ".fd-go");
    if (btn) k.on(btn, "click", () => { k.used(); void push(true); });
    return { async show(ok) { for (let i = 0; i < Math.min(3, Math.max(2, pairs.length)); i++) { void push(false); if (!(await still(4200, ok))) return; } } };
  },

  /** one is saved, the rest fall off, and then the owner's answer */
  lastapp(k) {
    const apps = all<HTMLButtonElement>(k.el, ".fd-app"), box = one(k.el, ".fd-apps"), keep = box?.dataset.keep ?? "", btn = one(k.el, ".fd-go");
    const name = (a: HTMLElement) => (a.querySelector("b")?.textContent ?? "").toLowerCase();
    let ran = 0;
    const back = (quick = false) => {
      ran++;
      k.el.classList.add("fd-ask");
      apps.forEach((a, i) => {
        a.classList.remove("gone", "kept");
        a.getAnimations().forEach((x) => x.cancel());
        if (!quick && k.lively()) move(a, [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.1)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 330, { delay: i * 45, fill: "backwards" });
      });
    };
    const save = (a: HTMLElement) => {
      const me = ++ran;
      apps.forEach((x) => x.getAnimations().forEach((y) => y.cancel()));
      a.classList.remove("gone");
      a.classList.add("kept");
      pow(k);
      const rest = apps.filter((x) => x !== a && !x.classList.contains("gone"));
      rest.forEach((x, i) => {
        x.classList.add("gone");
        if (!k.lively()) { x.style.opacity = ""; move(x, [{ opacity: 0 }, { opacity: 0 }], 1, { fill: "forwards" }); return; }
        const s = i % 2 ? 1 : -1;
        move(x, [{ transform: "none" }, { transform: `rotate(${9 * s}deg)`, offset: 0.1 }, { transform: `rotate(${-9 * s}deg)`, offset: 0.2 }, { transform: `translateY(6px) rotate(${14 * s}deg)`, offset: 0.34 }, { transform: `translate(${20 * s}px, 260px) rotate(${80 * s}deg)`, opacity: 1, offset: 0.98 }, { transform: `translate(${20 * s}px, 260px)`, opacity: 0 }], 900, { delay: 260 + i * 85, easing: "ease-in", fill: "forwards" });
      });
      move(a, [{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1.1)" }], 420, { fill: "forwards" });
      window.setTimeout(() => { if (me === ran) k.el.classList.remove("fd-ask"); }, k.lively() ? 1250 : 0);
    };
    k.el.classList.add("fd-ask");
    for (const a of apps) k.on(a, "click", () => { k.used(9000); if (a.classList.contains("kept")) return; save(a); });
    if (btn) k.on(btn, "click", () => { k.used(); back(); });
    return {
      async show(ok) {
        const mine = apps.find((a) => keep && name(a) === keep) ?? apps.find((a) => /cam|photo/.test(name(a))) ?? apps[0];
        if (!mine || !(await still(900, ok))) return;
        save(mine);
        if (!(await still(5200, ok))) return;
        back();
      },
      rest: () => back(true),
      off: () => { apps.forEach((a) => { a.classList.remove("gone", "kept"); a.getAnimations().forEach((x) => x.cancel()); }); k.el.classList.remove("fd-ask"); },
    };
  },

  /** he walks on, and the next line lights up; the sun is up at the last */
  nightroad(k) {
    const lines = all(k.el, ".fd-verses p"), box = one(k.el, ".fd-art"), btn = one(k.el, ".fd-go"), r = runner(k), n = lines.length, SEEN = 4;
    let at = n - 1; // it stands finished: every line lit, and morning
    const draw = () => {
      const from = clamp(at - SEEN + 2, 0, Math.max(0, n - SEEN));
      lines.forEach((l, i) => { l.classList.toggle("on", i <= at); l.hidden = i < from || i >= from + SEEN; });
      const p = n > 1 ? at / (n - 1) : 1;
      for (const s of all(k.el, ".fd-lay")) { s.style.setProperty("--w", String(at)); s.style.setProperty("--up", (p * p).toFixed(2)); s.style.setProperty("--sun", p === 1 ? "1" : (p * 0.45 * p).toFixed(2)); }
    };
    const step = () => { at = at >= n - 1 ? 0 : at + 1; draw(); r.go(1700); };
    if (btn && box) k.on(btn, "click", () => { k.used(9000); step(); });
    const finish = () => { at = n - 1; draw(); };
    return {
      async show(ok) { if (n < 2) return; do { step(); if (!(await still(at === n - 1 ? 1700 : 2100, ok))) return; } while (at < n - 1); },
      rest: () => { r.stop(); finish(); }, off: r.stop,
    };
  },

  /** the pencil winds it back, then it turns again; every time counts */
  cassette(k) {
    const reels = all(k.el, ".fd-reel"), packs = all(k.el, ".fd-pack"), pen = one(k.el, ".fd-pencil"), num = id(k.el, "n"), btn = one(k.el, ".fd-go"), r = runner(k);
    let n = 1, me = 0, busy = false;
    const wind = async () => {
      n++;
      if (!k.lively()) { if (num) num.textContent = String(n); return; }
      if (busy) return;
      busy = true;
      const mine = ++me;
      r.stop();
      reels.forEach((x) => move(x, [{ transform: "rotate(0deg)" }, { transform: "rotate(-1080deg)" }], 1500, { easing: "cubic-bezier(.3,0,.4,1)" }));
      move(pen, Array.from({ length: 13 }, (_, i) => ({ transform: `rotate(${i % 2 ? 10 : -9}deg) translateY(${i % 2 ? 2 : -2}px)` })), 1500, { easing: "ease-in-out" });
      move(packs[0], [{ transform: "scale(.62)" }, { transform: "scale(1)" }], 1500, { easing: "ease-in-out", fill: "forwards" });
      move(packs[1], [{ transform: "scale(1)" }, { transform: "scale(.62)" }], 1500, { easing: "ease-in-out", fill: "forwards" });
      await wait(1500);
      busy = false;
      if (mine !== me) return;
      if (num) { num.textContent = String(n); move(num, [{ transform: "translateY(-9px) scale(1.3)", opacity: 0 }, { transform: "none", opacity: 1 }], 260); }
      pow(k);
      r.go(5200);
      move(packs[0], [{ transform: "scale(1)" }, { transform: "scale(.62)" }], 5200, { easing: "linear", fill: "forwards" });
      move(packs[1], [{ transform: "scale(.62)" }, { transform: "scale(1)" }], 5200, { easing: "linear", fill: "forwards" });
    };
    if (btn) k.on(btn, "click", () => { k.used(8000); void wind(); });
    return { async show(ok) { if (!(await still(500, ok))) return; void wind(); await still(6400, ok); }, rest: r.stop, off: r.stop };
  },

  /** wipe it with the mouse or a finger; it mists over again */
  foggy(k) {
    const pane = one(k.el, ".fd-pane"), cv = one<HTMLCanvasElement>(k.el, ".fd-pane canvas"), say = pane?.dataset.say ?? "", r = runner(k);
    const g = cv?.getContext("2d") ?? null, mask = document.createElement("canvas"), m = mask.getContext("2d"), fog = document.createElement("canvas"), f = fog.getContext("2d");
    let w = 0, h = 0, on = false, raf = 0, last = 0, wiped = 0, px = -1, py = -1, told = 0;
    const size = () => {
      if (!pane || !cv || !m || !f) return false;
      const W = pane.clientWidth, H = pane.clientHeight;
      if (!W || !H) return false;
      if (W === w && H === h) return true;
      w = W; h = H;
      for (const c of [cv, mask, fog]) { c.width = w; c.height = h; }
      const sky = f.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#dfe8ea"); sky.addColorStop(1, "#eef3f3");
      f.fillStyle = sky; f.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const x = (i * 97.3) % w, y = (i * 61.7) % h, s = 0.7 + ((i * 7) % 5) * 0.35; f.fillStyle = i % 3 ? "#ffffffb0" : "#b9c9ce90"; f.beginPath(); f.arc(x, y, s, 0, 7); f.fill(); }
      first();
      return true;
    };
    /** how it stands: a place wiped in the middle, and something written */
    const first = () => {
      if (!m) return;
      m.clearRect(0, 0, w, h);
      m.save(); m.translate(w * 0.4, h * 0.66); m.scale(1, 0.62);
      const o = m.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.37);
      o.addColorStop(0, "#000"); o.addColorStop(0.72, "#000d"); o.addColorStop(1, "#0000");
      m.fillStyle = o; m.fillRect(-w, -h, w * 2, h * 2); m.restore();
      m.save(); m.translate(w * 0.93, h * 0.06 + 30); m.rotate(-0.1); m.textAlign = "right"; m.font = `700 ${Math.round(Math.min(32, w * 0.115))}px Caveat, "Comic Sans MS", cursive`; m.fillStyle = "#000c"; m.fillText(say, 0, 0); m.restore();
    };
    const paint = () => {
      if (!g) return;
      g.globalCompositeOperation = "copy"; g.globalAlpha = 0.95; g.drawImage(fog, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; g.drawImage(mask, 0, 0);
      g.globalCompositeOperation = "source-over";
    };
    const wipe = (x: number, y: number) => {
      if (!m || !size()) return;
      const X = x * w, Y = y * h;
      m.globalCompositeOperation = "source-over"; m.strokeStyle = "#000"; m.lineCap = m.lineJoin = "round"; m.lineWidth = Math.max(26, w * 0.12);
      m.beginPath(); m.moveTo(px < 0 ? X : px, py < 0 ? Y : py); m.lineTo(X + 0.1, Y); m.stroke();
      px = X; py = Y; wiped = performance.now();
      run();
    };
    /** it mists over again a little at a time, and stops once it's as it was */
    const tick = (t: number) => {
      raf = 0;
      if (!on || !m) return;
      const since = t - wiped;
      if (t - last > 90 && since > 1500) {
        last = t;
        m.globalCompositeOperation = "destination-out"; m.fillStyle = "rgba(0,0,0,.035)"; m.fillRect(0, 0, w, h); m.globalCompositeOperation = "source-over";
      }
      if (since > 9500) { first(); paint(); return; }
      paint();
      raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf && on) raf = requestAnimationFrame(tick); };
    if (pane) {
      pointAt(k, pane, (x, y) => { const t = performance.now(); if (t - told > 900) { px = py = -1; } told = t; wipe(x, y); }, () => { px = py = -1; });
    }
    return {
      play(now) { on = now && k.lively(); if (on && size()) { paint(); k.el.classList.add("fd-live"); } else if (!on) { cancelAnimationFrame(raf); raf = 0; } },
      async show(ok) {
        if (!size() || !k.lively()) return;
        on = true; r.go(6000);
        px = py = -1;
        await over(2100, ok, (p) => { const s = p * 3, i = Math.floor(s), q = s - i; wipe(i % 2 ? 0.86 - q * 0.7 : 0.16 + q * 0.7, 0.3 + p * 0.5 + Math.sin(q * 3.1) * 0.05); });
        px = py = -1;
        await still(3200, ok);
      },
      off() { cancelAnimationFrame(raf); r.stop(); k.el.classList.remove("fd-live"); },
    };
  },

  /** another morning: the stamp comes down for one, and not for the other */
  rollcall(k) {
    const good = all(k.el, ".fd-pupil.good > b"), bad = all(k.el, ".fd-pupil.bad > b"), stamp = one(k.el, ".fd-stamp"), book = one(k.el, ".fd-book"), num = id(k.el, "n"), btn = one(k.el, ".fd-go");
    let day = 7, me = 0;
    const comes = (d: number) => (d * 7 + 3) % 5 === 0; // now and then the other one does turn up
    const mark = (b: HTMLElement | undefined, there: boolean) => { if (!b) return; b.className = there ? "yes" : "no"; const i = b.firstElementChild; if (i) i.textContent = there ? "P" : "A"; };
    const next = async () => {
      const mine = ++me, col = day % 7;
      day++;
      if (col === 0) for (const b of [...good, ...bad]) b.className = "wait";
      if (num) num.textContent = String(day);
      const cell = good[col];
      if (!k.lively() || !stamp || !book || !cell) { mark(bad[col], comes(day)); mark(cell, true); return; }
      const x = cell.offsetLeft + cell.offsetWidth / 2 - 19, y = cell.offsetTop + cell.offsetHeight - 50;
      move(stamp, [{ transform: `translate(${x + 26}px, ${y - 64}px) rotate(16deg)`, opacity: 0 }, { transform: `translate(${x + 6}px, ${y - 30}px) rotate(8deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(${x}px, ${y}px)`, opacity: 1, offset: 0.48, easing: "ease-out" }, { transform: `translate(${x}px, ${y}px)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x + 22}px, ${y - 58}px) rotate(14deg)`, opacity: 0 }], 760, { easing: "ease-in" });
      await wait(365);
      mark(cell, true);
      move(cell.firstElementChild, [{ transform: "scale(1.7)", opacity: 0.2 }, { transform: "none", opacity: 1 }], 160);
      move(book, [{ transform: "none" }, { transform: "translateY(2.4px)" }, { transform: "none" }], 170);
      if (mine === me && (col === 6 || day === 8)) pow(k);
      await wait(260);
      const there = comes(day);
      mark(bad[col], there);
      move(bad[col]?.firstElementChild, [{ transform: "scale(.2)" }, { transform: "scale(1.25)", offset: 0.6 }, { transform: "none" }], 240);
    };
    if (btn) k.on(btn, "click", () => { k.used(); void next(); });
    return { async show(ok) { for (let i = 0; i < 7 - (day % 7); i++) { void next(); if (!(await still(980, ok))) return; } } };
  },

  /** the open thought is crumpled and thrown away, and the next is opened */
  paperbin(k) {
    const sheet = one(k.el, ".fd-sheet"), say = id(k.el, "say"), balls = all<HTMLButtonElement>(k.el, ".fd-ball"), bin = one(k.el, ".fd-bin"), num = id(k.el, "n"), inbin = all(k.el, ".fd-inbin i"), btn = one(k.el, ".fd-go"), says = list<string>(sheet?.dataset.says);
    let open = 0, busy = false;
    const gone = new Set<number>();
    const count = () => { if (num) num.textContent = `${gone.size}/${says.length}`; inbin.forEach((b, i) => b.classList.toggle("in", gone.size > i)); };
    const fit = (t: string) => { if (say) { say.textContent = t; say.style.fontSize = t.length > 76 ? "19px" : t.length > 48 ? "21.5px" : ""; } };
    const fresh = () => { gone.clear(); open = 0; balls.forEach((b, i) => { b.style.visibility = i ? "" : "hidden"; }); fit(says[0] ?? ""); count(); };
    const flat = (from: Keyframe) => move(sheet, [from, { transform: "scale(1.03) rotate(1deg)", opacity: 1, offset: 0.75 }, { transform: "none", opacity: 1 }], 340, { fill: "none" });
    /** the sheet becomes a ball and goes over in an arc */
    const toss = async () => {
      if (!sheet || !bin || !balls[0]) return;
      gone.add(open);
      if (!k.lively()) { count(); return; }
      const z = sheet.getBoundingClientRect(), b = bin.getBoundingClientRect(), s = (sheet.offsetWidth ? z.width / sheet.offsetWidth : 1) || 1;
      const ball = balls[0].firstElementChild?.cloneNode(true) as SVGElement | undefined;
      await done(move(sheet, [{ transform: "none" }, { transform: "scale(.72, .6) rotate(6deg)", offset: 0.45 }, { transform: "scale(.16) rotate(-24deg)", opacity: 1 }], 330, { easing: "ease-in", fill: "forwards" }));
      if (!ball) return;
      ball.style.cssText = "position:absolute;z-index:4;width:40px;height:40px;left:50%;top:50%;margin:-20px 0 0 -20px;overflow:visible";
      sheet.parentElement?.append(ball);
      sheet.style.visibility = "hidden";
      const o = ball.getBoundingClientRect(), dx = (b.left + b.width / 2 - o.left - o.width / 2) / s, dy = (b.top + b.height * 0.2 - o.top - o.height / 2) / s;
      const N = 14, arc = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return { transform: `translate(${(dx * t).toFixed(1)}px, ${(dy * t - 4 * 34 * t * (1 - t)).toFixed(1)}px) rotate(${Math.round(t * 420)}deg) scale(${(1 - t * 0.28).toFixed(2)})` }; });
      await done(move(ball, arc, 560, { easing: "linear" }));
      ball.remove();
      sheet.style.visibility = "";
      count();
      move(bin, [{ transform: "none" }, { transform: "rotate(-3deg)" }, { transform: "rotate(2.4deg)" }, { transform: "none" }], 260);
    };
    const show1 = async (i: number) => {
      if (busy) return;
      busy = true;
      if (gone.size >= says.length) { fresh(); if (k.lively()) flat({ transform: "scale(.2) rotate(20deg)", opacity: 1 }); busy = false; return; }
      await toss();
      sheet?.getAnimations().forEach((x) => x.cancel());
      if (gone.size >= says.length) { fit(sheet?.dataset.end ?? ""); if (k.lively()) { flat({ transform: "translateY(-20px) scale(.7)", opacity: 0 }); pow(k); } busy = false; return; }
      open = i;
      const b = balls[i];
      if (b) b.style.visibility = "hidden";
      fit(says[i] ?? "");
      if (k.lively() && b && sheet) {
        const f = b.getBoundingClientRect(), t = sheet.getBoundingClientRect(), s = (sheet.offsetWidth ? t.width / sheet.offsetWidth : 1) || 1;
        flat({ transform: `translate(${((f.left + f.width / 2 - t.left - t.width / 2) / s).toFixed(0)}px, ${((f.top + f.height / 2 - t.top - t.height / 2) / s).toFixed(0)}px) scale(.14) rotate(-90deg)`, opacity: 1 });
      }
      busy = false;
    };
    const next = () => { for (let i = 1; i <= says.length; i++) { const n = (open + i) % says.length; if (!gone.has(n) && n !== open) return n; } return open; };
    fit(says[0] ?? "");
    for (const b of balls) k.on(b, "click", () => { k.used(9000); void show1(Number(b.dataset.i)); });
    if (btn) k.on(btn, "click", () => { k.used(9000); void show1(next()); });
    return { async show(ok) { for (let i = 0; i < Math.min(3, says.length); i++) { if (!(await still(i ? 3000 : 1600, ok))) return; void show1(next()); } await still(1600, ok); } };
  },

  /** a real ball: launched, it falls between the words and is kicked back up by the two flippers, which a press works */
  pinball(k) {
    const box = one(k.el, ".fd-play"), ball = one(k.el, ".fd-pball"), num = id(k.el, "n"), btn = one(k.el, ".fd-go");
    const bumps = all<SVGGElement>(k.el, ".fd-bump").map((g) => { const c = g.querySelector("circle"); return { g, x: Number(c?.getAttribute("cx")), y: Number(c?.getAttribute("cy")), r: Number(c?.getAttribute("r")) }; });
    const R = 7, CX = 150, CY = 122, RX = 88 - R, RY = 92 - R, G = 270, SAFE = 5200; // for its first seconds the flippers save the ball by themselves, as a real table does
    let x = 150, y = 180, vx = 0, vy = 0, u = 1, v = 1, raf = 0, last = 0, hits = 0, alive = false, born = 0, auto: (() => boolean) | null = null, kick = 0, slow = 0, on = true;
    const place = () => { if (ball) ball.style.transform = `translate(${(x * u).toFixed(1)}px, ${(y * v).toFixed(1)}px)`; };
    const flip = () => {
      if (kick) return;
      box?.classList.add("fd-kick");
      kick = window.setTimeout(() => { box?.classList.remove("fd-kick"); kick = 0; }, 130);
      if (alive && y > 158 && y < 205) { vy = -(300 + Math.random() * 90); vx = (x - 150) * -1.6 + (Math.random() - 0.5) * 150; }
    };
    const hit = (b: (typeof bumps)[number]) => {
      hits++;
      if (num) num.textContent = String(hits);
      move(b.g, [{ transform: "none" }, { transform: "scale(1.2)" }, { transform: "scale(.96)" }, { transform: "none" }], 260);
      if (hits % 6 === 1) pow(k);
    };
    const step = (dt: number) => {
      vy += G * dt;
      x += vx * dt; y += vy * dt;
      for (const b of bumps) {
        const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 0.01, over = b.r + R + 2 - d;
        if (over <= 0) continue;
        const nx = dx / d, ny = dy / d, s = vx * nx + vy * ny;
        x += nx * over; y += ny * over;
        if (s < 0) { const out = Math.max(185, -s * 0.95); vx += nx * (out - s) * 0.98; vy += ny * (out - s) * 0.98; hit(b); }
      }
      const ex = (x - CX) / RX, ey = (y - CY) / RY, e = Math.hypot(ex, ey);
      if (e > 1) {
        x = CX + (ex / e) * RX; y = CY + (ey / e) * RY;
        const nx = -ex / RX, ny = -ey / RY, n = Math.hypot(nx, ny) || 1, s = (vx * nx + vy * ny) / n;
        if (s < 0) { vx -= (1.72 * s * nx) / n; vy -= (1.72 * s * ny) / n; }
      }
      // the two flippers at rest are a slope down to the gap between them
      for (const side of [-1, 1]) {
        const ax = 150 + side * 52, ay = 176, bx = 150 + side * 13, by = 194, lx = bx - ax, ly = by - ay, t = clamp(((x - ax) * lx + (y - ay) * ly) / (lx * lx + ly * ly), 0, 1), dx = x - (ax + lx * t), dy = y - (ay + ly * t), d = Math.hypot(dx, dy) || 0.01;
        if (d < R + 4 && dy < 0) { const nx = dx / d, ny = dy / d, s = vx * nx + vy * ny; x += nx * (R + 4 - d); y += ny * (R + 4 - d); if (s < 0) { vx -= 1.3 * s * nx; vy -= 1.3 * s * ny; } }
      }
      const cap = Math.hypot(vx, vy);
      if (cap > 460) { vx *= 460 / cap; vy *= 460 / cap; }
    };
    const word = btn?.textContent ?? "";
    const end = () => { if (alive && btn) btn.textContent = word; alive = false; cancelAnimationFrame(raf); raf = 0; if (ball) ball.style.transform = ""; x = 150; y = 180; };
    const loop = (t: number) => {
      raf = 0;
      if (!alive) return;
      let left = Math.min(0.05, (t - last) / 1000);
      last = t;
      while (left > 0) { const d = Math.min(0.005, left); step(d); left -= d; }
      slow = Math.hypot(vx, vy) < 16 ? slow + 1 : 0;
      if (slow > 40) { vx = (Math.random() - 0.5) * 220; vy = -240; slow = 0; }
      if (y > 172 && vy > 0 && (t - born < SAFE || (auto?.() && Math.random() < 0.93))) flip();
      if (y > 201 && Math.abs(x - 150) < 20) { end(); return; }
      place();
      raf = requestAnimationFrame(loop);
    };
    const launch = () => {
      if (!box || !ball || !on) return;
      if (!k.lively()) { hits += 1; if (num) num.textContent = String(hits); return; }
      u = box.clientWidth / 300; v = box.clientHeight / 236;
      x = 128 + Math.random() * 44; y = 176; vx = (Math.random() - 0.5) * 190; vy = -400;
      alive = true; slow = 0; last = born = performance.now();
      if (btn && word) btn.textContent = "Flip!";
      box.classList.add("fd-kick"); clearTimeout(kick); kick = window.setTimeout(() => { box.classList.remove("fd-kick"); kick = 0; }, 130);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    if (btn) k.on(btn, "click", () => { k.used(12000); auto = null; if (alive) { flip(); return; } hits = 0; if (num) num.textContent = "0"; launch(); });
    if (box) k.on(box, "click", () => { k.used(12000); auto = null; if (alive) flip(); else launch(); });
    return {
      play(now) { on = now; if (!now) end(); },
      async show(ok) { auto = ok; launch(); await still(6500, ok); if (ok()) auto = null; },
      rest: end, off() { end(); clearTimeout(kick); box?.classList.remove("fd-kick"); },
    };
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "fd-");
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "fd-", ok);
