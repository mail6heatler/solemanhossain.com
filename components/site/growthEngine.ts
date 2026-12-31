import { clamp, over, playHere, pointAt, startShows, wait, type Ctl, type Kit } from "./cardShows";
import { album, lf, move, read, steps, store } from "./cardAlbum";
import { inkOf, agedPage, pageOf, roundOf, runnerAt, type Runner } from "./growMoves";
import { playToon } from "./AwardToonFx";

/**
 * What G6's drawn cards do (GrowthCard.tsx draws them finished; ProjectFx.tsx downloads this). Every press answers even where movement is off; what moves does so
 * by transform and opacity, and Mini Shourobh's run by redrawing one small picture. When they play by themselves is cardShows.ts: as the wall's spotlight reaches
 * them. Nothing a visitor does here is sent or kept: the seal's name is the one they already have on this site, the comparing and the odds are worked out here.
 */
const gw = <T extends Element = HTMLElement>(el: Element | null | undefined, key: string) => el?.querySelector<T>(`[data-gw="${key}"]`) ?? null;
const gws = <T extends Element = HTMLElement>(el: Element, key: string) => Array.from(el.querySelectorAll<T>(`[data-gw="${key}"]`));
const say = (el: Element | null, text: string) => { if (el && el.textContent !== text) el.textContent = text; };
const pop = (el: Element | null, by = 1.12, ms = 420) => move(el, [{ transform: "none" }, { transform: `scale(${by})`, offset: 0.4 }, { transform: "none" }], ms);
const myName = () => { const n = (store.get("lc_name") ?? "").trim(); return !n ? "a visitor" : n.length <= 16 ? n : n.split(/\s+/)[0].slice(0, 16); };
const dhaka = () => { const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(new Date()), v = (t: string) => f.find((x) => x.type === t)?.value ?? ""; return { time: `${v("hour")}:${v("minute")}`, hour: Number(v("hour")), day: v("weekday") }; };
/** something newer has started, or the card is off the screen: `ok()` turns false */
const turns = () => { let n = 0; return { stop: () => { n++; }, next: () => { const me = ++n; return () => me === n; } }; };

/** what the reader says to him, by the time in Dhaka */
function atTheDoor({ hour, day }: { hour: number; day: string }) {
  if (day === "Fri") return "It's Friday. Only the ceiling fan is in.";
  if (hour < 5 || hour >= 21) return "The office is asleep. So is the guard.";
  if (hour < 9) return "Good morning. You beat the printer.";
  if (hour < 13) return "Welcome. The spreadsheets missed you.";
  if (hour < 17) return "After lunch. The numbers are sleepy too.";
  return "Going home soon? One last sheet.";
}

