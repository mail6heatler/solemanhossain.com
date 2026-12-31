import { playHere, startShows, wait, type Ctl, type Kit } from "./cardShows";
import { album, all, lf, move, paceOf, read, steps, type Album } from "./cardAlbum";
import { PIECES, TIERS, initials } from "./tplParts";

/**
 * What the template cards do (TplCard.tsx draws them finished; ProjectFx.tsx downloads this). Each press goes one step on: the next picture and the next thing
 * on the list, whichever there are more of; a card with one picture or none keeps it and turns its list. How fast is the owner's Speed (`paceOf`), and a card
 * they keep still changes at once. When one plays by itself is cardShows.ts.
 */
type Deck = {
  a: Album; /** things on the list */ rows: [string, string][]; /** steps before it starts over */ n: number; at: () => number; next: () => number;
  /** Goes to step `i`: `out` takes the old picture away, `come` brings the new one; the words change in between. */
  to: (i: number, out: () => Promise<unknown>, come: () => Promise<unknown>, pause?: number) => Promise<void>;
  /** a pause at the card's own speed */ rest: (ms: number) => Promise<void>;
};
function deck(k: Kit, write?: (i: number) => void): Deck {
  const a = album(k), row = lf(k.el, "row"), t = lf(k.el, "rt"), s = lf(k.el, "rs"), rows = read<[string, string][]>(row?.dataset.rows, []);
  const n = Math.max(a.n, rows.length, 1), pace = paceOf(k.el), rest = (ms: number) => wait(ms / pace);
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
};

export const start = (row: HTMLElement, motion: boolean) => startShows(row, motion, cards, "tpc-");
/** the live editor's Play */
export const play = (el: HTMLElement, ok: () => boolean) => playHere(el, cards, "tpc-", ok);
