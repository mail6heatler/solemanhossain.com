import { playHere, startShows, wait, type Ctl, type Kit } from "./cardShows";
import { album, all, lf, move, paceOf, read, steps, type Album } from "./cardAlbum";
import { CHIPS, CLUES, FLOORS, HOOKS, IDLE, KEYS, LINES, MARKS, MEDALS, PACKED, PATCHES, PIECES, SHOP_TIME, SLIDERS, SPINES, STAMPS, TIERS, TILES, backOf, boxNo, campAt, codeOf, hitsOf, initials, leanOf, markOf, medalOf, platesOf, readingOf, roomOf, stationAt, tallOf } from "./tplParts";

/**
 * What the template cards do (TplCard.tsx draws them finished; ProjectFx.tsx downloads this). Each press goes one step on: the next picture and the next thing
 * on the list, whichever there are more of; a card with one picture or none keeps it and turns its list. How fast is the owner's Speed (`paceOf`), and a card
 * they keep still changes at once. When one plays by itself is cardShows.ts.
 */
type Deck = {
  a: Album; /** things on the list, with what the drawing needs from each (tplParts.ts, saidOn) */ rows: [string, string, string?][]; /** steps before it starts over */ n: number; at: () => number; next: () => number;
  /** Goes to step `i`: `out` takes the old picture away, `come` brings the new one; the words change in between. */
  to: (i: number, out: () => Promise<unknown>, come: () => Promise<unknown>, pause?: number) => Promise<void>;
  /** a pause at the card's own speed */ rest: (ms: number) => Promise<void>;
};
function deck(k: Kit, write?: (i: number) => void): Deck {
  const a = album(k), row = lf(k.el, "row"), t = lf(k.el, "rt"), s = lf(k.el, "rs"), rows = read<Deck["rows"]>(row?.dataset.rows, []);
  // six photos and five lines go round together only after thirty: stopping at the longer of the two showed one line twice in a row
  const both = (x: number, y: number): number => (y ? both(y, x % y) : x), n = rows.length ? (Math.max(a.n, 1) * rows.length) / both(Math.max(a.n, 1), rows.length) : Math.max(a.n, 1), pace = paceOf(k.el), rest = (ms: number) => wait(ms / pace);
  let at = 0, turn = 0;
  const say = (i: number) => {
    if (rows.length) { const r = rows[i % rows.length]; if (t) t.textContent = r[0]; if (s) s.textContent = r[1]; }
    write?.(i);
  };
  return {
    a, rows, n, rest, at: () => at, next: () => (at + 1) % n,
    async to(i, out, come, pause = 260) {
      const me = ++turn;
      at = i;
      if (!k.lively()) { say(i); if (a.n > 1) await a.to(i % a.n, out, come); return; }
      if (a.n > 1) { await a.to(i % a.n, async () => { await out(); if (me === turn) say(i); }, come); if (me === turn) say(i); return; }
      await rest(pause); // one picture, or a drawing: it stays, and the thing and its words go on
      if (me === turn) say(i);
      await rest(pause);
    },
  };
}
/** Tiers and pieces: which one is on, and the list's next page written on them when it's longer than they are. */
function places(k: Kit, d: Deck, size: number, face: (text: string, i: number) => string) {
  const picks = all(k.el, "pick");
  let page = 0;
  return {
    picks,
    at: (i: number) => picks[d.rows.length ? (i % d.rows.length) % size : i % Math.max(1, picks.length)],
    mark(i: number) {
      const r = d.rows.length ? i % d.rows.length : i % Math.max(1, picks.length), now = Math.floor(r / size);
      if (d.rows.length > size && now !== page) {
        page = now;
        picks.forEach((el, j) => { const x = d.rows[page * size + j], w = el.firstElementChild; el.classList.toggle("off", !x); if (x && w) { w.textContent = face(x[0], page * size + j); el.setAttribute("aria-label", x[0]); } });
      }
      picks.forEach((el, j) => el.classList.toggle("on", j === r % size));
    },
    /** pressing one goes straight to it */
    onPick(go: (i: number) => void) { picks.forEach((el, j) => { if (el instanceof HTMLButtonElement) k.on(el, "click", () => { k.used(); go(page * size + j); }); }); },
  };
}
/** the next step; with nothing to go round (no list, and one picture or none) a thing still goes through its own places */
const around = (d: Deck) => { let c = 0; return () => (d.n > 1 ? d.next() : d.rows.length ? 0 : ++c); };
/** how far `to` is from `from`, in the card's own pixels whatever it's shrunk to */
const between = (from: Element, to: Element) => {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), z = a.width / ((from as HTMLElement).offsetWidth || a.width) || 1;
  return [(b.left + b.width / 2 - a.left - a.width / 2) / z, (b.top + b.height / 2 - a.top - a.height / 2) / z] as const;
};