const cards: Record<string, (k: Kit) => Ctl> = {
  /** the citation's card slides up and is copied: in words, then as BibTeX, then it goes back. By itself, the four drawings work one after the other */
  journal(k) {
    const a = album(k), go = lf(k.el, "go"), card = gw(k.el, "cite"), text = gw(k.el, "text"), said = gw(k.el, "said"), word = go?.textContent ?? "", plain = text?.textContent ?? "";
    let at = 0;
    if (go && card && text) k.on(go, "click", async () => {
      k.used(15000);
      at = (at + 1) % 3;
      if (!at) { say(go, word); if (k.lively()) await move(card, [{ transform: "none", opacity: 1 }, { transform: "translateY(46px)", opacity: 0 }], 200, { easing: "ease-in", stay: true }); if (!at) card.hidden = true; return; }
      const t = at === 1 ? plain : card.dataset.bib ?? "";
      text.textContent = t;
      card.hidden = false;
      say(go, at === 1 ? "As BibTeX" : "Put it back");
      if (k.lively()) void move(card, at === 1 ? [{ transform: "translateY(60px) rotate(1.5deg)", opacity: 0 }, { transform: "translateY(-4px)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }] : [{ transform: "none" }, { transform: "translateY(-5px)" }, { transform: "none" }], at === 1 ? 420 : 240); else card.getAnimations().forEach((x) => x.cancel());
      const ok = await navigator.clipboard?.writeText(t).then(() => true, () => false);
      say(said, ok ? card.dataset.say ?? "Copied." : "Select it and copy it.");
    });
    const list = gws(k.el, "step"), no = k.el.querySelector(".gw-fig small");
    return {
      async show(ok) {
        if (a.turned() || at) return;
        if (!list.length) { if (a.n > 1) { await a.to(a.next(), () => move(a.frame, [{ opacity: 1 }, { opacity: 0 }], 200, { stay: true }), () => move(a.frame, [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], 340)); say(no, `Fig. ${a.at() + 1}`); } return; }
        for (const [i, li] of list.entries()) {
          if (!ok()) return;
          void pop(li.querySelector("svg"), 1.13, 460);
          if (i === 1) void move(gw(li, "kern"), [{ transform: "none" }, { transform: "translate(-14px,-6.7px)", offset: 0.35 }, { transform: "translate(0,0)", offset: 0.65 }, { transform: "translate(0,7.6px)", offset: 0.85 }, { transform: "none" }], 1100);
          gws(li, "ans").forEach((b, j) => { (b as HTMLElement).style.transformOrigin = "10px 0"; void move(b, [{ transform: "scaleX(0)" }, { transform: `scaleX(${j === 1 ? 1.08 : 1.2})`, offset: 0.8 }, { transform: "none" }], 620, { delay: j * 60 }); });
          await wait(i === 1 ? 900 : 480);
        }
      },
    };
  },

  /** the glass shows the small print where the pointer is; a press stamps the seal with the visitor's name and today's date */
  framed(k) {
    const a = album(k), frame = a.frame, lens = gw(k.el, "lens"), go = lf(k.el, "go"), seal = gw(k.el, "seal"), mark = gw(k.el, "mark"), stamp = gw(k.el, "stamp"), plate = gw(k.el, "plate"), was = plate?.innerHTML ?? "", t = turns();
    const Z = 2.6, R = 48;
    let im: HTMLImageElement | null = null, w = 0, h = 0, back = 0;
    const put = (x: number, y: number) => {
      if (!lens || !frame) return;
      if (!im) { im = new Image(); im.alt = ""; im.src = lens.dataset.src ?? ""; lens.append(im); }
      if (!lens.classList.contains("on")) { w = frame.clientWidth; h = frame.clientHeight; im.style.width = `${w * Z}px`; im.style.height = `${h * Z}px`; lens.classList.add("on"); }
      lens.style.transform = `translate(${(x * w).toFixed(1)}px, ${(y * h).toFixed(1)}px)`;
      im.style.transform = `translate(${(R - x * w * Z).toFixed(1)}px, ${(R - y * h * Z).toFixed(1)}px)`;
    };
    const away = () => lens?.classList.remove("on");
    if (frame && lens) pointAt(k, frame, (x, y) => { t.stop(); put(x, y); }, away);
    if (go) k.on(go, "click", async () => {
      k.used(9000);
      const ok = t.next(), name = myName(), d = new Date();
      if (k.lively() && stamp && seal) {
        const dx = seal.offsetLeft + seal.offsetWidth / 2 - (stamp.offsetLeft + stamp.offsetWidth / 2), up = -seal.offsetHeight * 0.42;
        void move(stamp, [{ transform: "none", easing: "ease-out" }, { transform: `translate(${dx * 0.6}px, ${up - 34}px) rotate(-7deg)`, offset: 0.24, easing: "ease-in-out" }, { transform: `translate(${dx}px, ${up - 36}px)`, offset: 0.36, easing: "cubic-bezier(.6,0,1,.6)" }, { transform: `translate(${dx}px, ${up}px) scale(1.03,.95)`, offset: 0.46 }, { transform: `translate(${dx}px, ${up}px) scale(1.03,.95)`, offset: 0.6, easing: "ease-out" }, { transform: `translate(${dx}px, ${up - 30}px)`, offset: 0.76, easing: "ease-in-out" }, { transform: "none" }], 1350, { easing: "linear" });
        await wait(700);
        void move(seal, [{ transform: "none" }, { transform: "scale(.9,.84)", offset: 0.3 }, { transform: "scale(1.09)", offset: 0.7 }, { transform: "none" }], 460);
      }
      if (!ok()) return;
      if (mark) { mark.replaceChildren(); const b = document.createElement("b"); b.textContent = name; b.style.setProperty("--n", String(Math.max(6, Array.from(name).length))); mark.append("SEEN BY", b, d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toUpperCase()); mark.style.opacity = "1"; }
      const star = gw(k.el, "star"); if (star) (star as HTMLElement).style.opacity = "0";
      if (plate) { plate.replaceChildren(); const b = document.createElement("b"), s = document.createElement("small"); b.textContent = `Seen by ${name}`; s.textContent = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); plate.append(b, s); clearTimeout(back); back = window.setTimeout(() => { plate.innerHTML = was; }, 7000); }
    });
    return {
      async show(own) {
        if (a.turned() || !lens || !frame) { if (own()) await move(gw(k.el, "glint"), [{ opacity: 0, transform: "translateX(-110%)" }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: "translateX(300%)" }], 1000, { easing: "ease-in-out" }); return; }
        const mine = t.next(), ok = () => own() && mine();
        await move(gw(k.el, "glint"), [{ opacity: 0, transform: "translateX(-110%)" }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: "translateX(300%)" }], 900, { easing: "ease-in-out" });
        await over(3000, ok, (p) => { const q = p * 2, row = Math.min(1, Math.floor(q)), e = q - row, s = e * e * (3 - 2 * e); put(row ? 0.8 - 0.6 * s : 0.2 + 0.6 * s, row ? 0.56 : 0.34 + 0.2 * Math.max(0, s - 0.8)); });
        if (mine()) away();
      },
      rest: () => { t.stop(); away(); }, off: () => clearTimeout(back),
    };
  },

  /** the page falls away and the press prints the next one, a few lines at a time */
  pressrun(k) {
    const a = album(k), sheet = gw(k.el, "sheet"), roll = gw(k.el, "roll"), ed = gw(k.el, "ed");
    const feed: Keyframe[] = [-104, -80, -80, -58, -57, -34, -34, -15, -14, -4, 0].map((y) => ({ transform: `translateY(${y}%)`, easing: "ease-out" }));
    return steps(k, a, () => a.to(a.next(),
      () => move(sheet, [{ transform: "none" }, { transform: "translateY(7%) rotate(.8deg)", offset: 0.3 }, { transform: "translateY(118%) rotate(5deg)" }], 420, { easing: "cubic-bezier(.5,0,.9,.6)", stay: true }),
      () => { if (ed && a.n > 1) say(ed, `Edition ${a.at() + 1} of ${a.n}`); void move(roll, [{ transform: "none" }, { transform: "translateX(80px)" }], 170, { easing: "linear", times: 8 }); return move(sheet, feed, 1350, { easing: "linear" }); })
      .then((done) => { if (!k.lively() && done && ed && a.n > 1) say(ed, `Edition ${a.at() + 1} of ${a.n}`); }));
  },

  /** from Merak through Dubhe, five steps on; every star says who it is */
  polaris(k) {
    const a = album(k), ray = gw(k.el, "ray"), pole = gw(k.el, "pole"), tell = gw(k.el, "tell")?.firstElementChild ?? null, words = gw(k.el, "tell")?.dataset.say ?? "", ticks = gws(k.el, "tickm"), stars = gws(k.el, "astar");
    let off = 0;
    for (const s of stars) k.on(s, "click", () => {
      k.used(8000);
      say(tell, s.dataset.say ?? "");
      stars.forEach((x) => x.classList.toggle("on", x === s));
      if (k.lively()) void pop(s.firstElementChild, 1.9, 500);
      clearTimeout(off); off = window.setTimeout(() => stars.forEach((x) => x.classList.remove("on")), 3000);
    });
    const find = async () => {
      say(tell, words);
      if (!k.lively()) return;
      ticks.forEach((x, i) => void move(x, [{ opacity: 0, transform: "scaleX(.2)" }, { opacity: 1, transform: "scaleX(1.7)", offset: 0.5 }, { opacity: 1, transform: "none" }], 300, { delay: 230 * (i + 1) }));
      await move(ray, [{ transform: "scaleY(0)" }, { transform: "none" }], 1250, { easing: "cubic-bezier(.4,0,.4,1)" });
      await pop(pole, 2.3, 760);
    };
    return steps(k, a, async (own) => { if (own && a.n > 1) void a.to(a.next(), () => move(a.frame, [{ opacity: 1 }, { opacity: 0 }], 220, { stay: true }), () => move(a.frame, [{ opacity: 0 }, { opacity: 1 }], 320)); await find(); }, { off: () => clearTimeout(off) });
  },

  /** his card swings over on its cord and taps the reader; then it's the visitor's turn, and the door knows better */
  tapin(k) {
    const a = album(k), go = lf(k.el, "go"), badge = gw(k.el, "badge"), cord = gw(k.el.parentElement, "cord"), led = gw(k.el, "led"), tick = gw(k.el, "tick"), msg = gw(k.el, "msg"), clock = gw(k.el, "clock"), guest = gw(k.el, "guest"), wave = gw(k.el, "wave"), toon = k.el.querySelector(".aw-toon");
    const bars = Array.from(gw(k.el, "bars")?.children ?? []), says = read<string[]>(tick?.dataset.says, []), word = go?.textContent ?? "", t = turns();
    let mine = false, n = 0, calm: (() => void) | null = null;
    const answer = (yes: boolean, text: string) => { tick?.classList.toggle("no", !yes); if (led) led.style.background = yes ? "" : "#ff4a3d"; if (led) led.style.boxShadow = yes ? "" : "0 0 9px #ff4a3d99"; say(clock, dhaka().time); say(msg, text); if (k.lively()) { void pop(led, 1.05, 300); void move(wave, [{ opacity: 0.2 }, { opacity: 1 }], 260, { times: 3 }); } };
    const him = async () => {
      const ok = t.next(), line = says.length ? says[n++ % says.length] : atTheDoor(dhaka());
      if (!k.lively()) return answer(true, line);
      const mess = [3.2, 0.7, 1.5, 0.35, 1.2, 0.5, 0.62];
      bars.forEach((b, i) => void move(b, [{ transform: "none" }, { transform: `scaleY(${Math.min(mess[i % 7], 100 / (parseFloat((b as HTMLElement).style.height) || 50))})` }], 260, { stay: true }));
      const swing: Keyframe[] = [0, 4, -11.5, -11, 6, -3.4, 1.7, -0.7, 0].map((d, i) => ({ transform: `rotate(${d}deg)`, offset: [0, 0.13, 0.3, 0.36, 0.52, 0.67, 0.8, 0.91, 1][i], easing: "ease-in-out" }));
      void move(badge, swing, 2300, { easing: "linear" }); void move(cord, swing, 2300, { easing: "linear" });
      calm?.(); calm = toon ? playToon(toon) : null;
      await wait(700);
      if (!ok()) return;
      answer(true, line);
      bars.forEach((b, i) => { const from = getComputedStyle(b).transform; void move(b, [{ transform: from }, { transform: "scaleY(1.1)", offset: 0.75 }, { transform: "none" }], 420, { delay: i * 70, easing: "cubic-bezier(.3,.9,.4,1)" }); });
      await wait(1700);
    };
    const visitor = async () => {
      const ok = t.next();
      say(gw(k.el, "gname"), myName() === "a visitor" ? "Hello" : myName());
      if (!k.lively()) return answer(false, tick?.dataset.guest ?? "");
      void move(guest, [{ opacity: 0, transform: "translateY(90px) rotate(8deg)", easing: "ease-out" }, { opacity: 1, transform: "translateY(-46px) rotate(-3deg)", offset: 0.24 }, { opacity: 1, transform: "translateY(-46px) rotate(-3deg)", offset: 0.4 }, { opacity: 1, transform: "translate(-7px,-46px) rotate(-5deg)", offset: 0.46 }, { opacity: 1, transform: "translate(7px,-46px)", offset: 0.52 }, { opacity: 1, transform: "translateY(-46px) rotate(-3deg)", offset: 0.58 }, { opacity: 1, transform: "translateY(-46px) rotate(-3deg)", offset: 0.72, easing: "ease-in" }, { opacity: 0, transform: "translateY(110px) rotate(24deg)" }], 2300, { easing: "linear" });
      await wait(820);
      if (ok()) answer(false, tick?.dataset.guest ?? "");
    };
    if (go) k.on(go, "click", () => { k.used(9000); void (mine ? visitor() : him()); mine = !mine; say(go, mine ? "Now you try" : word); });
    return {
      async show(ok) { if (a.turned()) return; await wait(300); if (ok()) await him(); },
      rest: () => { t.stop(); calm?.(); calm = null; }, off: () => calm?.(),
    };
  },

  /** the card turns over, the beam goes down, and each part of the brain comes on with its share */
  brainscan(k) {
    const a = album(k), go = lf(k.el, "go"), flip = gw(k.el, "flip"), beam = gw(k.el, "beam"), lobes = gws(k.el, "lobe"), parts = gws(k.el, "part"), toon = k.el.querySelector(".aw-toon"), word = go?.textContent ?? "", t = turns();
    let on = false, calm: (() => void) | null = null;
    const turn = async (yes: boolean) => {
      on = yes;
      if (!k.lively()) { flip?.classList.toggle("gw-turned", yes); return; }
      const d = yes ? 90 : -90;
      await move(flip, [{ transform: "perspective(900px) rotateY(0deg)" }, { transform: `perspective(900px) rotateY(${d}deg) scale(.96)` }], 220, { easing: "ease-in", stay: true });
      flip?.classList.toggle("gw-turned", on);
      await move(flip, [{ transform: `perspective(900px) rotateY(${-d}deg) scale(.96)` }, { transform: "perspective(900px) rotateY(8deg)", offset: 0.75 }, { transform: "perspective(900px) rotateY(0deg)" }], 380);
    };
    const scan = async (ok: () => boolean) => {
      if (!k.lively()) return;
      void move(beam, [{ opacity: 0, transform: "translateY(-100%)" }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0, transform: "translateY(0)" }], 1500, { easing: "linear" });
      lobes.forEach((x, i) => void move(x, [{ opacity: 0 }, { opacity: 1 }], 380, { delay: 350 + i * 330 }));
      parts.forEach((x, i) => void move(x, [{ opacity: 0, transform: "translateX(12px)" }, { opacity: 1, transform: "none" }], 340, { delay: 350 + i * 330 }));
      await over(1500, ok, (q) => parts.forEach((x, i) => { const b = gw(x, "pct"), to = Number(b?.dataset.n) || 0; say(b, `${Math.round(to * clamp((q * 1500 - 350 - i * 330) / 600, 0, 1))}%`); }));
      parts.forEach((x) => { const b = gw(x, "pct"); say(b, `${b?.dataset.n}%`); });
    };
    if (go) k.on(go, "click", async () => { k.used(12000); const ok = t.next(), yes = !on; say(go, yes ? "Turn it back" : word); void turn(yes); if (yes) { await wait(k.lively() ? 240 : 0); if (ok()) await scan(ok); } });
    return {
      async show(own) {
        if (a.turned() || on) return;
        const mine = t.next(), ok = () => own() && mine();
        calm?.(); calm = toon ? playToon(toon) : null;
        await wait(3700); if (!ok()) return;
        void turn(true); await wait(240); await scan(ok); await wait(1700);
        if (ok()) await turn(false);
      },
      rest: () => { t.stop(); calm?.(); calm = null; if (on) { on = false; flip?.classList.remove("gw-turned"); say(go, word); } }, off: () => calm?.(),
    };
  },

  /** a guess, then the computer compares all six for real (SSIM, growMoves.ts); a press brings another piece, and the next picture */
  matcher(k) {
    const a = album(k), go = lf(k.el, "go"), desk = gw(k.el, "desk"), piece = gw(k.el, "piece"), pages = gws(k.el, "page"), ask = gw(k.el, "ask"), question = ask?.dataset.ask ?? "", t = turns();
    let turn = Number(desk?.dataset.turn) || 1, r = roundOf(turn), told = false;
    const ink = (el: Element | null, seed: number, old = false) => {
      const aged = old ? agedPage(seed) : null, marks = aged?.marks ?? pageOf(seed);
      gw(el, "ink1")?.setAttribute("d", inkOf(marks, 1)); gw(el, "ink2")?.setAttribute("d", inkOf(marks, 2));
      if (aged) gw(el, "stain")?.querySelectorAll("circle").forEach((c, i) => { const s = aged.stains[i]; if (s) { c.setAttribute("cx", String(s[0])); c.setAttribute("cy", String(s[1])); c.setAttribute("r", String(s[2])); } });
    };
    const deal = () => {
      turn += 1; r = roundOf(turn); told = false;
      desk?.classList.remove("gw-told");
      pages.forEach((x, i) => { ink(x, r.seeds[i]); x.classList.remove("mine"); x.classList.toggle("hit", i === r.right); say(gw(x, "score"), r.scores[i].toFixed(2)); });
      ink(piece, r.seeds[r.right], true);
      say(ask, question);
      if (k.lively()) { void move(piece, [{ transform: "translateX(-60px) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 380); pages.forEach((x, i) => void move(x, [{ transform: "translateY(-26px) rotate(7deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 300, { delay: i * 55 })); }
    };
    const compare = async (guess: number, ok: () => boolean) => {
      told = true;
      const best = r.scores.indexOf(Math.max(...r.scores)), f = (x: number) => x.toFixed(2);
      pages.forEach((x, i) => x.classList.toggle("mine", i === guess));
      if (k.lively()) {
        say(ask, "Comparing every page…");
        for (const [i, x] of pages.entries()) { void pop(x, 1.1, 260); await wait(150); if (!ok()) return; if (i === 0) void move(piece, [{ transform: "none" }, { transform: "scale(1.05)" }, { transform: "none" }], 420, { times: 2 }); }
      }
      desk?.classList.add("gw-told");
      if (k.lively()) { pages.forEach((x) => void move(gw(x, "score"), [{ opacity: 0 }, { opacity: 1 }], 220)); void pop(pages[best], 1.14, 460); }
      say(ask, guess < 0 ? `Page ${best + 1}: ${f(r.scores[best])} alike, out of 1.` : guess === best ? `Right! The computer agrees: ${f(r.scores[best])} alike.` : `Page ${best + 1} is ${f(r.scores[best])} alike. Yours: ${f(r.scores[guess])}.`);
    };
    pages.forEach((x, i) => k.on(x, "click", () => { k.used(10000); if (told) return; void compare(i, t.next()); }));
    if (go) k.on(go, "click", () => { k.used(12000); t.stop(); deal(); if (a.n > 1) void a.to(a.next(), () => move(a.frame, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-14px)" }], 180, { stay: true }), () => move(a.frame, [{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], 280)); });
    return {
      async show(own) {
        if (a.turned() || told) return;
        const mine = t.next(), ok = () => own() && mine();
        await wait(1200); if (!ok()) return;
        await compare(-1, ok); await wait(2800);
        if (ok()) deal();
      },
      rest: () => { t.stop(); if (told) deal(); },
    };
  },

  /** the race again, a stretch a press, with a picture at every stop; the medal and the arch are at the end */
  racebib(k) {
    const a = album(k), road = gw(k.el, "road"), num = gw(k.el, "km"), body = gw<SVGGElement>(k.el, "body"), medal = gw<SVGGElement>(k.el, "medal"), arch = gw(k.el, "arch"), done = gw(k.el, "done"), signs = gws(k.el, "sign"), layers = [["far", 0.22, 240], ["near", 0.62, 160], ["lanes", 1, 48]].map(([key, by, tile]) => ({ el: gw(k.el, key as string), by: by as number, tile: tile as number }));
    const limbs = Array.from(k.el.querySelectorAll<SVGPathElement>("[data-r]")).map((el) => ({ el, key: el.dataset.r as keyof Runner }));
    const km = Number(road?.dataset.km) || 5, stops = Number(road?.dataset.stops) || 3, WAY = 1450, per = WAY / km, gap = Math.max(1, Math.ceil(64 / per)), t = turns();
    let pos = WAY, at = stops; // he starts out finished
    const pose = (f: number, won: number) => {
      const r = runnerAt(f, won);
      for (const x of limbs) x.el.setAttribute("d", r[x.key] as string);
      body?.setAttribute("transform", `translate(0 ${r.up.toFixed(1)}) rotate(${r.lean.toFixed(1)} 50 72)`);
    };
    const place = (x: number) => {
      pos = x;
      for (const l of layers) if (l.el) l.el.style.transform = `translateX(${(-((x * l.by) % l.tile)).toFixed(1)}px)`;
      const here = x / per;
      say(num, x >= WAY ? String(km) : here.toFixed(1));
      if (done) done.style.transform = `scaleX(${(x / WAY).toFixed(4)})`;
      if (arch) arch.style.transform = `translateX(${(WAY - x).toFixed(1)}px)`;
      if (medal) medal.style.opacity = x >= WAY ? "1" : "0";
      const first = Math.max(1, Math.ceil((here - 90 / per) / gap));
      signs.forEach((s, i) => { const n = (first + i) * gap, on = n < km; s.style.opacity = on ? "1" : "0"; if (on) { say(s, String(n)); s.style.transform = `translateX(${(80 + n * per - x).toFixed(1)}px)`; } });
    };
    const flash = () => { if (k.lively() && a.frame) void move(a.frame, [{ transform: "scale(.93)", opacity: 0.2 }, { transform: "scale(1.04)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], 380); };
    const leg = async (own: () => boolean) => {
      const mine = t.next(), ok = () => own() && mine();
      if (at >= stops) { at = 0; place(0); }
      const from = (at / stops) * WAY, to = ((at + 1) / stops) * WAY, ms = clamp(((to - from) / 185) * 1000, 700, 3400);
      at += 1;
      if (k.lively()) {
        let last = 1;
        await over(ms, ok, (p) => { const e = p < 0.15 ? (p * p) / 0.255 : p > 0.85 ? 1 - ((1 - p) * (1 - p)) / 0.255 : (p - 0.075) / 0.85, x = from + (to - from) * clamp(e, 0, 1); last = Math.max(0, 1 - p * 9); place(x); pose(((x - from) / 66) * Math.PI * 2, last); });
        if (!ok()) { if (!mine()) return; place(to); pose(0, 1); return; }
        const f0 = ((to - from) / 66) * Math.PI * 2;
        void over(260, mine, (p) => pose(f0 * (1 - p) + Math.round(f0 / Math.PI) * Math.PI * p, p));
      } else pose(0, 1);
      place(to);
      if (at >= stops && k.lively()) cheer();
      if (a.n) { await a.to(a.n >= stops ? at % a.n : a.next(), async () => {}, async () => flash()); }
    };
    /** a few bits of paper at the finish */
    const cheer = () => { if (!road) return; for (let i = 0; i < 16; i++) { const b = document.createElement("i"), x = 60 + Math.random() * 90; b.style.cssText = `position:absolute;z-index:5;left:${x}px;top:-8px;width:5px;height:8px;background:${["#ffd23f", "#e0432a", "#fff", "#2bb673"][i % 4]}`; road.append(b); b.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${Math.random() * 50 - 25}px, 105px) rotate(${Math.random() * 700}deg)`, opacity: 1, offset: 0.85 }, { transform: `translate(${Math.random() * 50 - 25}px, 118px) rotate(700deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 700, delay: Math.random() * 260, easing: "ease-in", fill: "both" }).finished.then(() => b.remove(), () => b.remove()); } };
    const go = lf(k.el, "go"), word = go?.textContent ?? "";
    if (go) k.on(go, "click", () => { k.used(8000); void leg(() => true); say(go, at >= stops ? "Run it again" : "Keep going"); });
    return {
      async show(ok) { if (a.turned()) return; await wait(300); do { if (!ok()) return; await leg(ok); say(go, at >= stops ? word : "Keep going"); await wait(500); } while (at < stops && ok() && stops <= 4); },
      rest: () => { t.stop(); if (at < stops && !a.n) at = stops; place((at / stops) * WAY); pose(0, 1); },
      play: (on) => { if (on) a.ahead(); },
    };
  },

  /** judged against a hundred tests that aren't there; how often it says yes is worked out from the owner's own numbers */
  hundred(k) {
    const a = album(k), go = lf(k.el, "go"), out = gw(k.el, "out"), verdict = gw(k.el, "verdict"), rows = gws(k.el, "sqrow"), odds = Number(out?.dataset.odds) || 0.3, fails = read<string[]>(out?.dataset.fail, []), was = verdict?.textContent ?? "", t = turns();
    let tries = 0, yes = 0, f = Math.floor(Math.random() * Math.max(1, fails.length));
    const wave = () => rows.forEach((r, i) => void move(r, [{ transform: "none" }, { transform: "translateX(5px) scale(1.04)", offset: 0.4 }, { transform: "none" }], 420, { delay: i * 45 }));
    const judge = async (ok: () => boolean) => { out?.classList.remove("no"); if (!k.lively()) return true; await over(950, ok, (p) => say(verdict, `Judging… test ${1 + Math.floor(p * p * 98)}`)); return ok(); };
    if (go) k.on(go, "click", async () => {
      k.used(8000);
      if (!(await judge(t.next()))) return;
      const good = Math.random() < odds;
      tries += 1; if (good) yes += 1; else f += 1;
      say(verdict, `${good ? "Accepted!" : `${fails[f % Math.max(1, fails.length)] ?? "Wrong answer"}.`} You: ${yes} of ${tries}`);
      out?.classList.toggle("no", !good);
      if (k.lively()) { if (good) wave(); else void move(out, [{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "none" }], 300); }
    });
    return {
      async show(own) { if (a.turned() || tries) return; const mine = t.next(), ok = () => own() && mine(); wave(); if (await judge(ok)) { say(verdict, was); wave(); await wait(700); } else if (mine()) say(verdict, was); },
      rest: () => { t.stop(); if (!tries) say(verdict, was); },
    };
  },

  /** the reader is kind about it, and for a moment the colours are back */
  oldbadge(k) {
    const a = album(k), go = lf(k.el, "go"), badge = gw(k.el, "badge"), film = gw(k.el, "film"), led = gw(k.el, "led"), tick = gw(k.el, "tick"), msg = gw(k.el, "msg"), was = msg?.textContent ?? "", toon = k.el.querySelector(".aw-toon"), t = turns();
    let calm: (() => void) | null = null;
    const fade = () => { if (film) film.style.opacity = ""; say(msg, was); };
    const tap = async (ok: () => boolean) => {
      say(msg, tick?.dataset.say ?? "");
      if (film) { film.style.transition = k.lively() ? "opacity .7s" : ""; film.style.opacity = "0"; }
      if (k.lively()) {
        void move(badge, [{ transform: "none", easing: "ease-out" }, { transform: "translateY(-7px) rotate(3deg)", offset: 0.2, easing: "ease-in" }, { transform: "translateY(9px) rotate(2.5deg)", offset: 0.32, easing: "ease-out" }, { transform: "translateY(-4px) rotate(2.5deg)", offset: 0.45 }, { transform: "translateY(-4px) rotate(2.5deg)", offset: 0.85, easing: "ease-in-out" }, { transform: "none" }], 3600, { easing: "linear" });
        void move(led, [{ opacity: 0.2 }, { opacity: 1 }], 240, { times: 4 });
        calm?.(); calm = toon ? playToon(toon) : null;
      }
      for (let ms = 0; ms < 3700; ms += 100) { await wait(100); if (!ok()) return; }
      fade();
    };
    if (go) k.on(go, "click", () => { k.used(6000); void tap(t.next()); });
    return { async show(own) { if (a.turned()) return; const mine = t.next(); await wait(300); if (own() && mine()) await tap(mine); }, rest: () => { t.stop(); calm?.(); calm = null; fade(); }, off: () => calm?.() };
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "gw-");
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "gw-", ok);
