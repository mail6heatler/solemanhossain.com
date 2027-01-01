import { clamp, playHere, startShows, wait, type Ctl, type Kit } from "./cardShows";
import { album, all, lf, move, read, steps, store } from "./cardAlbum";
import { leanAt, roadAt } from "@/lib/travelCard";

/**
 * What Adventures' drawn cards do (TravelCard.tsx draws them finished; ProjectFx.tsx downloads this). Six go through the trip's pictures, one a press, each in its
 * own way; three need no pictures. All of them turn over to the story (cardAlbum.ts has what they share). When they play by themselves is cardShows.ts: as the
 * route's vehicle reaches them. A video never plays by itself.
 */
const ARMED_MS = 8000; // after a press or a tap on the sand, a finger draws there instead of moving the page
const px = (n: number) => `${n.toFixed(1)}px`;

const cards: Record<string, (k: Kit) => Ctl> = {
  /** a log flies onto the fire, it flares up, and the next picture comes out of the sparks */
  campfire(k) {
    const a = album(k), log = lf<SVGElement>(k.el, "log"), fire = lf(k.el, "fire"), glow = lf(k.el, "glow"), count = lf(k.el, "count"), sparks = Array.from(lf(k.el, "sparks")?.children ?? []);
    let logs = 0, turn = 0;
    const step = async (own: boolean) => {
      const me = ++turn;
      if (own && count) count.textContent = String(++logs);
      if (k.lively() && log && fire) {
        const dx = fire.offsetLeft + fire.offsetWidth / 2 - 47;
        await move(log, [{ transform: "none", opacity: 1 }, { transform: `translate(${px(dx * 0.55)}, -34px) rotate(150deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${px(dx)}, 15px) rotate(330deg)`, opacity: 1, offset: 0.94 }, { transform: `translate(${px(dx)}, 18px) rotate(335deg)`, opacity: 0 }], 430, { easing: "cubic-bezier(.3,.4,.7,.8)" });
        if (me !== turn) return;
        void move(fire, [{ transform: "none" }, { transform: "scale(1.16, .86)", offset: 0.12 }, { transform: "scale(1.2, 1.52)", offset: 0.36 }, { transform: "scale(1.06, 1.2)", offset: 0.62 }, { transform: "none" }], 1150);
        void move(glow, [{ opacity: 0.5, transform: "none" }, { opacity: 1, transform: "scale(1.45)", offset: 0.3 }, { opacity: 0.5, transform: "none" }], 1250);
        sparks.forEach((s, i) => { const x = (i - 4) * 13 + Math.random() * 14 - 7, y = -58 - Math.random() * 74; void move(s as HTMLElement, [{ transform: "none", opacity: 0 }, { transform: `translate(${px(x * 0.35)}, ${px(y * 0.4)})`, opacity: 1, offset: 0.2 }, { transform: `translate(${px(x)}, ${px(y)}) scale(.4)`, opacity: 0 }], 900 + Math.random() * 500, { delay: i * 28 }); });
        await wait(110);
        if (me !== turn) return;
      }
      await a.to(a.next(),
        () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(-9%) scale(.97)", opacity: 0 }], 210, { easing: "ease-in", stay: true }),
        () => move(a.frame, [{ transform: "translateY(46%) scale(.34)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "translateY(-1.5%) scale(1.015)", opacity: 1, offset: 0.78 }, { transform: "none", opacity: 1 }], 520, { easing: "cubic-bezier(.2,.8,.3,1)" }));
    };
    return steps(k, a, step);
  },

  /** the pole pushes, the walls go by on both sides, and the next picture comes up out of the distance */
  raft(k) {
    const a = album(k), pole = lf<SVGElement>(k.el, "pole"), walls = [lf(k.el, "wa"), lf(k.el, "wb")], rip = lf<SVGElement>(k.el, "rip"), raft = lf(k.el, "raft");
    const step = async () => {
      if (k.lively()) {
        void move(pole, [{ transform: "none" }, { transform: "translateY(-10%) rotate(-2deg)", offset: 0.18 }, { transform: "translateY(17%) rotate(-5deg)", offset: 0.5 }, { transform: "none" }], 1150, { easing: "ease-in-out" });
        void move(raft, [{ transform: "none" }, { transform: "translateY(3px) rotate(1deg)", offset: 0.25 }, { transform: "translateY(-3px) rotate(-.8deg)", offset: 0.55 }, { transform: "none" }], 1150, { easing: "ease-in-out" });
        walls.forEach((w, i) => { const s = i ? 1 : -1; void move(w, [{ transform: "none", opacity: 1 }, { transform: `translateX(${s * 120}%) scale(2.1)`, opacity: 1, offset: 0.52 }, { transform: "scale(.45, .8)", opacity: 0, offset: 0.53 }, { transform: "scale(.72, .9)", opacity: 1, offset: 0.74 }, { transform: "none", opacity: 1 }], 1150, { easing: "cubic-bezier(.4,.1,.6,.9)" }); });
        void move(rip, [{ transform: "translateY(-16%)", opacity: 0.4 }, { transform: "translateY(38%) scale(1.3)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 1150, { easing: "ease-in" });
      }
      await a.to(a.next(),
        () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(1.16) translateY(5%)", opacity: 0 }], 330, { delay: 160, easing: "ease-in", stay: true }),
        () => move(a.frame, [{ transform: "scale(.38)", opacity: 0 }, { transform: "scale(.72)", opacity: 1, offset: 0.4 }, { transform: "scale(1.012)", opacity: 1, offset: 0.86 }, { transform: "none", opacity: 1 }], 640, { easing: "cubic-bezier(.3,.6,.3,1)" }));
    };
    if (raft) raft.style.transformOrigin = "50% 100%";
    return steps(k, a, step);
  },

  /** a name written in the sand, or whatever the visitor draws there, until a wave takes it and leaves the next picture. Nothing is sent or kept */
  sandwave(k) {
    const a = album(k), go = lf(k.el, "go"), carve = lf(k.el, "carve"), ink = lf<HTMLCanvasElement>(k.el, "ink"), wave = lf(k.el, "wave"), crab = lf<SVGElement>(k.el, "crab"), g = ink?.getContext("2d") ?? null;
    const lines: number[][] = [];
    let turn = 0, armed = 0, idle = 0, drew = false;
    const who = () => { const w = (store.get("lc_name") ?? "").trim(); return !w ? "I was here" : w.length <= 14 ? w : w.split(/\s+/)[0].slice(0, 14); };
    const write = (text: string, slow: boolean, soft = false) => {
      if (!carve) return;
      carve.classList.toggle("soft", soft);
      carve.classList.toggle("long", text.length > 9);
      carve.replaceChildren(...(/^[\x20-\x7e]+$/.test(text) ? Array.from(text) : [text]).map((c) => { const t = document.createElement("i"); t.textContent = c; return t; })); // letters that join (Bangla, Arabic) stay one word
      if (slow) Array.from(carve.children).forEach((c, n) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: n * 65, fill: "backwards" }));
    };
    const paint = () => {
      if (!ink || !g) return;
      const w = ink.clientWidth, h = ink.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (ink.width !== Math.round(w * d) || ink.height !== Math.round(h * d)) { ink.width = Math.round(w * d); ink.height = Math.round(h * d); }
      g.clearRect(0, 0, ink.width, ink.height);
      g.lineCap = g.lineJoin = "round";
      for (const [colour, width, down] of [["#fff3d6", 6, 1.6], ["#8d6531", 5, 0], ["#744d1e", 2, -1]] as const) { // the light catches the groove's lower edge
        g.setTransform(d, 0, 0, d, 0, down * d);
        g.strokeStyle = colour; g.lineWidth = width;
        for (const s of lines) { g.beginPath(); for (let i = 0; i + 1 < s.length; i += 2) { const x = (s[i] / 1000) * w, y = (s[i + 1] / 1000) * h; if (i) g.lineTo(x, y); else { g.moveTo(x, y); g.lineTo(x + 0.1, y); } } g.stroke(); }
      }
    };
    const clean = () => { lines.length = 0; paint(); write("Write here", false, true); };
    const wash = async (me: number) => {
      const from = { transform: "translateY(calc(-100% + var(--sea)))" }, to = { transform: "translateY(-7px)" };
      if (!k.lively()) { clean(); await a.to(a.next(), async () => {}, async () => {}); return; }
      void move(crab, [{ transform: "none" }, { transform: "translateX(-70px) rotate(-4deg)", offset: 0.45 }, { transform: "translateX(74px) rotate(4deg)", offset: 0.8 }, { transform: "translateX(74px)" }], 1000, { easing: "ease-in-out", stay: true });
      await a.to(a.next(),
        () => move(wave, [from, { transform: "translateY(calc(-100% + var(--sea) - 9px))", offset: 0.2 }, to], 720, { easing: "cubic-bezier(.4,.1,.4,1)", stay: true }),
        async () => { if (me === turn) clean(); await move(wave, [to, from], 980, { easing: "cubic-bezier(.3,0,.3,1)" }); void move(crab, [{ transform: "translateX(74px)" }, { transform: "none" }], 620, { easing: "cubic-bezier(.3,.8,.4,1)" }); });
    };
    const step = async (own: boolean) => {
      const me = ++turn;
      clearTimeout(idle);
      if (own) { write(who(), k.lively()); if (k.lively()) await wait(700 + who().length * 65); if (me !== turn) return; }
      await wash(me);
    };
    const arm = () => { if (!ink) return; ink.classList.add("pj-armed"); clearTimeout(armed); armed = window.setTimeout(() => ink.classList.remove("pj-armed"), ARMED_MS); };
    if (go) k.on(go, "click", arm);
    const size = ink ? new ResizeObserver(paint) : null;
    if (ink) {
      size?.observe(ink);
      let now: number[] | null = null, r = ink.getBoundingClientRect(), x0 = 0, y0 = 0;
      const at = (e: PointerEvent) => [Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * 1000), Math.round(clamp((e.clientY - r.top) / r.height, 0, 1) * 1000)];
      k.on(ink, "pointerdown", (e: PointerEvent) => {
        drew = false;
        if (e.button || (e.pointerType !== "mouse" && !ink.classList.contains("pj-armed"))) return;
        r = ink.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; now = at(e);
        clearTimeout(idle);
        try { ink.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
      });
      k.on(ink, "pointermove", (e: PointerEvent) => {
        if (!now) return;
        if (!drew) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return; drew = true; k.used(ARMED_MS); if (!lines.length) { turn++; carve?.replaceChildren(); } lines.push(now); if (lines.length > 30) lines.shift(); }
        if (now.length < 400) now.push(...at(e));
        paint();
      }, { passive: true });
      const up = () => { if (!now) return; now = null; if (!drew) return; k.used(ARMED_MS); if (ink.classList.contains("pj-armed")) arm(); idle = window.setTimeout(() => void wash(++turn), 1500); }; // the sea comes once the finger has rested
      k.on(ink, "pointerup", up);
      k.on(ink, "pointercancel", up);
      k.on(ink, "click", (e: PointerEvent) => { if (!drew) { if (e.pointerType === "mouse") k.el.querySelector<HTMLAnchorElement>(".card-link")?.click(); else { k.used(ARMED_MS); arm(); } } drew = false; });
    }
    return steps(k, a, step, { off: () => { clearTimeout(armed); clearTimeout(idle); size?.disconnect(); } });
  },

  /** hold on: the bus sways along the road. A video plays in the doorway until the ride is over; otherwise the next picture is at the door */
  busdoor(k) {
    const a = album(k), go = lf(k.el, "go"), bus = lf(k.el, "bus"), road = lf(k.el, "road"), wheels = all<SVGElement>(k.el, "wheel"), word = go?.textContent ?? "";
    const ride = (ms: number) => {
      void move(bus, [{ transform: "none" }, { transform: "rotate(.9deg) translateY(1px)", offset: 0.12 }, { transform: "rotate(-.9deg) translateY(-2.500px)", offset: 0.32 }, { transform: "rotate(.7deg)", offset: 0.55 }, { transform: "rotate(-.5deg) translateY(-1.500px)", offset: 0.77 }, { transform: "none" }], ms, { easing: "ease-in-out" });
      void move(road, [{ transform: "none" }, { transform: "translateX(-60px)" }], 260, { times: Math.round(ms / 260), easing: "linear" });
      wheels.forEach((w) => void move(w, [{ transform: "none" }, { transform: "rotate(-720deg)" }], ms, { easing: "cubic-bezier(.3,.1,.5,1)" }));
    };
    k.on(k.el, "lf-clip", () => { if (go) go.textContent = k.el.classList.contains("lf-plays") ? go.dataset.stop || "Hop off" : word; });
    const next = () => a.to(a.next(),
      () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-9%)", opacity: 0 }], 260, { easing: "ease-in", stay: true }),
      () => move(a.frame, [{ transform: "translateX(9%)", opacity: 0 }, { transform: "none", opacity: 1 }], 380));
    let watched = false;
    const step = async (own: boolean) => {
      if (own && k.el.classList.contains("lf-plays")) { a.toggle(); if (a.n > 1) await next(); return; }
      if (own && a.clip() && !(watched && a.n > 1)) { watched = true; a.toggle(); return; }
      if (k.lively()) ride(1500);
      if (a.n > 1) { watched = false; await next(); } else await wait(k.lively() ? 1300 : 0);
    };
    return steps(k, a, step);
  },

  /** a low bridge comes at the train, he gets down in time, and there's another picture on the other side of it */
  trainroof(k) {
    const a = album(k), me = lf(k.el, "me"), bridge = lf<SVGElement>(k.el, "bridge"), count = lf(k.el, "count");
    let ducked = 0;
    const step = async (own: boolean) => {
      if (own && count) count.textContent = String(++ducked);
      if (k.lively()) {
        const w = k.el.offsetWidth;
        void move(bridge, [{ transform: "none" }, { transform: `translateX(-${w + 130}px)` }], 820, { easing: "linear" });
        void move(me, [{ transform: "none" }, { transform: "scale(1.16, .5)", offset: 0.24 }, { transform: "scale(1.16, .48)", offset: 0.6 }, { transform: "scale(.93, 1.13)", offset: 0.8 }, { transform: "none" }], 900, { easing: "ease-out" });
      }
      await a.to(a.next(),
        () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-60%) rotate(-2deg)", opacity: 0 }], 330, { delay: 180, easing: "ease-in", stay: true }),
        () => move(a.frame, [{ transform: "translateX(64%) rotate(2deg)", opacity: 0 }, { transform: "translateX(-1.500%)", opacity: 1, offset: 0.72 }, { transform: "none", opacity: 1 }], 440, { easing: "cubic-bezier(.2,.8,.3,1)" }));
    };
    return steps(k, a, step);
  },

  /** the picture goes back into its bag, and another bag is opened */
  bagpath(k) {
    const a = album(k), bags = Array.from(k.el.querySelectorAll<HTMLButtonElement>("[data-bag]"));
    /** from the picture's place to a bag, in the card's own pixels */
    const to = (i: number) => {
      const b = bags[Math.min(i, bags.length - 1)], f = a.frame;
      if (!b || !f) return "scale(.1)";
      f.getAnimations().forEach((x) => x.cancel()); // measured where it stands, not where it's going
      const z = b.getBoundingClientRect().width / b.offsetWidth || 1, p = b.getBoundingClientRect(), q = f.getBoundingClientRect();
      return `translate(${px((p.left + p.width / 2 - q.left - q.width / 2) / z)}, ${px((p.top + p.height / 2 - q.top - q.height / 2) / z)}) scale(.08)`;
    };
    const open = async (i: number) => {
      const from = a.at();
      bags.forEach((b, n) => b.classList.toggle("on", n === i));
      if (k.lively()) void move(bags[i]?.firstElementChild ?? null, [{ transform: "none" }, { transform: "translateY(-12px) rotate(-7deg)", offset: 0.3 }, { transform: "translateY(0) scale(1.09, .88)", offset: 0.6 }, { transform: "none" }], 520);
      await a.to(i,
        () => move(a.frame, [{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: to(from), opacity: 0 }], 270, { easing: "cubic-bezier(.5,0,.8,.6)", stay: true }),
        () => { const at = to(i); return move(a.frame, [{ transform: at, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: "scale(1.02)", opacity: 1, offset: 0.8 }, { transform: "none", opacity: 1 }], 470, { easing: "cubic-bezier(.2,.8,.3,1)" }); });
    };
    bags.forEach((b, i) => k.on(b, "click", () => { k.used(); if (i !== a.at() || !a.n) void open(i); }));
    return steps(k, a, () => open(a.next()));
  },

  /**
   * He lets go and the sky goes by until he's at the next dream; after the deepest he's shot back up to the first. Only the dream he leaves and the one he comes
   * to are there at all, with open sky between them that goes from the colour where the one ends to the colour where the other starts (--from, --gap). Presses wait their turn.
   */
  freefall(k) {
    const a = album(k), sky = lf(k.el, "fall"), him = lf(k.el, "him"), body = lf(k.el, "body"), chute = lf<SVGElement>(k.el, "chute"), rush = lf<SVGElement>(k.el, "rush"), cord = lf(k.el, "cord"), live = lf(k.el, "dream"), go = lf(k.el, "go");
    const stops = all(k.el, "stop"), dots = all<HTMLButtonElement>(k.el, "dot"), drops = Array.from(lf(k.el, "splash")?.children ?? []), word = go?.textContent ?? "", n = stops.length;
    let at = 0, busy = false, want: number[] = [];
    const zone = (i: number) => stops[i].dataset.zone ?? "air";
    const wear = (i: number) => { if (him) him.className = `jnf-him z-${zone(i)}`; };
    const mark = (i: number) => { dots.forEach((d, j) => d.classList.toggle("on", j === i)); if (go && n > 1) go.textContent = i === n - 1 ? go.dataset.stop || word : word; };
    const fall = async (to: number, own: boolean) => {
      const from = at, A = stops[from], B = stops[to];
      if (!B || !sky) return;
      if (to === from) { // a list of one dream: he hops
        if (k.lively()) await Promise.all([move(body, [{ transform: "none" }, { transform: "translateY(7%) scale(1.07, .92)", offset: 0.18 }, { transform: "translateY(-26%) scale(.95, 1.07)", offset: 0.5 }, { transform: "translateY(4%) scale(1.04, .96)", offset: 0.82 }, { transform: "none" }], 760, { easing: "ease-in-out" }), move(chute, [{ transform: "none" }, { transform: "translateY(-16%) scale(.9, 1.08)", offset: 0.5 }, { transform: "scale(1.06, .95)", offset: 0.82 }, { transform: "none" }], 760, { easing: "ease-in-out" })]);
        return;
      }
      at = to;
      const up = to < from, lively = k.lively(), say = lf(B, "say"), flag = lf<SVGElement>(B, "flag");
      if (own && live) live.textContent = B.dataset.text ?? "";
      if (!lively) { A.classList.remove("on"); B.classList.add("on"); wear(to); mark(to); if (a.n) void a.to(a.next(), async () => {}, async () => {}); return; }
      const far = Math.abs(to - from), quick = want.length > 0, gap = quick ? 0.4 : Math.min(3, 0.55 + 0.35 * far), ms = quick ? 620 : Math.min(1700, 940 + 110 * far), d = up ? 1 : -1, ease = "cubic-bezier(.5,.06,.24,1)";
      A.style.setProperty("--gap", "0"); // or the sky it came with would lie over the other's
      B.style.setProperty("--from", A.style.getPropertyValue(up ? "--a" : "--c"));
      B.style.setProperty("--gap", gap.toFixed(2));
      B.classList.toggle("rise", up);
      const y = (p: number) => ({ transform: `translateY(${(p * (1 + gap) * 100).toFixed(1)}%)` });
      B.classList.add("on");
      const there = Promise.all([move(A, [y(0), y(d)], ms, { easing: ease, stay: true }), move(B, [y(-d), y(0)], ms, { easing: ease })]);
      void move(rush, [{ transform: `translateY(${up ? -50 : 0}%)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0.9, offset: 0.6 }, { transform: `translateY(${up ? 0 : -50}%)`, opacity: 0 }], ms, { easing: ease });
      void move(chute, [{ transform: "none", opacity: 1 }, { transform: "scale(.12, .5)", opacity: 0, offset: 0.16 }, { transform: "scale(.12, .5)", opacity: 0, offset: 0.74 }, { transform: "scale(1.16, .9)", opacity: 1, offset: 0.9 }, { transform: "none", opacity: 1 }], ms + 160, { easing: "linear" });
      void move(body, up
        ? [{ transform: "none" }, { transform: "translateY(9%) scale(1.1, .86)", offset: 0.1 }, { transform: "translateY(-12%) scale(.9, 1.16)", offset: 0.3 }, { transform: "translateY(-9%) scale(.92, 1.13) rotate(5deg)", offset: 0.65 }, { transform: "translateY(3%)", offset: 0.9 }, { transform: "none" }]
        : [{ transform: "none" }, { transform: "translateY(-5%) scale(1.05, .95)", offset: 0.08 }, { transform: "translateY(13%) scale(.93, 1.1) rotate(-9deg)", offset: 0.3 }, { transform: "translateY(10%) scale(.94, 1.08) rotate(9deg)", offset: 0.58 }, { transform: "translateY(12%) rotate(-3deg)", offset: 0.76 }, { transform: "translateY(-7%) scale(1.05, .95)", offset: 0.9 }, { transform: "none" }], ms + 160, { easing: "linear" });
      if (zone(to) === "cord") void move(cord, [{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1, offset: 0.9 }, { opacity: 1 }], ms + 160, { easing: "linear" });
      void move(say, [{ transform: "scale(.7)", opacity: 0 }, { transform: "scale(.7)", opacity: 0, offset: 0.5 }, { transform: "scale(1.07)", opacity: 1, offset: 0.84 }, { transform: "none", opacity: 1 }], ms + 120, { easing: "linear" });
      void move(flag, [{ transform: "translateY(-60%) scale(.3)", opacity: 0 }, { transform: "translateY(-60%) scale(.3)", opacity: 0, offset: 0.66 }, { transform: "translateY(6%) scale(1.2, .9)", opacity: 1, offset: 0.9 }, { transform: "none", opacity: 1 }], ms + 320, { easing: "linear" });
      if (a.n) void a.to(a.next(), () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: `translateY(${d * 10}%)`, opacity: 0 }], 260, { stay: true }), () => move(a.frame, [{ transform: `translateY(${-d * 12}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], 420));
      await wait(ms * 0.42); // half way, where nobody looks at what he's wearing
      wear(to); mark(to);
      if (zone(to) === "sea" && zone(from) !== "sea") drops.forEach((e, i) => { const x = (i - 4) * 15, h = 46 + ((i * 37) % 50); void move(e as HTMLElement, [{ transform: "none", opacity: 0 }, { transform: `translate(${px(x * 0.6)}, ${px(-h)})`, opacity: 1, offset: 0.4 }, { transform: `translate(${px(x)}, 14px)`, opacity: 0 }], 620, { delay: ms * 0.06, easing: "ease-out" }); });
      await there;
      A.classList.remove("on");
      A.getAnimations().forEach((x) => x.cancel()); // or it would still be out of sight if it's ever shown without moving
    };
    const ask = async (i: number, own: boolean) => {
      if (busy) { if (own && want.length < 3) want.push(i); return; }
      busy = true;
      try { await fall(i, own); while (want.length) await fall(want.shift()!, true); } finally { busy = false; }
    };
    const next = () => ((want.length ? want[want.length - 1] : at) + 1) % Math.max(1, n);
    dots.forEach((b, i) => k.on(b, "click", () => { k.used(); want = []; void ask(i, true); }));
    return steps(k, a, (own) => ask(next(), own));
  },

  /** the claw goes where it's aimed (or wherever it likes), grabs a capsule and drops it in the chute; now and then it slips */
  clawgame(k) {
    const a = album(k), glass = lf(k.el, "glass"), hang = lf(k.el, "hang"), claw = lf(k.el, "claw"), slip = lf(k.el, "slip"), which = lf(k.el, "which"), dream = lf(k.el, "dream");
    const caps = Array.from(k.el.querySelectorAll<HTMLElement>("[data-cap]")), dreams = read<{ text: string; done: boolean }[]>(glass?.dataset.dreams, []);
    const HOME = 0.87;
    /** the dreams still in the machine, and how they came to be there: more than twelve wait for the next filling */
    let left = dreams.map((_, i) => i).slice(0, caps.length), filled = caps.length, busy = false, want: number | null = null, tries = 0, last = Number(glass?.dataset.first) || 0;
    const held = new Map<number, number>(left.map((d, i) => [d, i])); // which capsule each is in
    const fill = () => {
      if (filled >= dreams.length) filled = 0;
      left = dreams.map((_, i) => i).slice(filled, filled + caps.length); filled += left.length; held.clear();
      left.forEach((d, i) => { held.set(d, i); caps[i].classList.remove("gone"); caps[i].classList.toggle("gold", dreams[d].done); });
    };
    const say = (d: number) => { last = d; if (which) which.textContent = `${d + 1}/${dreams.length}`; if (dream) dream.textContent = dreams[d].text; if (k.lively()) void move(slip, [{ transform: "scale(.96)" }, { transform: "scale(1.03)", offset: 0.5 }, { transform: "none" }], 300); };
    const grab = async (x: number | null, own: boolean) => {
      if (!glass || !dreams.length) return;
      if (busy) { if (own) want = x ?? -1; return; } // a press while it's working is the next go
      busy = true;
      try {
        if (!left.length) fill();
        const w = glass.clientWidth, h = glass.clientHeight, mid = (c: HTMLElement) => (c.offsetLeft + c.offsetWidth / 2) / w;
        // only what nothing lies on can be lifted: the nearest to where it's aimed, or any but the last one shown
        const free = left.filter((d) => { const c = caps[held.get(d)!]; return !left.some((e) => { const o = caps[held.get(e)!]; return o !== c && o.offsetTop < c.offsetTop - 3 && Math.abs(o.offsetLeft - c.offsetLeft) < c.offsetWidth * 0.8; }); });
        const pool = free.length ? free : left, others = pool.filter((d) => d !== last);
        const d = x === null ? (others.length ? others : pool)[Math.floor(Math.random() * (others.length || pool.length))] : pool.reduce((b, e) => (Math.abs(mid(caps[held.get(e)!]) - x) < Math.abs(mid(caps[held.get(b)!]) - x) ? e : b));
        const c = caps[held.get(d)!];
        if (!k.lively() || !hang || !claw) { c.classList.add("gone"); left = left.filter((e) => e !== d); say(d); if (a.n) void a.to(a.next(), async () => {}, async () => {}); return; }
        const cx = mid(c) * w, home = HOME * w, down = Math.max(4, c.offsetTop + c.offsetHeight * 0.42 - claw.offsetHeight), at = (n: number) => ({ transform: `translateX(${px(n)})` }), deep = (n: number) => ({ transform: `translateY(${px(n)})` });
        tries++;
        const drops = tries > 1 && Math.random() < 0.24; // as they do
        await move(hang, [at(home), at(cx)], 260 + Math.abs(home - cx) * 1.9, { easing: "ease-in-out", stay: true });
        await move(claw, [deep(0), deep(down)], 380, { easing: "ease-in", stay: true });
        claw.classList.add("shut");
        await wait(170);
        c.style.zIndex = "2";
        const lift = Math.min(down, h * 0.5) * (drops ? 0.5 : 1);
        void move(c, [deep(0), deep(-lift)], drops ? 300 : 460, { easing: "ease-out", stay: true });
        await move(claw, [deep(down), deep(down - lift)], drops ? 300 : 460, { easing: "ease-out", stay: true });
        if (drops) {
          claw.classList.remove("shut");
          if (dream && glass.dataset.slip) dream.textContent = glass.dataset.slip;
          if (which) which.textContent = "Oh no";
          void move(c, [deep(-lift), deep(0), { transform: `translateY(${px(-lift * 0.25)}) rotate(20deg)` }, { transform: "none" }], 480, { easing: "ease-in" });
          await move(claw, [deep(down - lift), deep(0)], 420, { stay: true });
          await move(hang, [at(cx), at(home)], 420, { easing: "ease-in-out" });
          await wait(500);
          return;
        }
        const over = home - cx;
        void move(c, [{ transform: `translate(0, ${px(-lift)})` }, { transform: `translate(${px(over)}, ${px(-lift)})` }], 480, { easing: "ease-in-out", stay: true });
        if (down - lift > 1) void move(claw, [deep(down - lift), deep(down - lift)], 480, { stay: true });
        await move(hang, [at(cx), at(home)], 480, { easing: "ease-in-out" });
        claw.classList.remove("shut");
        void move(claw, [deep(down - lift), deep(0)], 300);
        await move(c, [{ transform: `translate(${px(over)}, ${px(-lift)})` }, { transform: `translate(${px(over)}, ${px(h - c.offsetTop)}) rotate(160deg)` }], 420, { easing: "cubic-bezier(.5,0,.9,.6)", stay: true });
        c.classList.add("gone"); c.style.zIndex = "";
        void move(c, [{ transform: "none" }, { transform: "none" }], 1);
        left = left.filter((e) => e !== d);
        say(d);
        if (a.n) await a.to(a.next(), () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.94)", opacity: 0 }], 200, { stay: true }), () => move(a.frame, [{ transform: "scale(.5)", opacity: 0 }, { transform: "scale(1.02)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 400));
      } finally {
        busy = false;
        if (want !== null) { const x2 = want; want = null; void grab(x2 < 0 ? null : x2, true); }
      }
    };
    if (glass) k.on(glass, "click", (e: MouseEvent) => { k.used(); const r = glass.getBoundingClientRect(); void grab(e.detail === 0 ? null : clamp((e.clientX - r.left) / r.width, 0, 1), true); });
    return steps(k, a, (own) => grab(null, own));
  },

  /** the jeep drives to the next flag; from the last one it sees the sun come up, and then it starts again from the foot */
  jeepclimb(k) {
    const a = album(k), hill = lf(k.el, "hill"), drive = lf(k.el, "drive"), jeep = lf(k.el, "jeep"), which = lf(k.el, "which"), dream = lf(k.el, "dream"), stage = k.el.querySelector(".lf-stage");
    const hops = Number(hill?.dataset.hops) || 4, stops = read<string[]>(hill?.dataset.stops, []), flags = Array.from(k.el.querySelectorAll<HTMLElement>("[data-flag]")), n = stops.length;
    let at = Number(hill?.dataset.from) || 0, turn = 0;
    const end = n || hops; // the last place it goes to
    const stand = (f: number) => { const [x, y] = roadAt(f), [dir, lean] = leanAt(f); if (drive) drive.style.transform = `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)`; if (jeep) jeep.style.transform = `rotate(${lean.toFixed(1)}deg) scaleX(${dir})`; };
    const say = (i: number) => { if (i >= end && hill?.dataset.top) { if (which) which.textContent = `${end}/${end}`; if (dream) dream.textContent = hill.dataset.top; } else if (n) { if (which) which.textContent = `${i + 1}/${n}`; if (dream) dream.textContent = stops[i]; } };
    /** with every stop on the road, the last is the top itself */
    const place = (i: number) => (i >= end ? 1 : i / hops);
    const step = async () => {
      const me = ++turn, from = at >= end ? 0 : at, to = at >= end ? 1 : at + 1;
      stage?.classList.remove("jn-top");
      at = to;
      const f0 = place(from), f1 = place(to);
      if (k.lively()) {
        const parts = Array.from({ length: 15 }, (_, i) => f0 + ((f1 - f0) * i) / 14);
        const ms = 500 + (f1 - f0) * 2600;
        void move(jeep, parts.map((f) => { const [dir, lean] = leanAt(f); return { transform: `rotate(${lean.toFixed(1)}deg) scaleX(${dir})` }; }), ms, { easing: "ease-in-out" });
        stand(f1);
        await move(drive, parts.map((f) => { const [x, y] = roadAt(f); return { transform: `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)` }; }), ms, { easing: "ease-in-out" });
      } else stand(f1);
      if (me !== turn) return;
      say(to);
      const flag = flags[to - 1]?.firstElementChild;
      if (flag && k.lively()) void move(flag, [{ transform: "none" }, { transform: "scale(1.5) rotate(-9deg)" }, { transform: "none" }], 420);
      if (to >= end) stage?.classList.add("jn-top");
      if (a.n) await a.to(a.next(), () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(-8%)", opacity: 0 }], 220, { stay: true }), () => move(a.frame, [{ transform: "translateY(10%) scale(.95)", opacity: 0 }, { transform: "none", opacity: 1 }], 380));
    };
    return steps(k, a, step);
  },

  /** one more gets in, the doors try, and bounce off somebody; when it's really full they close, the train goes and the next one is as bad */
  rushdoors(k) {
    const a = album(k), da = lf(k.el, "da"), db = lf(k.el, "db"), car = lf(k.el, "car"), board = lf(k.el, "board"), count = lf(k.el, "count"), me = lf(k.el, "me");
    const heads = Array.from(k.el.querySelectorAll<HTMLElement>("[data-head]")), says = read<string[]>(board?.dataset.says, []), START = heads.filter((h) => h.classList.contains("in")).length;
    const OPEN = 28, SHUT = -20; // how far the leaves stand aside, and how far over the gap they go to close it, in % of a leaf
    let inside = START, line = 0, busy = false, again = false;
    const leaves = (frames: (s: number) => Keyframe[], ms: number, stay = false) => Promise.all([[da, -1], [db, 1]].map(([el, s]) => move(el as HTMLElement | null, frames(s as number), ms, { easing: "ease-in-out", stay })));
    const x = (n: number): Keyframe => ({ transform: `translateX(${n}%)` });
    const tell = (text: string | undefined) => { if (!board || !text) return; board.textContent = text; if (k.lively()) void move(board, [{ opacity: 0 }, { opacity: 1 }], 220); };
    const step = async (own: boolean): Promise<void> => {
      if (busy) { if (own) again = true; return; }
      busy = true;
      const lively = k.lively();
      try {
        if (inside < heads.length) {
          const h = heads[inside++];
          if (count) count.textContent = String(inside);
          h.classList.add("in");
          tell(says[++line % Math.max(1, says.length)]);
          if (lively) {
            void move(h, [{ transform: "translateY(150%) scale(1.2)" }, { transform: "translateY(-9%) scale(.94, 1.08)", offset: 0.7 }, { transform: "none" }], 420, { easing: "cubic-bezier(.3,.7,.4,1)" });
            heads.slice(0, inside - 1).forEach((o, i) => void move(o, [{ transform: "none" }, { transform: `translateX(${i % 2 ? 7 : -7}%) scale(.95, 1.04)` }, { transform: "none" }], 360, { delay: 120 + i * 18 }));
            void move(me, [{ transform: "none" }, { transform: "scale(.88, 1.07)", offset: 0.4 }, { transform: "scale(1.04, .97)", offset: 0.7 }, { transform: "none" }], 520, { delay: 110 });
            await wait(330);
            await leaves((s) => [x(s * OPEN), x(s * 6), x(s * 12), x(s * 5), x(s * OPEN)], 720); // shut, no, shut, no
          }
        } else if (lively) { // that's it: even they can't get another one in
          tell(says[0]);
          await leaves((s) => [x(s * OPEN), x(s * SHUT)], 620, true);
          await move(car, [{ transform: "none" }, { transform: "translateX(-112%)" }], 820, { easing: "cubic-bezier(.6,0,.9,.6)", stay: true });
          heads.forEach((h, i) => h.classList.toggle("in", i < START));
          inside = START;
          if (count) count.textContent = String(START);
          await wait(260);
          await move(car, [{ transform: "translateX(112%)" }, { transform: "none" }], 900, { easing: "cubic-bezier(.1,.5,.3,1)" });
          await leaves((s) => [x(s * SHUT), x(s * OPEN)], 560);
        } else { heads.forEach((h, i) => h.classList.toggle("in", i < START)); inside = START; if (count) count.textContent = String(START); }
        if (a.n) await a.to(a.next(), () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-10%)", opacity: 0 }], 220, { stay: true }), () => move(a.frame, [{ transform: "translateX(10%)", opacity: 0 }, { transform: "none", opacity: 1 }], 340));
      } finally {
        busy = false;
        if (again) { again = false; void step(true); }
      }
    };
    return steps(k, a, step);
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "jn-");
/** the live editor's Play */
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "jn-", ok);