const cards: Record<string, (k: Kit) => Ctl> = {
  /** the lid hops, the next tier slides out, and its picture comes from behind the carrier */
  tiffin(k) {
    const d = deck(k, (i) => tiers.mark(i)), tiers = places(k, d, TIERS, (t, i) => t || String(i + 1)), lid = lf(k.el, "lid");
    const go = (i: number) => {
      if (k.lively()) void move(lid, [{ transform: "none" }, { transform: "translateY(-9px) rotate(-5deg)", offset: 0.35 }, { transform: "translateY(-9px) rotate(4deg)", offset: 0.6 }, { transform: "none" }], 620, { easing: "ease-in-out" });
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-46%) scale(.62)", opacity: 0 }], 300, { easing: "cubic-bezier(.5,0,.8,.4)", stay: true }),
        () => move(d.a.frame, [{ transform: "translateX(-52%) scale(.55)", opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "translateX(2%) scale(1.01)", opacity: 1, offset: 0.78 }, { transform: "none", opacity: 1 }], 520, { easing: "cubic-bezier(.2,.8,.3,1)" }));
    };
    tiers.onPick((i) => void go(i));
    return steps(k, d.a, () => go(d.next()));
  },

  /** the striker hits the next friend's piece, which drops into the nearest pocket and is put back on its line */
  carrom(k) {
    const d = deck(k, (i) => men.mark(i)), men = places(k, d, PIECES, initials), striker = lf(k.el, "striker"), holes = all(k.el, "hole");
    const go = async (i: number) => {
      const man = men.at(i);
      if (k.lively() && man && holes.length) {
        const shown = !!striker?.offsetWidth;
        if (shown && striker) { const [x, y] = between(striker, man); void move(striker, [{ transform: "none" }, { transform: "translateY(4px)", offset: 0.3 }, { transform: `translate(${x * 0.8}px, ${y * 0.62}px)`, offset: 0.52, easing: "ease-out" }, { transform: "none" }], 620, { easing: "ease-in" }); await d.rest(300); }
        const far = holes.map((h) => between(man, h)).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
        man.style.zIndex = "2";
        void move(man, [{ transform: "none", opacity: 1 }, { transform: `translate(${far[0]}px, ${far[1]}px)`, opacity: 1, offset: 0.34, easing: "ease-in" }, { transform: `translate(${far[0]}px, ${far[1]}px) scale(.3)`, opacity: 0, offset: 0.46 }, { transform: "translateY(-16px) scale(1.15)", opacity: 0, offset: 0.7 }, { transform: "none", opacity: 1 }], 1050, { easing: "cubic-bezier(.2,.7,.4,1)" }).then(() => { man.style.zIndex = ""; });
        await d.rest(260);
      }
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.9)", opacity: 0 }], 200, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "scale(1.12) rotate(-1.5deg)", opacity: 0 }, { transform: "scale(.99)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 380));
    };
    men.onPick((i) => void go(i));
    return steps(k, d.a, () => go(d.next()));
  },

  /** the bell rings, the wheels turn, and the next picture rolls into the tin */
  ricksha(k) {
    const d = deck(k), bell = lf(k.el, "bell"), tin = lf(k.el, "tin"), row = lf(k.el, "row"), wheels = all(k.el, "wheel");
    return steps(k, d.a, () => {
      if (k.lively()) {
        void move(bell, [{ transform: "none" }, { transform: "rotate(16deg)" }, { transform: "rotate(-14deg)" }, { transform: "none" }], 150, { times: 4 });
        wheels.forEach((w) => void move(w, [{ transform: "rotate(0deg)" }, { transform: "rotate(-600deg)" }], 1250, { easing: "cubic-bezier(.4,.1,.3,1)" }));
        void move(tin, [{ transform: "none" }, { transform: "translateY(-3px) rotate(-.4deg)" }, { transform: "translateY(1px) rotate(.4deg)" }, { transform: "none" }], 280, { times: 3, delay: 180 });
        void move(row, [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], 1000);
      }
      return d.to(d.next(),
        () => move(d.a.frame, [{ transform: "none" }, { transform: "translateX(-125%)" }], 430, { delay: 90, easing: "cubic-bezier(.5,0,.85,.5)", stay: true }),
        () => move(d.a.frame, [{ transform: "translateX(125%)" }, { transform: "translateX(-1.5%)", offset: 0.78 }, { transform: "none" }], 640, { easing: "cubic-bezier(.15,.7,.3,1)" }), 420);
    });
  },

  /** the page is torn off: the next one was under it all along */
  almanac(k) {
    const leaf = lf(k.el, "leaf"), under = lf(k.el, "under"), t = lf(k.el, "rt"), counts = t?.textContent === "1" && !read<unknown[]>(lf(k.el, "row")?.dataset.rows, []).length;
    // with no dates to show, the pages are numbers: the picture's, or the days of a month when there's one picture or none
    let turn = 0, day = 1;
    const d = deck(k, (i) => { if (counts && t) t.textContent = String(d.n > 1 ? i + 1 : day); });
    return steps(k, d.a, async () => {
      const i = d.next(), me = ++turn;
      day = (day % 31) + 1;
      const r = d.rows.length ? d.rows[i % d.rows.length] : [counts ? String(d.n > 1 ? i + 1 : day) : t?.textContent ?? "", ""];
      if (!k.lively() || !leaf || !under) return d.to(i, async () => {}, async () => {});
      const [b, s] = [under.querySelector("b"), under.querySelector("small")];
      if (b) { b.textContent = r[0]; if (t) b.style.font = getComputedStyle(t).font; }
      if (s) s.textContent = r[1];
      const torn = move(leaf, [{ transform: "none", opacity: 1 }, { transform: "rotate(-3deg) translateY(3px)", opacity: 1, offset: 0.22 }, { transform: "rotate(5deg) translateY(12px)", opacity: 1, offset: 0.42 }, { transform: "translate(26%, 150%) rotate(28deg)", opacity: 0 }], 640, { easing: "ease-in", stay: true });
      await Promise.all([torn.then(() => { if (me === turn) d.rows.length ? void move(leaf, [{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], 160) : void move(leaf, [{ opacity: 1 }, { opacity: 1 }], 1); }),
        d.to(i,
          () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(7%) rotate(2deg)", opacity: 0 }], 330, { delay: 160, easing: "ease-in", stay: true }),
          () => move(d.a.frame, [{ transform: "scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], 380), 330)]);
    });
  },

  /** the lever is pulled, the reel turns, and the next slide drops in with its note */
  slides(k) {
    const d = deck(k), mount = lf(k.el, "mount"), reel = lf(k.el, "reel"), lever = lf(k.el, "lever"), eyes = all(k.el, "eye");
    let turned = 0;
    const out = () => move(mount, [{ transform: "none", opacity: 1 }, { transform: "translateY(-16%) rotate(-3deg)", opacity: 0 }], 280, { delay: 120, easing: "ease-in", stay: true });
    const come = () => move(mount, [{ transform: "translateY(-20%) rotate(2deg)", opacity: 0 }, { transform: "translateY(1.5%)", opacity: 1, offset: 0.62 }, { transform: "translateY(-.6%)", offset: 0.8 }, { transform: "none", opacity: 1 }], 430);
    return steps(k, d.a, async () => {
      if (k.lively()) {
        void move(lever, [{ transform: "none" }, { transform: "rotate(38deg)", offset: 0.35 }, { transform: "none" }], 460, { easing: "ease-in-out" });
        eyes.forEach((e) => void move(e, [{ opacity: 1 }, { opacity: 0.35, offset: 0.4 }, { opacity: 1 }], 620));
      }
      if (reel) reel.style.transform = `rotate(${++turned * (360 / 7)}deg)`;
      if (d.a.n > 1 || !k.lively()) return d.to(d.next(), out, come);
      await out(); // one picture: the same slide, with its next note
      void d.to(d.next(), out, come, 0);
      await d.rest(20);
      await come();
    });
  },

  /** the lights go out, race around the gate and come back on with the next event */
  lights(k) {
    const st = k.el.querySelector(".evl"), sign = lf(k.el, "row");
    const d = deck(k);
    let turn = 0;
    return steps(k, d.a, async () => {
      const me = ++turn, live = k.lively();
      if (live) {
        st?.classList.remove("race"); st?.classList.add("out");
        void move(sign, [{ opacity: 1 }, { opacity: 0.1, offset: 0.12 }, { opacity: 0.1, offset: 0.5 }, { opacity: 0.8, offset: 0.55 }, { opacity: 0.25, offset: 0.62 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], 1500);
        void d.rest(380).then(() => { if (me === turn) { st?.classList.remove("out"); st?.classList.add("race"); } });
        void d.rest(1700).then(() => { if (me === turn) st?.classList.remove("race"); });
      }
      return d.to(d.next(),
        () => move(d.a.frame, [{ opacity: 1 }, { opacity: 0 }], 240, { stay: true }).then(() => d.rest(330)),
        () => move(d.a.frame, [{ opacity: 0 }, { opacity: 0.8, offset: 0.2 }, { opacity: 0.25, offset: 0.35 }, { opacity: 1, offset: 0.6 }, { opacity: 1 }], 520, { easing: "linear" }), 420);
    }, { off: () => st?.classList.remove("race", "out"), rest: () => { turn++; st?.classList.remove("race", "out"); } });
  },

  // ---- Me's (tplMe.tsx) ----

  /** the parrot dips to an envelope, pulls it out, and the slip in it is the next words */
  parrot(k) {
    const d = deck(k), bird = lf(k.el, "bird"), held = lf(k.el, "held"), slip = lf(k.el, "row"), envs = all(k.el, "env");
    let env = 0;
    return steps(k, d.a, async () => {
      const i = d.next();
      if (k.lively() && bird && envs.length) {
        env = (env + 3) % envs.length; // hops about, never the one beside the last
        const [x] = between(bird, envs[env]), reach = Math.min(34, Math.max(12, x * 0.16));
        void move(bird, [{ transform: "none" }, { transform: `translateX(${reach}px) rotate(24deg)`, offset: 0.3 }, { transform: `translateX(${reach}px) rotate(30deg)`, offset: 0.4 }, { transform: "translateX(2px) rotate(-7deg)", offset: 0.62 }, { transform: "none" }], 1250, { easing: "ease-in-out" });
        void move(envs[env], [{ transform: "none", opacity: 1 }, { transform: "none", opacity: 1, offset: 0.33 }, { transform: "translateY(-15px)", opacity: 1, offset: 0.44 }, { transform: "translateY(-20px)", opacity: 0, offset: 0.48 }, { transform: "translateY(12px)", opacity: 0, offset: 0.86 }, { transform: "none", opacity: 1 }], 1700, { easing: "linear" });
        void move(held, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1, offset: 0.46 }, { opacity: 1, offset: 0.76 }, { opacity: 0 }], 1250, { easing: "linear" });
        void move(slip, [{ transform: "none", opacity: 1 }, { transform: "translateY(4px) scale(.96)", opacity: 0, offset: 0.2 }, { transform: "scaleX(.2)", opacity: 0, offset: 0.62 }, { transform: "scaleX(1.04)", opacity: 1, offset: 0.84 }, { transform: "none", opacity: 1 }], 1400, { easing: "linear" });
        await d.rest(420);
      }
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(-6%) scale(.94)", opacity: 0 }], 220, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "translateY(34%) scaleY(.5)", opacity: 0 }, { transform: "translateY(-2%) scaleY(1.02)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 480), 210);
    });
  },

  /** the next slider drops to nothing, jumps, and settles at its level */
  mixer(k) {
    const slots = all(k.el, "slot"), vu = lf(k.el, "vu"), level = (el: HTMLElement | null, v: string | number) => el?.style.setProperty("--lv", String(v));
    const own = slots.map((s) => s.style.getPropertyValue("--lv").trim() || "50"); // an empty list keeps the levels it's drawn with
    const of = (i: number) => (d.rows.length ? d.rows[i % d.rows.length][2] ?? "50" : own[i % own.length]);
    let page = 0;
    const d: Deck = deck(k, (i) => {
      const now = d.rows.length ? Math.floor((i % d.rows.length) / SLIDERS) : 0;
      if (now !== page) { page = now; slots.forEach((s, j) => { const r = d.rows[page * SLIDERS + j]; if (r) level(s, r[2] ?? 50); }); }
      keys.mark(i);
      level(vu, of(i));
    }), keys = places(k, d, SLIDERS, (t, i) => t || String(i + 1));
    const go = async (i: number) => {
      const slot = slots[(d.rows.length ? i % d.rows.length : i) % slots.length], to = of(i);
      const done = d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "scaleY(.03)", opacity: 0.6 }], 210, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "scaleY(.03)", opacity: 0.6 }, { transform: "scaleY(1.02)", opacity: 1, offset: 0.75 }, { transform: "none", opacity: 1 }], 330), 200);
      if (k.lively()) { level(slot, 4); level(vu, 4); await d.rest(330); }
      level(slots[(d.rows.length ? i % d.rows.length : i) % slots.length] ?? slot, to); level(vu, to);
      await done;
    };
    keys.onPick((i) => void go(i));
    return steps(k, d.a, () => go(d.next()));
  },

  /** the hands go round to the next hour, always forwards, and the window shows whether it's day or night */
  clock(k) {
    const hh = lf(k.el, "hh"), hm = lf(k.el, "hm"), sky = lf(k.el, "sky"), dial = lf(k.el, "dial");
    let now = Number(dial?.dataset.at) || SHOP_TIME, h = now / 2, m = now * 6, moon = now >= 360 && now < 1080 ? 0 : 1, hands: Animation[] = [];
    const turn = (to: number) => {
      const on = (to - now + 1440) % 1440 || (d.n > 1 ? 0 : 60), round = on > 90 ? 720 : 360, ms = 1150 / paceOf(k.el);
      now = to;
      const [h0, m0] = [h, m], far = (((to * 6 - m) % 360) + 360) % 360;
      h += (((to / 2 - h) % 360) + 360) % 360;
      m += far + (on ? round : 0);
      if (hh) hh.style.transform = `rotate(${h}deg)`;
      if (hm) hm.style.transform = `rotate(${m}deg)`;
      hands.forEach((a) => a.cancel());
      hands = [];
      if (k.lively()) for (const [el, a, b] of [[hh, h0, h], [hm, m0, m]] as const) if (el) hands.push(el.animate([{ transform: `rotate(${a}deg)` }, { transform: `rotate(${b + 5}deg)`, offset: 0.86 }, { transform: `rotate(${b}deg)` }], { duration: ms, easing: "cubic-bezier(.45,0,.3,1)" }));
      const night = to >= 360 && to < 1080 ? 0 : 1;
      if (sky && night !== moon % 2) { moon++; sky.style.transform = `rotate(${moon * 180}deg)`; }
    };
    const d: Deck = deck(k);
    return steps(k, d.a, async () => {
      const i = d.next(), r = d.rows.length ? d.rows[i % d.rows.length][2] : "";
      turn(r ? Number(r) : (now + 60) % 1440); // nothing written, or no time in it: an hour goes by
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.95)", opacity: 0 }], 330, { delay: 90, easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "scale(1.05)", opacity: 0 }, { transform: "none", opacity: 1 }], 460), 420);
    }, { off: () => hands.forEach((a) => a.cancel()) });
  },

  /** the shirt spins round on its hanger, and comes back as the next player's */
  jersey(k) {
    const d = deck(k), shirt = lf(k.el, "shirt"), hang = lf(k.el, "hang"), back = lf(k.el, "back"), no = lf(k.el, "shirtno"), mark = lf(k.el, "mark");
    const wear = (i: number) => {
      if (!d.rows.length) return;
      const [t, , n = ""] = d.rows[i % d.rows.length];
      if (back) { const name = backOf(t); back.textContent = name; back.style.setProperty("--bn", String(Math.max(4, [...name].length))); }
      if (no) { no.textContent = n; no.classList.toggle("s", n.length > 2); }
      mark?.classList.toggle("off", !!n);
    };
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = d.next(), me = ++turn;
      if (!k.lively()) wear(i);
      else {
        void move(hang, [{ transform: "none" }, { transform: "rotate(-3deg)", offset: 0.2 }, { transform: "rotate(4deg)", offset: 0.5 }, { transform: "rotate(-2deg)", offset: 0.75 }, { transform: "none" }], 1300, { easing: "ease-in-out" });
        void move(shirt, [{ transform: "perspective(700px) rotateY(0deg)" }, { transform: "perspective(700px) rotateY(90deg)" }], 230, { easing: "ease-in", stay: true }).then(() => {
          if (me !== turn) return;
          wear(i); // edge-on, so nobody sees the change
          void move(shirt, [{ transform: "perspective(700px) rotateY(-90deg)" }, { transform: "perspective(700px) rotateY(16deg)", offset: 0.6 }, { transform: "perspective(700px) rotateY(-7deg)", offset: 0.8 }, { transform: "none" }], 760, { easing: "ease-out" });
        });
      }
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(18%)", opacity: 0 }], 250, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "translateX(-14%)", opacity: 0 }, { transform: "translateX(1.5%)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 430), 240);
    });
  },

  /** the button's favourite drops into the tray, and the next one comes down into the window */
  vending(k) {
    const code = lf(k.el, "code"), flap = lf(k.el, "flap"), tag = lf(k.el, "row"), packs = all(k.el, "pack");
    let page = 0;
    const d: Deck = deck(k, (i) => {
      const r = d.rows.length ? i % d.rows.length : i % KEYS, now = Math.floor(r / KEYS);
      if (code) code.textContent = codeOf(r);
      if (d.rows.length > KEYS && now !== page) { page = now; packs.forEach((el, j) => { const x = d.rows[page * KEYS + j], b = el.firstElementChild, c = el.nextElementSibling; el.parentElement?.classList.toggle("off", !x); if (x && b) b.textContent = initials(x[0]); if (c) c.textContent = codeOf(page * KEYS + j); }); }
      keys.mark(i);
    }), keys = places(k, d, KEYS, (_, i) => codeOf(i));
    const go = async (i: number) => {
      if (k.lively()) {
        const pack = packs[(d.rows.length ? i % d.rows.length : i) % KEYS];
        if (pack) void move(pack, [{ transform: "none", opacity: 1 }, { transform: "translateY(-4px) scale(1.12)", opacity: 1, offset: 0.18 }, { transform: "translateY(130px) rotate(38deg)", opacity: 1, offset: 0.46, easing: "ease-in" }, { transform: "translateY(130px)", opacity: 0, offset: 0.48 }, { transform: "scale(.4)", opacity: 0, offset: 0.7 }, { transform: "none", opacity: 1 }], 1500, { easing: "ease-in" });
        void move(flap, [{ transform: "none" }, { transform: "none", offset: 0.36 }, { transform: "rotateX(34deg)", offset: 0.48 }, { transform: "rotateX(-12deg)", offset: 0.64 }, { transform: "rotateX(6deg)", offset: 0.8 }, { transform: "none" }], 1250, { easing: "ease-out" });
        void move(tag, [{ transform: "none", opacity: 1 }, { transform: "none", opacity: 0, offset: 0.25 }, { transform: "translateY(-16px)", opacity: 0, offset: 0.48 }, { transform: "translateY(3px)", opacity: 1, offset: 0.68 }, { transform: "none", opacity: 1 }], 1250, { easing: "linear" });
      }
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none" }, { transform: "translateY(-3%) rotate(1deg)", offset: 0.3 }, { transform: "translateY(125%) rotate(9deg)" }], 460, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "translateY(-125%)" }, { transform: "none", offset: 0.55, easing: "ease-out" }, { transform: "translateY(-6%)", offset: 0.72, easing: "ease-in" }, { transform: "none" }], 620, { easing: "ease-in" }), 330);
    };
    keys.onPick((i) => void go(i));
    return steps(k, d.a, () => go(d.next()));
  },

  /** the number plates flip over one after the other */
  score(k) {
    const d = deck(k), plates = all(k.el, "plate"), plank = lf(k.el, "plank"), say = lf(k.el, "row");
    let count = 0, turn = 0;
    const write = (t: string) => {
      const on = platesOf(t);
      plates.forEach((el, j) => { const c = on?.[j]; el.textContent = c ?? ""; el.classList.toggle("off", c === undefined); el.classList.toggle("dot", !!c && /[.,]/.test(c)); });
      if (plank) { plank.textContent = on ? "" : t; plank.classList.toggle("off", !!on); }
    };
    return steps(k, d.a, async () => {
      const i = d.next(), me = ++turn, t = d.rows.length ? d.rows[i % d.rows.length][0] : String(++count).padStart(3, "0"); // nothing to count yet: it counts the presses
      if (!k.lively()) write(t);
      else {
        const wave = (from: number, to: number, ms: number, easing: string, stay: boolean) => [...plates, plank].filter((el): el is HTMLElement => !!el && !el.classList.contains("off")).map((el, j) => move(el, [{ transform: `rotateX(${from}deg)` }, { transform: `rotateX(${to}deg)` }], ms, { delay: j * 60, easing, stay }));
        const shut = Promise.all(wave(0, 90, 190, "ease-in", true));
        void move(say, [{ opacity: 1 }, { opacity: 0, offset: 0.25 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], 1050);
        void shut.then(() => {
          if (me !== turn) return;
          [...plates, plank].forEach((el) => void move(el, [{ transform: "none" }, { transform: "none" }], 1));
          write(t);
          wave(-90, 0, 330, "cubic-bezier(.2,1.5,.4,1)", false);
        });
      }
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "perspective(700px) rotateX(-80deg)", opacity: 0.4 }], 260, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "perspective(700px) rotateX(70deg)", opacity: 0.4 }, { transform: "perspective(700px) rotateX(-8deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 440), 300);
    });
  },

  // ---- Made's (tplMade.tsx) ----

  /** the pencil goes to the next number and rings it, and its picture is drawn: a line first, then the rest of it */
  blueprint(k) {
    const pen = lf(k.el, "pen"), pieces = all(k.el, "piece");
    const d: Deck = deck(k, (i) => { marks.mark(i); pieces.forEach((el, j) => el.classList.toggle("on", j === (d.rows.length ? i % d.rows.length : i) % Math.max(1, pieces.length))); });
    const marks = places(k, d, MARKS, (_, i) => String(i + 1)), onward = around(d);
    let going = 0;
    const go = async (i: number) => {
      const me = ++going;
      if (k.lively() && pen) {
        const to = marks.at(i) ?? d.a.frame, [x, y] = to ? between(pen, to) : [-60, 0], tip = y - pen.offsetHeight / 2; // it writes with its lower end
        const by = (a: number, b: number, lean: number) => `translate(${x + a}px, ${tip + b}px) rotate(${lean}deg)`;
        void move(pen, [{ transform: "none" }, { transform: by(13, -2, 13), offset: 0.3 }, { transform: by(0, 13, 17), offset: 0.41 }, { transform: by(-13, 0, 12), offset: 0.52 }, { transform: by(0, -13, 15), offset: 0.63 }, { transform: by(13, -2, 13), offset: 0.72 }, { transform: "none" }], 1450, { easing: "ease-in-out" });
        await d.rest(430);
        if (me !== going) return; // pressed again before anything was drawn: only the newer one draws
      }
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(5px)", opacity: 0 }], 210, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "scale(.02, .012)", opacity: 1 }, { transform: "scale(1, .012)", opacity: 1, offset: 0.42, easing: "cubic-bezier(.2,.8,.3,1)" }, { transform: "none", opacity: 1 }], 640, { easing: "ease-in-out" }), 130);
    };
    marks.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** the belt brings the next box under the press, which comes down and stamps it, while the next picture runs through the machine */
  belt(k) {
    const run = lf(k.el, "run"), head = lf(k.el, "head"), stamp = lf(k.el, "stamp"), boxes = all(k.el, "box"), wheels = all(k.el, "wheel"), gears = all(k.el, "gear");
    const d = deck(k), total = d.rows.length || d.a.n, SLIDE = "cubic-bezier(.45,0,.25,1)";
    let at = 0, turn = 0;
    const write = () => boxes.forEach((el, j) => { const b = el.firstElementChild; if (b) b.textContent = boxNo(at, j, total); });
    return steps(k, d.a, () => {
      const i = d.next(), me = ++turn;
      at = d.n > 1 ? i : at + 1; // one step or none: the boxes are counted
      if (!k.lively()) write();
      else {
        wheels.forEach((w) => void move(w, [{ transform: "rotate(0deg)" }, { transform: "rotate(-720deg)" }], 760, { easing: SLIDE }));
        gears.forEach((g, j) => void move(g, [{ transform: "rotate(0deg)" }, { transform: `rotate(${j ? -360 : 240}deg)` }], 1300, { easing: "cubic-bezier(.4,0,.3,1)" })); // 12 teeth turn 8, so two thirds as far; both end as they stood
        void move(run, [{ transform: "none" }, { transform: "translateX(-20%)" }], 760, { easing: SLIDE, stay: true }).then(() => {
          if (me !== turn) return;
          write(); // the same boxes, one place on: nobody sees the row start again
          void move(run, [{ transform: "none" }, { transform: "none" }], 1);
          void move(stamp, [{ opacity: 0, transform: "scale(1.7)" }, { opacity: 0, transform: "scale(1.7)", offset: 0.3 }, { opacity: 1, transform: "none", offset: 0.34 }, { opacity: 1, transform: "none" }], 560, { easing: "linear" });
          void move(head, [{ transform: "none" }, { transform: "translateY(-3px)", offset: 0.12, easing: "ease-in" }, { transform: "translateY(var(--drop))", offset: 0.32 }, { transform: "translateY(var(--drop))", offset: 0.44, easing: "ease-out" }, { transform: "none" }], 560, { easing: "ease-out" });
          void move(boxes[2] ?? null, [{ transform: "none" }, { transform: "none", offset: 0.3 }, { transform: "scale(1.05, .9)", offset: 0.38 }, { transform: "scale(.98, 1.03)", offset: 0.6 }, { transform: "none" }], 560);
        });
      }
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none" }, { transform: "translateX(-125%)" }], 420, { easing: "cubic-bezier(.5,0,.85,.5)", stay: true }),
        () => move(d.a.frame, [{ transform: "translateX(125%)" }, { transform: "none" }], 560, { easing: "cubic-bezier(.15,.7,.3,1)" }), 480);
    }, { rest: () => { turn++; write(); } });
  },

  /** the engine is revved: the needle jumps, drops, and settles on the next number */
  dials(k) {
    const dial = lf(k.el, "dial"), pod = lf(k.el, "pod"), reading = lf(k.el, "reading"), lamps = lf(k.el, "lamps"), level = (v: string | number) => dial?.style.setProperty("--lv", String(v));
    const idle = dial?.style.getPropertyValue("--lv").trim() || String(IDLE);
    const d = deck(k, (i) => { if (reading && d.rows.length) reading.textContent = readingOf(d.rows[i % d.rows.length][1]); });
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = d.next(), me = ++turn, to = d.rows.length ? d.rows[i % d.rows.length][2] ?? "50" : idle;
      const done = d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-1.5%)", opacity: 1, offset: 0.25 }, { transform: "translateX(1.5%)", opacity: 0.7, offset: 0.55 }, { transform: "scale(.95)", opacity: 0 }], 330, { easing: "linear", stay: true }),
        () => move(d.a.frame, [{ transform: "scale(1.06)", opacity: 0 }, { transform: "scale(.99)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], 420), 330);
      if (k.lively()) {
        void move(pod, [{ transform: "none" }, { transform: "translate(-1.2px, .8px)" }, { transform: "translate(1.2px, -.6px)" }, { transform: "none" }], 70, { times: 9 });
        void move(lamps, [{ opacity: 1 }, { opacity: 0.15, offset: 0.12 }, { opacity: 1, offset: 0.24 }, { opacity: 0.15, offset: 0.36 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], 900, { easing: "linear" });
        for (const [v, ms] of [[90, 260], [38, 210], [97, 300]] as const) { if (me === turn) level(v); await d.rest(ms); }
      }
      if (me === turn) level(to);
      await done;
    }, { off: () => { turn++; } });
  },

  /** the shutter comes down with a bang, and goes up again on the next picture */
  shutter(k) {
    const d = deck(k), roll = lf(k.el, "roll"), shop = lf(k.el, "shop"), bulb = lf(k.el, "bulb"), UP = "translateY(calc(-100% + 14px))";
    const out = () => {
      void move(shop, [{ transform: "none" }, { transform: "translateY(2px)" }, { transform: "translateY(-1px)" }, { transform: "none" }], 130, { delay: 235, times: 2 });
      return move(roll, [{ transform: UP, easing: "ease-in" }, { transform: "none", offset: 0.56, easing: "ease-out" }, { transform: "translateY(-6%)", offset: 0.74, easing: "ease-in" }, { transform: "none" }], 460, { easing: "linear", stay: true });
    };
    const come = () => {
      void move(bulb, [{ transform: "none" }, { transform: "rotate(9deg)", offset: 0.2 }, { transform: "rotate(-7deg)", offset: 0.45 }, { transform: "rotate(4deg)", offset: 0.7 }, { transform: "none" }], 1500, { easing: "ease-in-out" });
      return move(roll, [{ transform: "none" }, { transform: "translateY(-34%)", offset: 0.3 }, { transform: "translateY(-31%)", offset: 0.42 }, { transform: UP }], 760, { easing: "cubic-bezier(.4,0,.3,1)" });
    };
    return steps(k, d.a, async () => {
      if (d.a.n > 1 || !k.lively()) return d.to(d.next(), out, come);
      await out(); // one picture, or the words on the wall: they change behind the shutter
      void d.to(d.next(), out, come, 0);
      await d.rest(130);
      await come();
    });
  },

  /** the crane takes its picture up, brings the next one down, and the next floor drops into place */
  crane(k) {
    const d: Deck = deck(k, (i) => floors.mark(i)), floors = places(k, d, FLOORS, (t, i) => t || String(i + 1)), load = d.a.frame ?? lf(k.el, "crate"), onward = around(d);
    const out = () => move(load, [{ transform: "none" }, { transform: "translateY(5px)", offset: 0.18 }, { transform: "translateY(calc(-100% - 60px))" }], 430, { easing: "cubic-bezier(.5,0,.8,.5)", stay: true });
    const come = (i: number) => {
      void move(floors.at(i) ?? null, [{ transform: "translateY(-70px)", opacity: 0 }, { transform: "translateY(-55px)", opacity: 1, offset: 0.12 }, { transform: "none", opacity: 1, offset: 0.52, easing: "ease-out" }, { transform: "translateY(-7px)", opacity: 1, offset: 0.7, easing: "ease-in" }, { transform: "none", opacity: 1 }], 620, { easing: "ease-in" });
      return move(load, [{ transform: "translateY(calc(-100% - 60px))" }, { transform: "translateY(6px) rotate(1.4deg)", offset: 0.55 }, { transform: "translateY(-2px) rotate(-1deg)", offset: 0.75 }, { transform: "rotate(.5deg)", offset: 0.89 }, { transform: "none" }], 900, { easing: "cubic-bezier(.25,.6,.4,1)" });
    };
    const go = async (i: number) => {
      if (d.a.n > 1 || !k.lively()) return d.to(i, out, () => come(i));
      await out(); // one picture or a crate: it goes up for the next floor and comes back
      void d.to(i, out, () => come(i), 0);
      await d.rest(20);
      await come(i);
    };
    floors.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** a pulse runs along the copper to the next chip; its light comes on, and the screen shows its picture */
  circuit(k) {
    const d: Deck = deck(k, (i) => chips.mark(i)), chips = places(k, d, CHIPS, (t, i) => t || String(i + 1)), spark = lf(k.el, "spark"), onward = around(d);
    let was = 0, going = 0;
    const go = async (i: number) => {
      const from = chips.at(was), to = chips.at(i), me = ++going;
      if (k.lively() && spark && from && to) {
        const [a] = between(spark, from), [b] = between(spark, to);
        void move(spark, [{ transform: `translate(${a}px, 11px)`, opacity: 0 }, { transform: `translate(${a}px, 11px)`, opacity: 1, offset: 0.1 }, { transform: `translate(${a}px, 0)`, opacity: 1, offset: 0.24 }, { transform: `translate(${b}px, 0)`, opacity: 1, offset: 0.78 }, { transform: `translate(${b}px, 11px)`, opacity: 1, offset: 0.94 }, { transform: `translate(${b}px, 11px)`, opacity: 0 }], 620, { easing: "linear" });
        await d.rest(570);
        if (me !== going) return; // a newer pulse is on its way
        void move(to, [{ transform: "none" }, { transform: "scale(1.13)", offset: 0.35 }, { transform: "none" }], 340);
      }
      was = i;
      await d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "none", opacity: 0.35, offset: 0.4 }, { transform: "none", opacity: 0.8, offset: 0.6 }, { transform: "scaleY(.02)", opacity: 0.6 }], 200, { easing: "linear", stay: true }),
        () => move(d.a.frame, [{ transform: "scale(.6, .02)", opacity: 0.7 }, { transform: "scale(1, .02)", opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], 330), 20);
    };
    chips.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** the next book is pulled out of the row, and its picture comes along the shelf; without pictures a page of the open book turns */
  library(k) {
    const d: Deck = deck(k, (i) => spines.mark(i)), spines = places(k, d, SPINES, (t, i) => t || String(i + 1)), leaf = lf(k.el, "leaf"), said = [lf(k.el, "rt"), lf(k.el, "rs")], onward = around(d);
    const go = (i: number) => {
      const next = spines.at(i) ?? null, up = "translateY(-9px)";
      if (k.lively()) {
        void move(next, [{ transform: next?.classList.contains("on") ? up : "none" }, { transform: "translateY(-24px) rotate(-5deg) scale(1.08)", offset: 0.42 }, { transform: "translateY(-21px) rotate(2deg) scale(1.08)", offset: 0.62 }, { transform: up }], 640, { easing: "ease-in-out" });
        if (leaf) {
          void move(leaf, [{ transform: "perspective(700px) rotateY(0deg)", opacity: 1 }, { transform: "perspective(700px) rotateY(-178deg)", opacity: 1, offset: 0.9 }, { transform: "perspective(700px) rotateY(-180deg)", opacity: 0 }], 620, { easing: "cubic-bezier(.45,.05,.4,1)" });
          said.forEach((w) => void move(w, [{ opacity: 1 }, { opacity: 0, offset: 0.36 }, { opacity: 0, offset: 0.62 }, { opacity: 1 }], 600));
        }
      }
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none" }, { transform: "translateX(-5px) rotate(-1deg)", offset: 0.22 }, { transform: "translateX(150%) rotate(3deg)" }], 400, { delay: 90, easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "translateX(-150%) rotate(-3deg)" }, { transform: "translateX(6px) rotate(1deg)", offset: 0.72 }, { transform: "none" }], 560, { easing: "cubic-bezier(.2,.7,.3,1)" }), 300);
    };
    spines.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** the poster swings off one nail and falls; the next is slapped on the wall and nailed */
  wanted(k) {
    const d = deck(k), sheet = lf(k.el, "sheet"), nails = all(k.el, "nail");
    const out = () => {
      void move(nails[1] ?? null, [{ transform: "none", opacity: 1 }, { transform: "translate(9px, -7px)", opacity: 1, offset: 0.25 }, { transform: "translate(22px, 90px)", opacity: 0 }], 460, { easing: "ease-in", stay: true });
      return move(sheet, [{ transform: "none", opacity: 1 }, { transform: "rotate(11deg)", opacity: 1, offset: 0.36, easing: "ease-in-out" }, { transform: "rotate(7.5deg)", opacity: 1, offset: 0.54, easing: "ease-in" }, { transform: "translateY(112%) rotate(24deg)", opacity: 0 }], 660, { easing: "ease-in", stay: true });
    };
    const come = () => {
      nails.forEach((n, j) => void move(n, [{ transform: "translateY(-15px) scale(1.9)", opacity: 0 }, { transform: "translateY(-3px) scale(1.25)", opacity: 1, offset: 0.4 }, { transform: "translateY(-5px) scale(1.3)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], 260, { delay: 210 + j * 170, easing: "ease-in" }));
      return move(sheet, [{ transform: "scale(1.2) rotate(3.5deg)", opacity: 0 }, { transform: "scale(.985)", opacity: 1, offset: 0.55 }, { transform: "rotate(.5deg)", offset: 0.78 }, { transform: "none", opacity: 1 }], 420, { easing: "cubic-bezier(.4,0,.5,1)" });
    };
    return steps(k, d.a, async () => {
      if (d.a.n > 1 || !k.lively()) return d.to(d.next(), out, come);
      await out(); // one picture: the same face, wanted for something else
      void d.to(d.next(), out, come, 0);
      await d.rest(20);
      await come();
    });
  },

  /** the arm goes up and snaps shut: on the snap the scene changes */
  clapper(k) {
    const arm = lf(k.el, "arm"), slate = lf(k.el, "slate"), snap = lf(k.el, "snap"), scene = lf(k.el, "scene"), take = lf(k.el, "take"), SNAP = 420;
    let takes = 1;
    const d: Deck = deck(k, (i) => { if (scene) scene.textContent = String((d.rows.length ? i % d.rows.length : i) + 1); if (take) take.textContent = String(takes); });
    return steps(k, d.a, () => {
      const i = d.next();
      if (!i) takes = (takes % 99) + 1; // through all of them once: the next take
      if (k.lively()) {
        void move(arm, [{ transform: "rotate(-4.4deg)", easing: "ease-out" }, { transform: "rotate(-11deg)", offset: 0.4, easing: "cubic-bezier(.7,0,1,.7)" }, { transform: "rotate(0deg)", offset: 0.525, easing: "ease-out" }, { transform: "rotate(-1.7deg)", offset: 0.62, easing: "ease-in" }, { transform: "rotate(0deg)", offset: 0.7 }, { transform: "rotate(0deg)", offset: 0.78, easing: "ease-in-out" }, { transform: "rotate(-4.4deg)" }], 800);
        void move(slate, [{ transform: "none" }, { transform: "translateY(2.5px)", offset: 0.3 }, { transform: "none" }], 170, { delay: SNAP });
        void move(snap, [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.3 }, { transform: "scale(1.25)", opacity: 0 }], 300, { delay: SNAP - 10 });
      }
      return d.to(i,
        () => move(d.a.frame, [{ opacity: 1 }, { opacity: 1, offset: 0.97 }, { opacity: 0 }], SNAP, { easing: "linear", stay: true }),
        () => move(d.a.frame, [{ transform: "scale(1.06)", opacity: 0.2 }, { transform: "none", opacity: 1 }], 200), SNAP);
    });
  },

  /** the knob turns and the needle glides along the dial; between two stations the light flickers and the picture tears */
  tuner(k) {
    const d = deck(k), needle = lf(k.el, "needle"), knob = lf(k.el, "knob"), glow = lf(k.el, "glow"), cone = lf(k.el, "cone"), onward = around(d);
    const at = (i: number) => (d.rows.length ? stationAt(`${d.rows[i % d.rows.length][0]} ${d.rows[i % d.rows.length][1]}`, i % d.rows.length, d.rows.length) : d.a.n > 1 ? stationAt("", i, d.a.n) : [42, 71, 12, 88, 55][i % 5]);
    let was = at(0), turned = 0;
    return steps(k, d.a, () => {
      const i = onward(), to = at(i);
      turned += (to - was) * 3.4;
      was = to;
      needle?.style.setProperty("--at", String(to));
      if (knob) knob.style.transform = `rotate(${turned.toFixed(1)}deg)`;
      if (k.lively()) {
        void move(glow, [{ opacity: 1 }, { opacity: 0.55, offset: 0.2 }, { opacity: 0.9, offset: 0.32 }, { opacity: 0.6, offset: 0.55 }, { opacity: 1 }], 700, { easing: "linear" });
        void move(cone, [{ transform: "none" }, { transform: "scale(.985)" }, { transform: "scale(1.012)" }, { transform: "none" }], 130, { times: 3, delay: 560 });
      }
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-5px) skewX(5deg)", opacity: 0.7, offset: 0.3 }, { transform: "translateX(6px) skewX(-7deg)", opacity: 0.5, offset: 0.6 }, { transform: "skewX(9deg) scaleY(.96)", opacity: 0 }], 330, { delay: 60, easing: "linear", stay: true }),
        () => move(d.a.frame, [{ transform: "translateX(7px) skewX(-8deg)", opacity: 0 }, { transform: "translateX(-5px) skewX(5deg)", opacity: 0.6, offset: 0.3 }, { transform: "translateX(2px) skewX(-2deg)", opacity: 0.85, offset: 0.6 }, { transform: "none", opacity: 1 }], 380, { easing: "linear" }), 320);
    });
  },

  /** the glass glides along to the next clue and the string is plucked; the old photo swings off its pin, and the next is pinned up */
  clues(k) {
    const d: Deck = deck(k, (i) => notes.mark(i)), notes = places(k, d, CLUES, (_, i) => String(i + 1)), glass = lf(k.el, "glass"), string = lf(k.el, "string"), onward = around(d);
    const go = (i: number) => {
      glass?.style.setProperty("--at", String((d.rows.length ? i % d.rows.length : i % Math.max(1, notes.picks.length)) % CLUES));
      if (k.lively()) void move(string, [{ transform: "none" }, { transform: "translateY(3.5px)", offset: 0.14 }, { transform: "translateY(-3px)", offset: 0.3 }, { transform: "translateY(2px)", offset: 0.48 }, { transform: "translateY(-1px)", offset: 0.68 }, { transform: "none" }], 520, { delay: 60 });
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "rotate(-13deg)", opacity: 1, offset: 0.34, easing: "ease-in" }, { transform: "translateY(95%) rotate(-31deg)", opacity: 0 }], 500, { stay: true }),
        () => move(d.a.frame, [{ transform: "translateY(-10px) scale(1.16) rotate(6deg)", opacity: 0 }, { transform: "rotate(7deg)", opacity: 1, offset: 0.24, easing: "ease-in-out" }, { transform: "rotate(-4.5deg)", offset: 0.5, easing: "ease-in-out" }, { transform: "rotate(2.4deg)", offset: 0.75, easing: "ease-in-out" }, { transform: "none", opacity: 1 }], 900), 300);
    };
    notes.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** the leaning domino pushes the next, and the picture is knocked flat; the next one stands up. After the last, they all stand up again, from the far end back */
  domino(k) {
    const d: Deck = deck(k), line = places(k, d, TILES, (_, i) => String(i + 1)), onward = around(d), pace = paceOf(k.el);
    let was = 0;
    const tip = (i: number) => {
      line.mark(i);
      const size = line.picks.filter((el) => !el.classList.contains("off")).length, to = (d.rows.length ? i % d.rows.length : i % Math.max(1, line.picks.length)) % TILES, up = to <= was, live = k.lively();
      line.picks.forEach((el, j) => {
        el.style.transitionDelay = live ? `${((up ? Math.max(0, was - j) * 65 : Math.max(0, j - was - 1) * 130) / pace).toFixed(0)}ms` : "0ms";
        el.style.setProperty("--a", `${leanOf(j, to, size)}deg`);
      });
      const falls = up ? was * 65 : Math.max(0, to - was - 1) * 130;
      was = to;
      return falls;
    };
    const go = (i: number) => {
      const wait_ = tip(i) + 190;
      return d.to(i,
        () => move(d.a.frame, [{ transform: "perspective(620px) rotateX(0deg)", opacity: 1 }, { transform: "perspective(620px) rotateX(-4deg)", opacity: 1, offset: 0.2 }, { transform: "perspective(620px) rotateX(82deg)", opacity: 1, offset: 0.92 }, { transform: "perspective(620px) rotateX(88deg)", opacity: 0 }], 330, { delay: wait_, easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "perspective(620px) rotateX(86deg)", opacity: 0 }, { transform: "perspective(620px) rotateX(70deg)", opacity: 1, offset: 0.12 }, { transform: "perspective(620px) rotateX(-9deg)", offset: 0.62 }, { transform: "perspective(620px) rotateX(3deg)", offset: 0.82 }, { transform: "perspective(620px) rotateX(0deg)", opacity: 1 }], 520), wait_ + 60);
    };
    line.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** the page turns and the next panels are inked in, a bubble at a time, whoever talks bobbing as they do; a strip of one page is told again */
  panels(k) {
    const a = album(k), page = lf(k.el, "page"), list = all(k.el, "panel"), size = Number(page?.dataset.size) || LINES, pages = Math.max(1, Math.ceil(list.length / size)), pace = paceOf(k.el);
    let at = 0, turn = 0, told = false;
    const seen = () => list.slice(at * size, (at + 1) * size), clear = () => list.forEach((el) => { el.style.opacity = ""; const s = lf(el, "say"); if (s) s.style.opacity = ""; });
    const put = (i: number) => { at = i; list.forEach((el, j) => { el.hidden = Math.floor(j / size) !== at; }); for (let n = 1; n <= LINES; n++) page?.classList.toggle(`n${n}`, seen().length === n); };
    return steps(k, a, async (own) => {
      const me = ++turn, next = pages > 1 && (own || told) ? (at + 1) % pages : at, turns = next !== at, live = k.lively();
      told = true;
      if (a.n > 1) void a.to(a.next(), () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.7) rotate(-6deg)", opacity: 0 }], 260, { easing: "ease-in", stay: true }), () => move(a.frame, [{ transform: "scale(.6) rotate(7deg)", opacity: 0 }, { transform: "scale(1.04) rotate(-1deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420, { delay: turns ? 260 : 0 }));
      if (!live) { put(next); return; }
      clear();
      if (turns) {
        await move(page, [{ transform: "perspective(900px) rotateY(0deg)" }, { transform: "perspective(900px) rotateY(-14deg)", offset: 0.25 }, { transform: "perspective(900px) rotateY(-91deg)" }], 420, { easing: "cubic-bezier(.5,0,.8,.6)", stay: true });
        if (me !== turn) return;
        put(next);
      }
      for (const el of seen()) { const s = lf(el, "say"); if (turns) el.style.opacity = "0"; if (s) s.style.opacity = "0"; }
      if (turns) void move(page, [{ transform: "none" }, { transform: "none" }], 10); // the next page was lying under it
      for (const el of seen()) {
        const s = lf(el, "say"), w = lf(el, "who");
        if (turns) { el.style.opacity = ""; void move(el, [{ transform: "scale(.9)", opacity: 0 }, { transform: "scale(1.03)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 220); await wait(150 / pace); if (me !== turn) return; }
        if (s) { s.style.opacity = ""; void move(s, [{ transform: "scale(.2) rotate(-7deg)", opacity: 0 }, { transform: "scale(1.08) rotate(2deg)", opacity: 1, offset: 0.62 }, { transform: "none", opacity: 1 }], 300); }
        void move(w, [{ transform: "none" }, { transform: "translateY(-5px)", offset: 0.4, easing: "ease-in" }, { transform: "none" }], 230, { times: 2 });
        await wait((420 + Math.min(1000, (s?.textContent?.length ?? 0) * 32)) / pace);
        if (me !== turn) return;
      }
    }, { rest() { turn++; clear(); } });
  },

  /** the box is given a shake and its slips jump; the votes themselves are BallotPoll.tsx's */
  ballot(k) {
    const a = album(k), box = lf(k.el, "box"), votes = k.el.querySelector(".bal-list");
    if (votes) k.on(votes, "click", () => k.used(8000)); // someone's voting: their slip has the box to itself
    return steps(k, a, () => {
      if (k.lively()) {
        void move(box, [{ transform: "none" }, { transform: "translateY(-7px) rotate(-3.5deg)", offset: 0.16 }, { transform: "translateY(-5px) rotate(3.5deg)", offset: 0.34 }, { transform: "translateY(-7px) rotate(-3deg)", offset: 0.52 }, { transform: "translateY(-4px) rotate(2.4deg)", offset: 0.7, easing: "ease-in" }, { transform: "translateY(1.5px)", offset: 0.88 }, { transform: "none" }], 720);
        all(k.el, "slip").forEach((el, i) => { if (el.classList.contains("mine") && el.getAnimations().length) return; const up = 9 + ((i * 37) % 23), x = ((i * 53) % 13) - 6; void move(el, [{ transform: "none" }, { transform: `translate(${x}px, ${-up}px) rotate(${x * 5}deg)`, offset: 0.3 }, { transform: `translate(${-x * 0.6}px, ${-up * 0.35}px) rotate(${-x * 3}deg)`, offset: 0.62, easing: "ease-in" }, { transform: "none" }], 640, { delay: 60 + ((i * 29) % 90) }); });
      }
      return a.n > 1 ? a.to(a.next(), () => move(a.frame, [{ opacity: 1 }, { transform: "scale(.94)", opacity: 0 }], 260, { stay: true }), () => move(a.frame, [{ transform: "scale(.9) rotate(-3deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 340, { easing: "cubic-bezier(.3,1.4,.5,1)" })) : Promise.resolve();
    });
  },

  /** two choices on a card: a side is tapped, or the card swiped there; his own answer shows, the card flies off that way, and at the end it says how alike they are. Nothing is kept or sent */
  either(k) {
    const a = album(k), game = lf(k.el, "game"), card = lf(k.el, "card"), end = lf(k.el, "end"), sides = all(k.el, "side"), ask = lf(k.el, "ask"), said = lf(k.el, "said"), tally = lf(k.el, "tally"), coin = lf(k.el, "coin"), go = lf(k.el, "go"), pace = paceOf(k.el);
    const list = read<[string, string, string, number, string][]>(game?.dataset.list, []), says = (game?.dataset.says ?? "").split("\n").map((x) => x.trim()).filter(Boolean), hint = said?.innerHTML ?? "", word = go?.textContent ?? "", line = said?.querySelector("span");
    let at = 0, same = 0, of = 0, busy = false, done = false, dragged = false, armed = 0;
    if (line && matchMedia("(pointer: coarse)").matches) line.textContent = "Tap the one you'd choose";
    const first = said?.innerHTML ?? hint;
    const deal = (i: number) => {
      at = i;
      const [q, l, r] = list[at];
      if (ask) { ask.textContent = q; ask.hidden = !q; }
      [l, r].forEach((t, j) => { const el = sides[j], s = el?.firstElementChild as HTMLElement | null; el?.classList.remove("on", "hush"); if (s) { s.textContent = t; s.style.setProperty("--ow", String(Math.max(3, ...t.split(/\s+/).map((w) => [...w].length)))); s.style.setProperty("--on", String([...t].length)); } });
      if (tally) tally.textContent = `${at + 1}/${list.length}`;
      if (said) { said.className = "tot-said"; said.innerHTML = first; }
    };
    const rise = () => move(card, [{ transform: "translateY(5px) scale(.955)", opacity: 0.4 }, { transform: "translateY(-3px) scale(1.012)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 300);
    const choose = async (side: number, from = 0) => {
      if (busy || done || !list.length) return;
      busy = true;
      k.used(9000);
      const [, , , his, note] = list[at], pick = sides[side], live = k.lively();
      pick?.classList.add("on");
      sides[1 - side]?.classList.add("hush");
      if (his >= 0) { of++; if (his === side) same++; }
      const mine = list[at][his === 1 ? 2 : 1], plain = !note || note.toLowerCase() === mine.toLowerCase();
      if (said) {
        said.className = `tot-said told${his < 0 ? "" : his === side ? " hit" : " miss"}`;
        said.textContent = his < 0 ? note || "Noted." : his === side ? (plain ? "Same here!" : `Same! ${note}`) : plain ? `I'd say ${mine}` : `Me? ${note}`;
        if (live) void move(said, [{ transform: "scaleY(.5)" }, { transform: "scaleY(1.1)", offset: 0.6 }, { transform: "none" }], 240);
      }
      if (from && live) await move(card, [{ transform: `translateX(${from}px) rotate(${from / 18}deg)` }, { transform: "none" }], 180);
      await wait((1050 + Math.min(1100, (said?.textContent?.length ?? 0) * 22)) / pace);
      const off = side ? 1 : -1, last = at + 1 >= list.length;
      if (live) await move(card, [{ transform: "none", opacity: 1 }, { transform: `translateX(${off * 125}%) translateY(14%) rotate(${off * 17}deg)`, opacity: 1, offset: 0.92 }, { transform: `translateX(${off * 128}%) translateY(14%) rotate(${off * 17}deg)`, opacity: 0 }], 380, { easing: "cubic-bezier(.5,0,.9,.6)", stay: true });
      if (last) finish(); else { deal(at + 1); if (a.n > 1) void a.to(at % a.n, () => Promise.resolve(), () => Promise.resolve()); }
      if (live && !last) await rise();
      busy = false;
    };
    const finish = () => {
      done = true;
      const share = of ? same / of : 1, line_ = says[share >= 0.85 ? 0 : share >= 0.6 ? 1 : share >= 0.35 ? 2 : 3] ?? says[says.length - 1] ?? "", show = (key: string, t: string) => { const el = lf(k.el, key); if (el) el.textContent = t; };
      show("score", of ? `${same}/${of}` : `${list.length}`);
      show("of", of ? "the same as me" : "choices made");
      show("verdict", line_);
      if (card) card.hidden = true;
      if (end) end.hidden = false;
      if (tally) tally.hidden = true;
      if (go) go.textContent = "Play again";
      if (k.lively()) { void move(end, [{ transform: "scale(.8)", opacity: 0 }, { transform: "scale(1.03)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], 360); void move(lf(k.el, "score"), [{ transform: "scale(2.2) rotate(-9deg)", opacity: 0 }, { transform: "scale(.94) rotate(2deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420, { delay: 220 }); }
    };
    const again = () => {
      done = false; same = of = 0;
      if (end) end.hidden = true;
      if (card) card.hidden = false;
      if (tally) tally.hidden = false;
      if (go) go.textContent = word;
      deal(0);
      if (a.n > 1) void a.to(0, () => Promise.resolve(), () => Promise.resolve());
      if (k.lively()) void rise(); else if (card) card.style.transform = "";
    };
    const toss = async () => {
      if (busy || !list.length) return;
      const side = Math.random() < 0.5 ? 0 : 1, x = side ? 86 : -86;
      if (k.lively()) {
        busy = true;
        await move(coin, [{ transform: "translateY(60px) rotateX(0deg) scale(.5)", opacity: 0 }, { transform: "translateY(20px) rotateX(200deg) scale(.8)", opacity: 1, offset: 0.12, easing: "cubic-bezier(.2,.7,.4,1)" }, { transform: `translate(${x * 0.45}px, -58px) rotateX(1000deg) scale(1.15)`, offset: 0.48, easing: "cubic-bezier(.6,0,.9,.5)" }, { transform: `translate(${x}px, 8px) rotateX(1800deg) scale(1)`, offset: 0.8, easing: "ease-out" }, { transform: `translate(${x}px, -5px) rotateX(1800deg)`, offset: 0.88, easing: "ease-in" }, { transform: `translate(${x}px, 0px) rotateX(1800deg)`, opacity: 1 }], 1150);
        busy = false;
      }
      void choose(side);
    };
    sides.forEach((el, i) => k.on(el, "click", () => {
      if (dragged) { dragged = false; return; }
      if (card && matchMedia("(pointer: coarse)").matches) { card.classList.add("pj-armed"); clearTimeout(armed); armed = window.setTimeout(() => card.classList.remove("pj-armed"), 12000); } // after a tap a finger can swipe the card instead of the row
      void choose(i);
    }));
    if (go) k.on(go, "click", () => { k.used(9000); if (done) again(); else void toss(); });
    if (card) {
      let id = -1, x0 = 0, y0 = 0, dx = 0;
      const drop = () => { if (id < 0) return; id = -1; const far = Math.abs(dx) > Math.min(90, card.offsetWidth * 0.24), to = dx; dx = 0; card.style.transform = ""; if (!dragged) return; if (far) void choose(to > 0 ? 1 : 0, to); else void move(card, [{ transform: `translateX(${to}px) rotate(${to / 18}deg)` }, { transform: `translateX(${-to * 0.12}px)`, offset: 0.6 }, { transform: "none" }], 320); setTimeout(() => { dragged = false; }, 60); };
      k.on(card, "pointerdown", (e: PointerEvent) => { dragged = false; if (busy || done || e.button || (e.pointerType !== "mouse" && !card.classList.contains("pj-armed"))) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; });
      k.on(card, "pointermove", (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        const z = card.getBoundingClientRect().width / card.offsetWidth || 1, x = (e.clientX - x0) / z;
        if (!dragged) { if (Math.abs(x) < 6 || Math.abs(x) < Math.abs(e.clientY - y0)) return; dragged = true; k.used(9000); try { card.setPointerCapture(id); } catch { /* the finger is already gone */ } }
        dx = x;
        card.style.transform = `translateX(${x.toFixed(1)}px) rotate(${(x / 18).toFixed(2)}deg)`;
        sides.forEach((el, i) => { el.classList.toggle("on", Math.abs(x) > 24 && (x > 0) === (i === 1)); });
      }, { passive: true });
      k.on(card, "pointerup", drop); k.on(card, "pointercancel", drop); k.on(card, "lostpointercapture", drop);
    }
    if (list.length) deal(0);
    return {
      play: (on) => { if (on) a.ahead(); }, off: () => clearTimeout(armed),
      async show(ok) {
        await wait(500);
        if (!ok() || busy || done || a.turned()) return;
        await move(card, [{ transform: "none" }, { transform: "translateX(-16px) rotate(-3.4deg)", offset: 0.22 }, { transform: "translateX(-16px) rotate(-3.4deg)", offset: 0.36 }, { transform: "translateX(16px) rotate(3.4deg)", offset: 0.6 }, { transform: "translateX(16px) rotate(3.4deg)", offset: 0.74 }, { transform: "none" }], 1700, { easing: "ease-in-out" });
      },
    };
  },

  /** the weight rattles, steam puffs out, and the next line blows out of the cooker while the last one thins away */
  cooker(k) {
    const d = deck(k), weight = lf(k.el, "weight"), pot = lf(k.el, "pot"), cloud = lf(k.el, "cloud"), dial = lf(k.el, "dial"), puffs = all(k.el, "puff"), onward = around(d);
    return steps(k, d.a, () => {
      const i = onward(), of = d.rows.length || (d.a.n > 1 ? d.a.n : 5);
      dial?.style.setProperty("--at", String(((i % of) + 1) / of));
      if (k.lively()) {
        void move(weight, [{ transform: "rotate(0deg)" }, { transform: "translateY(-2px) rotate(-15deg)" }, { transform: "rotate(0deg)" }, { transform: "translateY(-2px) rotate(15deg)" }, { transform: "rotate(0deg)" }], 190, { times: 6, easing: "linear" });
        void move(pot, [{ transform: "none" }, { transform: "translate(-1.4px, -1px) rotate(-.7deg)" }, { transform: "translate(1.2px, 0) rotate(.6deg)" }, { transform: "none" }], 150, { times: 7, easing: "linear" });
        puffs.forEach((el, j) => void move(el, [{ transform: "translateY(4px) scale(.25)", opacity: 0 }, { transform: `translate(${(j - 1) * 9}px, -16px) scale(.8)`, opacity: 1, offset: 0.25 }, { transform: `translate(${(j - 1) * 24}px, -58px) scale(1.7)`, opacity: 0 }], 720, { delay: j * 150 }));
        void move(cloud, [{ transform: "none", opacity: 1 }, { transform: "translateY(-9px) scale(1.05)", opacity: 0, offset: 0.24 }, { transform: "scale(.16)", opacity: 0, offset: 0.36 }, { transform: "scale(.5)", opacity: 1, offset: 0.5 }, { transform: "scale(1.07)", opacity: 1, offset: 0.78 }, { transform: "scale(.985)", offset: 0.9 }, { transform: "none", opacity: 1 }], 1150, { easing: "linear" });
      }
      return d.to(i, () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.9) rotate(-3deg)", opacity: 0 }], 320, { easing: "ease-in", stay: true }), () => move(d.a.frame, [{ transform: "scale(.82) rotate(4deg)", opacity: 0 }, { transform: "scale(1.03) rotate(-1deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420), 350);
    });
  },

  /** the van drives off, and comes back round the corner with the next announcement and the next picture on its side */
  mike(k) {
    const d = deck(k), van = lf(k.el, "van"), shout = lf(k.el, "shout"), far = lf(k.el, "far"), horns = lf(k.el, "horns"), wheels = all(k.el, "wheel"), waves = all(k.el, "wave"), onward = around(d);
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = onward(), me = ++turn;
      if (!k.lively()) return d.to(i, () => Promise.resolve(), () => Promise.resolve(), 0);
      const out = async () => {
        void move(shout, [{ transform: "none", opacity: 1 }, { transform: "scale(1.04)", opacity: 1, offset: 0.3 }, { transform: "scale(.2) translateY(40px)", opacity: 0 }], 330, { easing: "ease-in", stay: true });
        wheels.forEach((el) => void move(el, [{ transform: "rotate(0deg)" }, { transform: "rotate(-25deg)", offset: 0.16 }, { transform: "rotate(620deg)" }], 760, { easing: "cubic-bezier(.5,0,.9,.6)" }));
        await move(van, [{ transform: "none" }, { transform: "translateX(-7px) rotate(-.8deg)", offset: 0.18, easing: "cubic-bezier(.55,0,.9,.55)" }, { transform: "translateX(116%) rotate(.4deg)" }], 760, { stay: true });
      };
      const come = async () => {
        if (me !== turn) return;
        void move(far, [{ transform: "translateX(-50%)" }, { transform: "none" }], 900, { easing: "cubic-bezier(.1,.6,.3,1)" });
        wheels.forEach((el) => void move(el, [{ transform: "rotate(-700deg)" }, { transform: "rotate(0deg)" }], 900, { easing: "cubic-bezier(.1,.6,.3,1)" }));
        await move(van, [{ transform: "translateX(-116%)", easing: "cubic-bezier(.12,.62,.35,1)" }, { transform: "translateX(5px) rotate(1deg)", offset: 0.82, easing: "ease-in-out" }, { transform: "none" }], 960);
        if (me !== turn) return;
        void move(shout, [{ transform: "scale(.25) translateY(36px)", opacity: 0 }, { transform: "scale(1.08) rotate(-1.4deg)", opacity: 1, offset: 0.55 }, { transform: "scale(.98) rotate(.6deg)", offset: 0.78 }, { transform: "none", opacity: 1 }], 380);
        void move(horns, [{ transform: "none" }, { transform: "translateY(-3px) scale(1.05)" }, { transform: "none" }], 170, { times: 3 });
        waves.forEach((el) => void move(el, [{ transform: "translateX(-9px) scale(.5)", opacity: 0 }, { transform: "none", opacity: 1, offset: 0.4 }, { transform: "translateX(9px) scale(1.4)", opacity: 0 }], 420, { times: 2 }));
        await d.rest(420);
      };
      if (d.a.n > 1) return d.to(i, out, come);
      await out(); // one picture: the same banner, shouting something else
      if (me !== turn) return;
      await d.to(i, () => Promise.resolve(), () => Promise.resolve(), 0);
      await come();
    });
  },

  /** a train goes through, the flaps turn over and every plan moves up a line; the clock is Dhaka's */
  station(k) {
    const a = album(k), board = lf(k.el, "board"), rows = all(k.el, "train"), clock = lf(k.el, "clock"), loco = lf<SVGSVGElement>(k.el, "loco"), list = read<[string, string, string, string][]>(board?.dataset.trains, []);
    let at = 0, tick = 0;
    const time = () => { if (clock) clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(new Date()); };
    const write = (el: HTMLElement, j: number) => { const x = list[(at + j) % list.length]; if (!x) return; el.className = `stn-row ${x[3] || "none"}`; [x[0], x[1], x[2]].forEach((t, n) => { const c = el.children[n]; if (c) c.textContent = t; }); };
    time();
    return steps(k, a, async () => {
      at = list.length ? (at + 1) % list.length : 0;
      const live = k.lively(), track = loco?.parentElement, z = track ? track.getBoundingClientRect().width / track.offsetWidth || 1 : 1;
      if (a.n > 1) void a.to(a.next(), () => move(a.frame, [{ opacity: 1 }, { transform: "translateY(8%)", opacity: 0 }], 300, { easing: "ease-in", stay: true }), () => move(a.frame, [{ transform: "translateY(-10%) rotate(-3deg)", opacity: 0 }, { transform: "rotate(1.5deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420));
      if (!live) { rows.forEach(write); return; }
      if (loco && track) void move(loco, [{ transform: "none" }, { transform: `translateX(${(track.offsetWidth + loco.getBoundingClientRect().width / z + 12).toFixed(0)}px)` }], 1900, { easing: "cubic-bezier(.3,.1,.6,.9)" });
      await Promise.all(rows.map(async (el, j) => {
        await move(el, [{ transform: "perspective(420px) rotateX(0deg)" }, { transform: "perspective(420px) rotateX(-90deg)" }], 130, { delay: 260 + j * 110, easing: "ease-in", stay: true });
        write(el, j);
        await move(el, [{ transform: "perspective(420px) rotateX(90deg)" }, { transform: "perspective(420px) rotateX(-14deg)", offset: 0.6 }, { transform: "perspective(420px) rotateX(0deg)" }], 240);
      }));
    }, { play: (on) => { clearInterval(tick); if (on) { a.ahead(); time(); tick = window.setInterval(time, 15000); } }, off: () => clearInterval(tick) });
  },

  /** the next medal swings forward on its hook and spins on its ribbon; the others knock against it */
  medalrack(k) {
    const d = deck(k), hooks = all(k.el, "pick"), onward = around(d);
    const hang = (i: number) => {
      const r = i % (d.rows.length || hooks.length), page = Math.floor(r / MEDALS);
      hooks.forEach((el, j) => {
        const x = d.rows.length ? d.rows[page * MEDALS + j] : (["", ""] as [string, string]), face = el.querySelector("b");
        el.hidden = !x;
        if (!x) return;
        const [kind, text] = medalOf(x[1]);
        el.className = `mdr-m pj-hot k${kind}${j === r % MEDALS ? " on" : ""}`;
        el.setAttribute("aria-label", x[0] || "Medal");
        if (face) face.textContent = text;
      });
      return hooks[r % MEDALS];
    };
    const go = (i: number) => {
      const m = hang(i);
      if (k.lively()) {
        void move(m, [{ transform: "rotate(-19deg) scale(.62)" }, { transform: "rotate(13deg) scale(1.05)", offset: 0.34 }, { transform: "rotate(-7deg) scale(1)", offset: 0.58 }, { transform: "rotate(3deg)", offset: 0.8 }, { transform: "none" }], 1250, { easing: "ease-in-out" });
        void move(lf(m, "disc"), [{ transform: "perspective(360px) rotateY(0deg)" }, { transform: "perspective(360px) rotateY(720deg)" }], 1150, { easing: "cubic-bezier(.12,.6,.3,1)" });
        hooks.forEach((el, j) => { if (el !== m) void move(el, [{ transform: "none" }, { transform: `rotate(${j % 2 ? 7 : -7}deg)` }, { transform: `rotate(${j % 2 ? -4 : 4}deg)` }, { transform: "rotate(1deg)" }, { transform: "none" }], 900, { delay: 90 + j * 40, easing: "ease-in-out" }); });
      }
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-14%) rotate(-4deg)", opacity: 0 }], 260, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "translateY(-16%) rotate(5deg)", opacity: 0 }, { transform: "rotate(-2deg)", opacity: 1, offset: 0.6 }, { transform: "rotate(1deg)", offset: 0.82 }, { transform: "none", opacity: 1 }], 520));
    };
    hooks.forEach((el, j) => k.on(el, "click", () => { k.used(); void go(d.rows.length ? Math.floor((d.at() % d.rows.length) / MEDALS) * MEDALS + j : j); }));
    return steps(k, d.a, () => go(onward()));
  },

  /** the puck drops, the hammer comes down, and it flies as high as the next number; the biggest rings the bell */
  striker(k) {
    const num = lf(k.el, "num"), d = deck(k, (i) => { if (num && d.rows.length) num.textContent = d.rows[i % d.rows.length][2] ?? ""; }), game = lf(k.el, "game"), puck = lf(k.el, "puck"), bell = lf(k.el, "bell"), hammer = lf(k.el, "hammer"), pad = lf(k.el, "pad"), onward = around(d), hits = hitsOf(d.rows.map((r) => r[2] ?? ""));
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = onward(), me = ++turn, at = hits.length ? hits[i % hits.length] : [0.62, 1, 0.34][i % 3], bulbs = all(k.el, "bulb"), up = () => { game?.style.setProperty("--at", String(at)); game?.classList.toggle("top", at === 1); bulbs.forEach((b, j) => b.classList.toggle("lit", (j + 0.5) / 9 <= at)); };
      const out = () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(7%) scale(.94)", opacity: 0 }], 220, { easing: "ease-in", stay: true });
      const come = () => move(d.a.frame, [{ transform: "translateY(18%) scale(.9)", opacity: 0 }, { transform: "translateY(-3%)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], 420);
      if (!k.lively() || !puck || !game) { up(); return d.to(i, out, come); }
      const H = puck.parentElement?.offsetHeight ?? 0, was = Number(game.style.getPropertyValue("--at")) || 0;
      game.classList.add("off");
      void move(puck, [{ transform: "none" }, { transform: `translateY(${was * H}px)` }], 160 + was * 220, { easing: "cubic-bezier(.5,0,.9,.6)", stay: true });
      await move(hammer, [{ transform: "none" }, { transform: "rotate(-76deg)", offset: 0.55, easing: "ease-in-out" }, { transform: "rotate(-80deg)", offset: 0.7, easing: "cubic-bezier(.6,0,1,.7)" }, { transform: "rotate(2deg)" }], 640, { easing: "cubic-bezier(.3,.6,.4,1)" });
      if (me !== turn) return;
      void move(pad, [{ transform: "none" }, { transform: "scaleY(.45)", offset: 0.2 }, { transform: "scaleY(1.15)", offset: 0.6 }, { transform: "none" }], 260);
      game.classList.remove("off");
      up();
      void d.to(i, out, come);
      await move(puck, [{ transform: `translateY(${at * H}px)` }, { transform: "translateY(-2px)", offset: 0.82 }, { transform: "none" }], 260 + at * 480, { easing: "cubic-bezier(.12,.66,.3,1)" });
      if (me !== turn) return;
      if (at === 1) void move(bell, [{ transform: "none" }, { transform: "rotate(9deg)" }, { transform: "rotate(-8deg)" }, { transform: "none" }], 130, { times: 5, easing: "linear" });
      void move(num, [{ transform: "none" }, { transform: `scale(${at === 1 ? 1.22 : 1.1})` }, { transform: "none" }], 300);
      await d.rest(300);
    });
  },

  /** the next patch comes down on the jacket and the needle goes round it, a side at a time */
  jacket(k) {
    const d = deck(k, (i) => dress(i)), row = places(k, d, PATCHES, initials), big = lf(k.el, "big"), needle = lf(k.el, "needle"), sides = all(k.el, "st"), onward = around(d);
    const dress = (i: number) => { row.mark(i); if (big) big.className = `jkt-big c${d.rows.length ? (i % d.rows.length) % PATCHES : i % PATCHES}`; };
    let turn = 0;
    const sew = async (i: number) => {
      const me = ++turn;
      const out = () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.9) rotate(3deg)", opacity: 0 }], 220, { easing: "ease-in", stay: true }), come = () => move(d.a.frame, [{ transform: "scale(1.12) rotate(-2deg)", opacity: 0 }, { transform: "scale(.985)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 400);
      if (!k.lively() || !big) return d.to(i, out, come);
      sides.forEach((el) => void move(el, [{ opacity: 1 }, { opacity: 0 }], 90, { stay: true }));
      await move(big, [{ transform: "none", opacity: 1 }, { transform: "translateY(-10px) rotate(-4deg)", opacity: 1, offset: 0.35 }, { transform: "translateY(26px) rotate(10deg)", opacity: 0 }], 330, { easing: "ease-in", stay: true });
      if (me !== turn) return;
      void d.to(i, out, come, 0);
      await d.rest(40);
      if (me !== turn) return;
      const w = big.offsetWidth, h = big.offsetHeight;
      await move(big, [{ transform: "translateY(-46px) rotate(9deg) scale(1.2)", opacity: 0 }, { transform: "translateY(-10px) rotate(-3deg) scale(1.05)", opacity: 1, offset: 0.55 }, { transform: "none", opacity: 1 }], 330);
      if (me !== turn) return;
      const [x, y] = [w / 2 - 5, h / 2 - 5], at = [[-x, -y], [x, -y], [x, y], [-x, y], [-x, -y]].map(([a, b]) => `translate(${a}px, ${b}px)`), dip = (from: number, to: number, f: number) => [from + (to - from) * f];
      const path = [[-x, -y], [x, -y], [x, y], [-x, y], [-x, -y]] as const, frames: Keyframe[] = [{ transform: at[0], opacity: 0 }, { transform: at[0], opacity: 1, offset: 0.03 }];
      for (let s = 0; s < 4; s++) for (let n = 1; n <= 6; n++) frames.push({ transform: `translate(${dip(path[s][0], path[s + 1][0], n / 6)[0]}px, ${dip(path[s][1], path[s + 1][1], n / 6)[0] - (n % 2 ? 6 : 0)}px)`, opacity: 1, offset: 0.03 + ((s + n / 6) / 4) * 0.94 });
      frames.push({ transform: at[4], opacity: 0, offset: 1 });
      sides.forEach((el, s) => void move(el, [{ opacity: 0 }, { opacity: 1 }], 160, { delay: 1240 * (0.1 + s * 0.235) }));
      await move(needle, frames, 1240, { easing: "linear" });
    };
    row.onPick((i) => void sew(i));
    return steps(k, d.a, () => sew(onward()));
  },

  /** the red pen goes to the next line, writes the mark and rings it; a longer card turns its page */
  marks(k) {
    const a = album(k), page = lf(k.el, "page"), box = lf(k.el, "list"), lines = all(k.el, "mark"), pen = lf(k.el, "pen"), list = read<[string, string][]>(page?.dataset.marks, []), size = Number(page?.dataset.size) || lines.length;
    let at = 0, turn = 0, shown = 0, away = false; // which page is on the card, and whether it has been slid off for the next
    const write = (p: number) => { shown = p; lines.forEach((el, j) => {
      const x = list[p * size + j], mk = lf(el, "mk"), t = el.querySelector("b"), s = el.querySelector(".rpt-w > span");
      el.classList.toggle("off", !x);
      if (!x || !mk) return;
      if (t) t.textContent = x[0];
      if (s) s.textContent = x[1];
      mk.className = `rpt-mk ${markOf(x[1])}`;
    }); };
    return steps(k, a, async () => {
      const me = ++turn;
      at = list.length ? (at + 1) % list.length : 0;
      const now = Math.floor(at / size), line = lines[at % size], on = () => lines.forEach((el) => el.classList.toggle("on", el === line));
      if (a.n > 1) void a.to(a.next(), () => move(a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(-12%) rotate(4deg)", opacity: 0 }], 260, { easing: "ease-in", stay: true }), () => move(a.frame, [{ transform: "translateY(-14%) rotate(-4deg)", opacity: 0 }, { transform: "rotate(1.5deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420));
      // a mark the pen was called away from is simply there
      for (const el of lines) if (el !== line) el.querySelectorAll(".rpt-w, .rpt-w > span, [data-lf='ring']").forEach((x) => x.getAnimations().forEach((an) => an.cancel()));
      if (!k.lively()) { if (now !== shown) write(now); on(); return; }
      if (now !== shown) {
        away = true;
        await move(box, [{ transform: "none", opacity: 1 }, { transform: "translateX(-14%)", opacity: 0 }], 200, { easing: "ease-in", stay: true });
        if (me !== turn) return;
        write(now); away = false;
        void move(box, [{ transform: "translateX(14%)", opacity: 0 }, { transform: "none", opacity: 1 }], 260);
      } else if (away) { away = false; void move(box, [{ opacity: 0 }, { opacity: 1 }], 160); }
      on();
      const mk = line && lf(line, "mk"), ink = line?.querySelector<HTMLElement>(".rpt-w"), word = ink?.firstElementChild ?? null, ring = line ? lf(line, "ring") : null;
      if (!mk || !ink || !pen) return;
      const from = getComputedStyle(pen).transform; // where it is, if it was still writing
      void move(pen, [{ transform: "none" }, { transform: "none" }], 1, { stay: true });
      const z = (box?.getBoundingClientRect().width ?? 0) / (box?.offsetWidth || 1) || 1, p = pen.getBoundingClientRect(), q = ink.getBoundingClientRect(), w = ink.offsetWidth, x = (q.left - p.left) / z, y = (q.bottom - p.top) / z - 5, ms = Math.min(900, 260 + w * 5);
      void move(ink, [{ transform: "translateX(-101%)" }, { transform: "translateX(-101%)" }], 420, { stay: true });
      void move(word, [{ transform: "translateX(101%)" }, { transform: "translateX(101%)" }], 420, { stay: true });
      void move(ring, [{ opacity: 0 }, { opacity: 0 }], 1, { stay: true });
      await move(pen, [{ transform: from }, { transform: `translate(${x}px, ${y}px)` }], 420, { easing: "cubic-bezier(.4,0,.3,1)", stay: true });
      if (me !== turn) return;
      void move(ink, [{ transform: "translateX(-101%)" }, { transform: "none" }], ms, { easing: "linear" });
      void move(word, [{ transform: "translateX(101%)" }, { transform: "none" }], ms, { easing: "linear" });
      const beats = 10;
      await move(pen, Array.from({ length: beats + 1 }, (_, n) => ({ transform: `translate(${x + (w * n) / beats}px, ${y - (n % 2 ? 9 : 0)}px)` })), ms, { easing: "linear", stay: true });
      if (me !== turn) return;
      if (ring?.getBoundingClientRect().width) {
        const r = w / 2 + 8, cx = x + w / 2;
        void move(ring, [{ transform: "scale(1.3) rotate(-14deg)", opacity: 0 }, { transform: "scale(1.02)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 380);
        await move(pen, Array.from({ length: 9 }, (_, n) => ({ transform: `translate(${cx + Math.cos((n / 8) * 6.28) * r}px, ${y - 11 - Math.sin((n / 8) * 6.28) * 15}px)` })), 380, { easing: "linear", stay: true });
      } else void move(ring, [{ opacity: 1 }, { opacity: 1 }], 1);
      if (me !== turn) return;
      await move(pen, [{ transform: `translate(${x + w}px, ${y}px)` }, { transform: "none" }], 420, { easing: "cubic-bezier(.4,0,.3,1)" });
    });
  },

  /** he stretches up to the next line, the book comes down on his head, and the pencil line is drawn */
  height(k) {
    const d = deck(k), door = lf(k.el, "door"), him = lf(k.el, "him"), book = lf(k.el, "book"), lines = all(k.el, "m"), n = Number(door?.dataset.n) || 1, onward = around(d);
    let was = tallOf(0, n);
    return steps(k, d.a, () => {
      const i = onward(), j = i % n, h = tallOf(j, n), up = (h - was) * (door?.offsetHeight ?? 0), from = was / h, line = lines[j];
      was = h;
      if (him) him.style.height = `${h * 100}%`;
      if (book) book.style.bottom = `${h * 100}%`;
      lines.forEach((el, m) => el.classList.toggle("on", m === j));
      if (k.lively()) {
        void move(him, [{ transform: `scale(${from})` }, { transform: `scale(${from * 1.04}, ${from * 0.94})`, offset: 0.2 }, { transform: "scale(.97, 1.05)", offset: 0.58 }, { transform: "scale(1.015, .975)", offset: 0.78 }, { transform: "none" }], 820, { easing: "ease-in-out" });
        void move(book, [{ transform: `translateY(${up}px)` }, { transform: `translateY(${Math.min(up, 0) - 34}px) rotate(-9deg)`, offset: 0.4 }, { transform: "translateY(-26px) rotate(5deg)", offset: 0.7, easing: "ease-in" }, { transform: "translateY(2px)", offset: 0.9 }, { transform: "none" }], 1020, { easing: "ease-in-out" });
        void move(line, [{ transform: "scaleX(0)", opacity: 0 }, { transform: "scaleX(0)", opacity: 1, offset: 0.72 }, { transform: "none", opacity: 1 }], 1320, { easing: "linear" });
      }
      return d.to(i, () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(8%)", opacity: 0 }], 260, { easing: "ease-in", stay: true }), () => move(d.a.frame, [{ transform: "translateY(-12%) rotate(-3deg)", opacity: 0 }, { transform: "rotate(1.5deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 440), 480);
    });
  },

  /** he walks the path to the next camp and plants a flag; from the top he slides back down to the first */
  summit(k) {
    const d = deck(k), view = lf(k.el, "view"), him = lf(k.el, "him"), camps = all(k.el, "camp"), n = Number(view?.dataset.n) || 1, way = view?.dataset.way === "1", onward = around(d);
    let was = 0, turn = 0;
    return steps(k, d.a, async () => {
      const i = onward(), j = i % n, me = ++turn, from = was, [x, y] = campAt(j, n, way), plant = () => camps.forEach((el, m) => el.classList.toggle("on", m <= j));
      was = j;
      if (him) { him.style.left = `${x}%`; him.style.top = `${y}%`; }
      const pic = d.to(i, () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-9%) rotate(-3deg)", opacity: 0 }], 260, { easing: "ease-in", stay: true }), () => move(d.a.frame, [{ transform: "translateY(12%) rotate(3deg)", opacity: 0 }, { transform: "rotate(-1deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 440), 420);
      if (!k.lively() || !him || !view) { plant(); return pic; }
      const W = view.offsetWidth / 100, H = view.offsetHeight / 100, down = j < from, beats = down ? 10 : 12;
      if (down) plant();
      await move(him, Array.from({ length: beats + 1 }, (_, b) => {
        const f = b / beats, [cx, cy] = campAt(from + (j - from) * f, n, way), step = b && b < beats;
        return { transform: `translate(${((cx - x) * W).toFixed(1)}px, ${((cy - y) * H - (step && !down && b % 2 ? 5 : 0)).toFixed(1)}px) rotate(${step ? (down ? -14 : b % 2 ? 5 : -5) : 0}deg)` };
      }), down ? 900 : 1100, { easing: down ? "cubic-bezier(.5,0,.5,1)" : "linear" });
      if (me !== turn) return;
      plant();
      void move(him, [{ transform: "none" }, { transform: "translateY(-9px)" }, { transform: "none" }], 240, { times: j === n - 1 ? 3 : 1 });
      const flag = camps[j]?.querySelector("svg") ?? null;
      if (!down) await move(flag, [{ transform: "translateY(5px) scaleY(.1)", opacity: 0 }, { transform: "scaleY(1.15) rotate(6deg)", opacity: 1, offset: 0.5 }, { transform: "rotate(-4deg)", offset: 0.75 }, { transform: "none", opacity: 1 }], 480);
      await pic;
    });
  },

  /** the next thing flies in over the lid and lands in the case, which thumps; the tag swings round with its words */
  packcase(k) {
    const d = deck(k), things = places(k, d, PACKED, (_, i) => String(i + 1)), base = lf(k.el, "base"), tag = lf(k.el, "tag"), onward = around(d);
    const go = (i: number) => {
      things.mark(i);
      if (k.lively()) {
        const it = things.at(i), side = i % 2 ? 1 : -1;
        void move(it, [{ transform: "none", opacity: 1 }, { transform: "translateY(-20px) scale(.9)", opacity: 0, offset: 0.14 }, { transform: `translate(${side * 62}px, -118px) rotate(${side * 52}deg) scale(1.16)`, opacity: 0, offset: 0.15 }, { transform: `translate(${side * 40}px, -124px) rotate(${side * 30}deg) scale(1.16)`, opacity: 1, offset: 0.34, easing: "cubic-bezier(.5,0,.9,.55)" }, { transform: "translateY(5px) scale(1.08, .86)", offset: 0.66 }, { transform: "translateY(-7px) scale(.98, 1.05)", offset: 0.8 }, { transform: "none" }], 980, { easing: "ease-out" });
        void move(base, [{ transform: "none" }, { transform: "none", offset: 0.1 }, { transform: "translateY(3px) scaleY(.965)", offset: 0.34 }, { transform: "translateY(-1px) scaleY(1.012)", offset: 0.66 }, { transform: "none" }], 420, { delay: 560 });
        void move(tag, [{ transform: "none" }, { transform: "rotate(9deg)", offset: 0.22 }, { transform: "rotate(-7deg)", offset: 0.48 }, { transform: "rotate(3deg)", offset: 0.74 }, { transform: "none" }], 900, { delay: 180, easing: "ease-in-out" });
      }
      return d.to(i,
        () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateY(16%) scale(.94)", opacity: 0 }], 260, { easing: "ease-in", stay: true }),
        () => move(d.a.frame, [{ transform: "translateY(-18%) rotate(-4deg)", opacity: 0 }, { transform: "translateY(2%) rotate(1deg)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 440));
    };
    things.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** the shade comes down, the plane leans, and there's another view when it goes up */
  planewin(k) {
    const d = deck(k), shade = lf(k.el, "shade"), wall = lf(k.el, "wall"), sky = lf(k.el, "sky"), onward = around(d), up = "translateY(calc(-100% + 11px))";
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = onward(), me = ++turn;
      if (!k.lively() || !shade) return d.to(i, async () => {}, async () => {});
      const down = move(shade, [{ transform: getComputedStyle(shade).transform }, { transform: "translateY(0)" }], 330, { easing: "cubic-bezier(.5,0,.7,1)", stay: true });
      void move(wall, [{ transform: "none" }, { transform: "rotate(-.7deg) translateY(1px)", offset: 0.35 }, { transform: "rotate(.5deg) translateY(-1px)", offset: 0.7 }, { transform: "none" }], 1300, { easing: "ease-in-out" });
      // the picture changes behind the shade, so it's never seen going; it goes up once the next one is there
      await Promise.all([down, d.to(i, () => down, async () => {}, 340)]);
      if (me !== turn) return;
      void move(sky, [{ transform: "translateX(3%) rotate(1.2deg)" }, { transform: "none" }], 1500);
      await move(shade, [{ transform: "translateY(0)" }, { transform: "translateY(calc(-100% + 4px))", offset: 0.72 }, { transform: up }], 560, { easing: "cubic-bezier(.3,.1,.3,1)" });
    });
  },

  /** a puff from the funnel, the bank slides by, and the next ghat's board comes up */
  ferry(k) {
    const d = deck(k), boat = lf(k.el, "boat"), bank = lf(k.el, "bank"), board = lf(k.el, "board"), puffs = all(k.el, "puff"), waves = all(k.el, "wave"), onward = around(d);
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = onward(), me = ++turn;
      let gone: Promise<void> = Promise.resolve();
      if (k.lively()) {
        void move(boat, [{ transform: "none" }, { transform: "translateX(-5px) rotate(-1.4deg)", offset: 0.18 }, { transform: "translateX(13px) translateY(-2px) rotate(1deg)", offset: 0.5 }, { transform: "translateX(5px) rotate(-.7deg)", offset: 0.78 }, { transform: "none" }], 1700, { easing: "ease-in-out" });
        void move(bank, [{ transform: "none" }, { transform: "translateX(-50%)" }], 1750, { easing: "cubic-bezier(.45,.05,.35,1)" });
        waves.forEach((w, j) => void move(w, [{ transform: "none" }, { transform: `translateX(${j ? -20 : -10}%)` }], 1750, { easing: "cubic-bezier(.45,.05,.35,1)" }));
        puffs.forEach((el, j) => void move(el, [{ transform: "translate(0, 8px) scale(.3)", opacity: 0 }, { transform: "translate(-4px, -3px) scale(.8)", opacity: 0.9, offset: 0.25 }, { transform: `translate(${-26 - j * 9}px, ${-20 - j * 7}px) scale(1.7)`, opacity: 0 }], 1000, { delay: j * 190 }));
        gone = move(board, [{ transform: "none" }, { transform: "translateX(-145%)" }], 380, { easing: "ease-in", stay: true });
      }
      const pic = d.to(i,
        () => Promise.all([gone, move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-34%) rotate(-2deg)", opacity: 0 }], 380, { easing: "ease-in", stay: true })]),
        () => move(d.a.frame, [{ transform: "translateX(34%) rotate(2deg)", opacity: 0 }, { transform: "translateX(-1.5%)", opacity: 1, offset: 0.75 }, { transform: "none", opacity: 1 }], 560), 390);
      await gone;
      await d.rest(40);
      if (me === turn && k.lively()) await move(board, [{ transform: "translateX(145%)" }, { transform: "translateX(-2%)", offset: 0.8 }, { transform: "none" }], 720, { easing: "cubic-bezier(.2,.7,.35,1)" });
      await pic;
    });
  },

  /** the hand brings the stamp down on the page and the next place is there, in its own shape and ink */
  stampbook(k) {
    const d = deck(k, (i) => ink(i)), row = places(k, d, STAMPS, initials), big = lf(k.el, "big"), hand = lf(k.el, "hand"), onward = around(d);
    const ink = (i: number) => { row.mark(i); if (big) big.className = `psp-big k${(d.rows.length ? i % d.rows.length : i) % STAMPS}`; };
    let turn = 0;
    const go = async (i: number) => {
      const me = ++turn, out = () => move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "translateX(-8%) rotate(-3deg)", opacity: 0 }], 240, { easing: "ease-in", stay: true }), come = () => move(d.a.frame, [{ transform: "scale(1.1) rotate(2.5deg)", opacity: 0 }, { transform: "scale(.985)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 400);
      if (!k.lively() || !big || !hand) return d.to(i, out, come);
      const faded = move(big, [{ opacity: 1 }, { opacity: 0 }], 220, { stay: true });
      void d.to(i, () => Promise.all([faded, out()]), come, 240);
      await move(hand, [{ transform: "translate(46px, -74px) rotate(16deg)", opacity: 0 }, { transform: "translate(8px, -46px) rotate(5deg)", opacity: 1, offset: 0.5, easing: "cubic-bezier(.6,0,1,.6)" }, { transform: "translate(0, 0)", opacity: 1 }], 480, { stay: true });
      if (me !== turn) return;
      await d.rest(70);
      if (me !== turn) return;
      void move(big, [{ transform: "scale(1.05)", opacity: 1 }, { transform: "none", opacity: 1 }], 220);
      void move(big.parentElement, [{ transform: "none" }, { transform: "translateY(2.5px)" }, { transform: "none" }], 170);
      await move(hand, [{ transform: "translate(0, 0)", opacity: 1 }, { transform: "translate(6px, -40px) rotate(-4deg)", opacity: 1, offset: 0.55 }, { transform: "translate(52px, -82px) rotate(14deg)", opacity: 0 }], 520, { easing: "ease-in-out" });
    };
    row.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },

  /** this milestone goes past and the next one comes up from far down the road */
  milepost(k) {
    const num = lf(k.el, "num"), d = deck(k, (i) => { if (num && d.rows.length) num.textContent = d.rows[i % d.rows.length][2] ?? ""; }), stone = lf(k.el, "stone"), lane = lf(k.el, "lane"), onward = around(d);
    let turn = 0;
    return steps(k, d.a, async () => {
      const i = onward(), me = ++turn, out = () => move(d.a.frame, [{ transform: "none" }, { transform: "scaleY(.02)" }], 260, { easing: "ease-in", stay: true }), come = () => move(d.a.frame, [{ transform: "scaleY(.02)" }, { transform: "scaleY(1.03)", offset: 0.72 }, { transform: "none" }], 420);
      if (!k.lively() || !stone) return d.to(i, out, come);
      void move(lane, [{ transform: "none" }, { transform: "translateY(50%)" }], 1500, { easing: "cubic-bezier(.4,.05,.35,1)" });
      await move(stone, [{ transform: "none", opacity: 1 }, { transform: "translate(34%, 30%) scale(1.5)", opacity: 1, offset: 0.72 }, { transform: "translate(74%, 58%) scale(1.9)", opacity: 0 }], 460, { easing: "cubic-bezier(.5,0,.9,.5)", stay: true });
      if (me !== turn) return;
      const pic = d.to(i, out, come, 0), W = (stone.parentElement?.offsetWidth ?? 0) * -0.2, H = (stone.parentElement?.offsetHeight ?? 0) * -0.24;
      await d.rest(20);
      if (me !== turn) return;
      await move(stone, [{ transform: `translate(${W}px, ${H}px) scale(.05)`, opacity: 0 }, { transform: `translate(${W * 0.86}px, ${H * 0.84}px) scale(.14)`, opacity: 1, offset: 0.25 }, { transform: `translate(${W * 0.3}px, ${H * 0.28}px) scale(.62)`, opacity: 1, offset: 0.74 }, { transform: "none", opacity: 1 }], 900, { easing: "ease-in" });
      if (me === turn) await pic;
    });
  },

  /** the bell, and the next key comes off its hook and swings on its tag */
  keyrack(k) {
    let turn = 0;
    const d = deck(k), keys = places(k, d, HOOKS, (_, i) => roomOf(d.rows[i]?.[1] ?? "", i)), fob = lf(k.el, "fob"), bell = lf(k.el, "bell"), onward = around(d);
    const go = async (i: number) => {
      const me = ++turn;
      let gone: Promise<void> = Promise.resolve();
      keys.mark(i);
      if (k.lively()) {
        const el = keys.at(i)?.querySelector("svg") ?? null;
        void move(bell, [{ transform: "none" }, { transform: "translateY(2px) scaleY(.94)", offset: 0.15 }, { transform: "rotate(4deg)", offset: 0.35 }, { transform: "rotate(-3deg)", offset: 0.6 }, { transform: "none" }], 420);
        void move(el, [{ transform: "none", opacity: 1 }, { transform: "translateY(-9px) rotate(-12deg)", opacity: 1, offset: 0.2 }, { transform: "translate(4px, 26px) rotate(24deg)", opacity: 0, offset: 0.42 }, { transform: "translateY(-10px)", opacity: 0, offset: 0.72 }, { transform: "rotate(9deg)", opacity: 1, offset: 0.84 }, { transform: "rotate(-5deg)", offset: 0.93 }, { transform: "none", opacity: 1 }], 1500, { easing: "ease-in-out" });
        gone = move(fob, [{ transform: "none", opacity: 1 }, { transform: "translateY(-38px) rotate(-9deg)", opacity: 0 }], 300, { easing: "ease-in", stay: true });
      }
      const pic = d.to(i,
        () => Promise.all([gone, move(d.a.frame, [{ transform: "none", opacity: 1 }, { transform: "scale(.92)", opacity: 0 }], 300, { easing: "ease-in", stay: true })]),
        () => move(d.a.frame, [{ transform: "translateY(10%) scale(1.04)", opacity: 0 }, { transform: "none", opacity: 1 }], 420), 310);
      await gone;
      await d.rest(150);
      if (me === turn && k.lively()) await move(fob, [{ transform: "translateY(-46px) rotate(-16deg)", opacity: 0 }, { transform: "translateY(-6px) rotate(10deg)", opacity: 1, offset: 0.3 }, { transform: "rotate(-6.5deg)", offset: 0.52 }, { transform: "rotate(3.5deg)", offset: 0.72 }, { transform: "rotate(-1.3deg)", offset: 0.88 }, { transform: "none", opacity: 1 }], 1000, { easing: "linear" });
      await pic;
    };
    keys.onPick((i) => void go(i));
    return steps(k, d.a, () => go(onward()));
  },
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "tpc-");
/** the live editor's Play */
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "tpc-", ok);
