"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AV_COLORS, AV_KEYS, AV_N, anyAv, avInk, avOf, avSvg } from "@/lib/avatars";
import { fillName, fillNick, funnyName, isBoss, PASS_NAME, type TermsData } from "@/lib/terms";
import { headSvg } from "./mascotPeek";
import { prefersReducedMotion } from "./fx";
import { keepCopy } from "./MyAgreement";

type G = typeof import("gsap").gsap;
type Hints = { getHighEntropyValues?: (k: string[]) => Promise<{ model?: string; platform?: string; platformVersion?: string }> };
const any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* kept by the cookie, or for this page only */ } };
const get = (k: string) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const post = (body: object, path = "/api/terms") => fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });
export const Face = ({ av, cls = "" }: { av: string; cls?: string }) => <span className={`tmx-av${cls}`} dangerouslySetInnerHTML={{ __html: avSvg(av) }} />;

/** what the browser says about itself, for the record (the same answers the visitor log gets) */
async function hints() {
  const base = { w: screen.width, h: screen.height, langs: (navigator.languages ?? [navigator.language]).slice(0, 5), touch: navigator.maxTouchPoints || 0 };
  const ua = (navigator as Navigator & { userAgentData?: Hints }).userAgentData;
  const more = ua?.getHighEntropyValues?.(["model", "platformVersion"]).then((v) => ({ ...base, model: v.model ?? "", plat: v.platform ?? "", platver: v.platformVersion ?? "" })).catch(() => base);
  return Promise.race([more ?? Promise.resolve(base), new Promise<typeof base>((r) => setTimeout(() => r(base), 600))]);
}

const TEA = `<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M22 18 q-6 -7 0 -14 M36 18 q-6 -7 0 -14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M10 24 H50 L45 78 H15 Z" fill="#fff" stroke="#1a1a1a" stroke-width="3.5"/><path d="M12 36 H48 L45 76 H15 Z" fill="#b5642d"/></svg>`;
/** the rickshaw that shows how far down they are; its wheels turn (app/terms.css) */
const wheel = (x: number) => `<g class="tmx-wh"><circle cx="${x}" cy="31" r="7" fill="#fff" stroke="#1a1a1a" stroke-width="2.2"/><path d="M${x} 24v14M${x - 7} 31h14" stroke="#1a1a1a" stroke-width="1.2"/></g>`;
const RICK = `<svg viewBox="0 0 62 40" aria-hidden="true"><path d="M13 31 L31 21 L49 31 M31 21 L40 11 L49 31 M36 11 h8" fill="none" stroke="#1a1a1a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 21 C3 8 11 3 21 3 h4 v18 Z" fill="#f2719c" stroke="#1a1a1a" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 11 h19 M5 16 h20" stroke="#ffd166" stroke-width="2.4"/><rect x="3" y="20" width="25" height="6" rx="2.5" fill="#6b5bd6" stroke="#1a1a1a" stroke-width="2"/><path d="M36 9 l-2 9 5 8" fill="none" stroke="#1a1a1a" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 9 l-2 9 5 8" fill="none" stroke="#7ee8a2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="37.5" cy="4.8" r="3.8" fill="#c98f63" stroke="#1a1a1a" stroke-width="2"/>${wheel(13)}${wheel(49)}</svg>`;
/** Mini Shourobh's hands: his fingers over the box's edge, and open for clapping */
const HANDS = `<svg class="mz-svg hold" viewBox="0 0 36 22" aria-hidden="true"><g class="zo zsk">${[1, 9.4, 17.8, 26.2].map((x, i) => `<rect x="${x + 0.4}" y="${i % 3 ? 1.5 : 3}" width="8.2" height="17" rx="4.1"/>`).join("")}</g></svg><svg class="mz-svg palm" viewBox="-14 -20 28 32" aria-hidden="true"><path class="zo zsk" d="M-8,8 V-10 a3,3 0 0 1 5.4,0 V-14 a3,3 0 0 1 5.6,0 V-10 a3,3 0 0 1 5.4,0 V2 a8.2,8.2 0 0 1 -16.4,6 Z"/></svg>`;
const FUNFACES = ["😜", "😎", "🤪", "🥳", "😏", "🤩", "🙃"], PARTY = ["🎉", "🍵", "🛺", "🐐", "✨", "🥭", "💚", "🎊"], PRAISE = ["Suits you.", "Oh, that one is good.", "Fresh out of the oven.", "Nobody else has this one."];
const BULBS = [[6, 5.5], [18, 10.5], [31, 13], [44, 10], [57, 6.5], [70, 5], [83, 4], [94, 3]] as const;

/**
 * The box itself: the visitor's pass (name and avatar), the rules, Agree and Reject, and the shop that closes. `mode` real is a visitor; show
 * (`?terms=show`) and studio (the dashboard's page) look the same and keep nothing. Moves with GSAP, downloaded with it; with motion turned
 * off, or if it can't be downloaded, everything still works, standing still.
 *
 * The fun (2026-12-27, the owner asked): each rule's emoji moves as the rule comes in (`.go`, keyframes in app/terms.css), a rickshaw drives along as
 * they read, Mini Shourobh watches it over the box's edge and claps for whoever reads it all, and Roll spins like a slot machine. Agree and Reject
 * themselves stay still and plain: a button that runs away or hides would make the agreement worth nothing.
 */
export default function TermsView({ d, mode, at }: { d: TermsData; mode: "real" | "show" | "studio"; at: "box" | "end" | "reject" }) {
  const { t } = d, real = mode === "real";
  const names = useRef([...d.names]);
  const [funny, setFunny] = useState(() => d.mine?.funny || names.current.shift() || "SleepyIlish07");
  const [typed, setTyped] = useState(() => (d.mine && d.mine.name !== d.mine.funny ? d.mine.name : ""));
  const [text, setText] = useState(() => d.mine?.name || funny);
  const [av, setAv] = useState(() => d.mine?.av || anyAv());
  const [msg, setMsg] = useState("Roll for another, or tap the face.");
  const [picking, setPicking] = useState(false), [busy, setBusy] = useState(false);
  /** box; asking: their browser's question about the location; out: rejected; in: done, only the welcome is left */
  const [step, setStep] = useState<"box" | "asking" | "out" | "in">("box"), [granted, setGranted] = useState(false), [hello, setHello] = useState("");
  const [bub, setBub] = useState(""), [sad, setSad] = useState(false), [copy, setCopy] = useState("");
  const root = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), rules = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null);
  const road = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), skipBtn = useRef<HTMLButtonElement>(null);
  const [reel, setReel] = useState<string[]>([]), [flick, setFlick] = useState("");
  const boxed = step === "box" || step === "asking";
  const gs = useRef<G | null>(null), tl = useRef<ReturnType<G["timeline"]> | null>(null), read = useRef({ t0: Date.now(), skipped: false }), said = useRef(false), after = useRef<((r: "shared" | "no" | "off") => void) | null>(null), without = useRef(false);
  const name = typed || funny, uid = useMemo(() => Math.random().toString(36).slice(2, 7), []);
  const $ = useCallback(<T extends Element = HTMLElement>(s: string) => root.current?.querySelector<T>(s) ?? null, []);
  const heads = useMemo(() => ({ glad: headSvg(d.m, `tg${uid}`, "40 14 160 178", { hands: true }), sad: headSvg(d.m, `ts${uid}`, "40 14 160 178", { shocked: true, hands: true }),
    // he blinks here too, though the page behind him rests
    peek: headSvg(d.m, `tp${uid}`, "44 16 152 116").replaceAll(" lc-rest", ""), gasp: headSvg(d.m, `tq${uid}`, "44 16 152 116", { shocked: true }).replaceAll(" lc-rest", "") }), [d.m, uid]);
  const moves = () => (prefersReducedMotion() ? null : gs.current);

  // ---------- scrolling through the rules ----------
  const cheers = t.cheers.split("\n"), dims = useRef({ m: 1, end: 0, h: 0 }), said1 = useRef("");
  /** measured when the box is laid out, not on every scroll */
  const measure = () => { const s = rules.current, e = end.current; if (s && e) dims.current = { m: Math.max(1, s.scrollHeight - s.clientHeight), end: e.offsetTop, h: s.clientHeight }; };
  /** "" watching, gasp (someone's near Reject, or skipped), clap (they read all of it) */
  const mood = (m: "" | "gasp" | "clap") => { const c = wrap.current?.classList; c?.toggle("gasp", m === "gasp"); c?.toggle("clap", m === "clap"); };
  const progress = () => {
    const s = rules.current;
    if (!s) return;
    const { m, end: at, h } = dims.current, y = s.scrollTop, p = Math.min(1, y / m), skipped = read.current.skipped;
    road.current?.style.setProperty("--p", p.toFixed(4));
    $(".tmx-peek")?.style.setProperty("--ex", `${((p - 0.35) * 8).toFixed(1)}px`);
    if (skipBtn.current) skipBtn.current.hidden = at < y + h - 60;
    const line = skipped && p > 0.98 ? "Skipped. We saw that." : cheers[p > 0.985 ? cheers.length - 1 : Math.min(cheers.length - 1, Math.floor(p * Math.max(1, cheers.length - 1)))] ?? "";
    if (line === said1.current) return;
    said1.current = line;
    root.current?.querySelectorAll(".tmx-cheer, .tmx-say span").forEach((e) => { e.textContent = line; });
    const g = moves(), b = $(".tmx-say"), hd = $(".tmx-head");
    if (g && b) g.fromTo(b, { scale: 0.7 }, { scale: 1, duration: 0.45, ease: "back.out(2.6)", overwrite: true });
    if (g && hd) g.fromTo(hd, { y: 14 }, { y: 0, duration: 0.5, ease: "back.out(2.4)", overwrite: "auto" });
    if (p > 0.985) { mood(skipped ? "gasp" : "clap"); if (!skipped) pops($(".tmx-hands"), ["👏", "✨", "👏", "🎉"], 8, 0.6); setTimeout(() => mood(""), 2600); }
  };
  const skip = (glide = true) => {
    read.current.skipped = true;
    rules.current?.scrollTo({ top: Math.max(0, dims.current.end - 6), behavior: glide && !prefersReducedMotion() ? "smooth" : "instant" });
    if (glide) end.current?.focus({ preventScroll: true }); // the button they pressed is about to go
  };
  /** emojis thrown from something, falling again; never more than about 40 at once */
  const pops = (from: Element | null, list: string[], n: number, far = 1) => {
    const g = moves(), l = root.current, into = $(".tmx-bits");
    if (!g || !l || !from || !into) return;
    const o = l.getBoundingClientRect(), r = from.getBoundingClientRect();
    for (let i = 0; i < n && into.childElementCount < 40; i++) {
      const b = document.createElement("i"), a = Math.random() * Math.PI * 2, d = (90 + Math.random() * 230) * far, life = 0.9 + Math.random() * 0.6;
      b.className = "tmx-bit"; b.textContent = list[i % list.length];
      b.style.cssText = `left:${r.x - o.x + r.width / 2}px;top:${r.y - o.y + r.height / 2}px;font-size:${18 + Math.random() * 16}px`;
      into.append(b);
      g.to(b, { x: Math.cos(a) * d, rotate: (Math.random() - 0.5) * 400, duration: life + 0.3, ease: "power1.out" });
      g.timeline({ onComplete: () => b.remove() }).to(b, { y: -Math.abs(Math.sin(a)) * d - 50, duration: life * 0.45, ease: "power2.out" }).to(b, { y: 240 * far, duration: life * 0.55 + 0.3, ease: "power2.in" }).to(b, { opacity: 0, duration: 0.25 }, "-=.25");
    }
  };

  // ---------- opening ----------
  useEffect(() => {
    let dead = false;
    const el = root.current, layer = el?.parentElement;
    layer?.classList.remove("gone");
    read.current = { t0: Date.now(), skipped: false };
    if (at === "end") { measure(); skip(false); }
    if (mode !== "studio") box.current?.focus({ preventScroll: true });
    // the box is there from the start; it only drops in if its motion is ready at once
    const born = performance.now(), it = wrap.current;
    void import("gsap").then((m) => {
      if (dead) return;
      gs.current = m.gsap;
      const g = m.gsap;
      if (at === "reject") { reject(); return; }
      if (!it || !moves() || performance.now() - born > 400) return;
      g.from(it, { y: 60, scale: 0.8, rotate: -4, duration: 0.6, ease: "back.out(1.7)", clearProps: "transform" });
      const q = (s: string) => it.querySelectorAll(s);
      g.from(q(".tmx-head"), { yPercent: 115, duration: 0.55, delay: 0.5, ease: "back.out(1.8)" });
      g.from(q(".tmx-hands i"), { y: 30, opacity: 0, duration: 0.3, delay: 0.55, stagger: 0.08, ease: "back.out(2)" });
      g.from(q(".tmx-say"), { scale: 0, duration: 0.45, delay: 0.95, ease: "back.out(2.4)" });
      g.from(q(".tmx-ride > span"), { x: -90, duration: 0.9, delay: 0.45, ease: "power2.out" });
    }).catch(() => { if (!dead && at === "reject") reject(); });
    return () => { dead = true; tl.current?.kill(); if (el) gs.current?.killTweensOf(el.querySelectorAll("*")); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // each time the box is there (also when they come back from the closed shop): its sizes, and the emojis waking as their rule comes in
  useEffect(() => {
    const s = rules.current;
    if (!boxed || !s) return;
    said1.current = "";
    const fit = () => { measure(); progress(); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(s); if (s.firstElementChild) ro.observe(s.firstElementChild);
    if (!t.emojis || prefersReducedMotion()) return () => ro.disconnect();
    const wait = new Map<Element, number>();
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const em = e.target.querySelector(".tmx-em");
        clearTimeout(wait.get(e.target));
        // a moment on screen first, or skipping to the end would set all thirty off
        if (e.isIntersecting) wait.set(e.target, window.setTimeout(() => em?.classList.add("go"), 110)); else em?.classList.remove("go");
      }
    }, { root: s, threshold: 0.55 });
    s.querySelectorAll("li.tmx-r").forEach((x) => io.observe(x));
    return () => { ro.disconnect(); io.disconnect(); wait.forEach((x) => clearTimeout(x)); };
  }, [boxed, t.rules, t.emojis]); // eslint-disable-line react-hooks/exhaustive-deps
  const again = (e: React.MouseEvent) => { const em = (e.target as Element).closest(".tmx-em") as HTMLElement | null; if (!em || prefersReducedMotion()) return; em.classList.remove("go"); void em.offsetWidth; em.classList.add("go"); };

  // ---------- the pass ----------
  const jump = () => { const a = $(".tmx-pass .tmx-av"); if (a) { moves()?.fromTo(a, { rotate: -18, scale: 0.72 }, { rotate: 0, scale: 1, duration: 0.7, ease: "elastic.out(1,.45)" }); pops(a, [any(FUNFACES)], 1, 0.35); } };
  /** a slot machine: names roll past and the new one stops, while the face runs through a few others */
  const roll = () => {
    const n = names.current.shift();
    if (n) { setFunny(n); setText(n); setTyped(""); }
    setAv((a) => anyAv(avOf(a).k));
    if (names.current.length < 4) void fetch("/api/terms?names").then((r) => r.json() as Promise<{ names?: string[] }>).then((r) => names.current.push(...(r.names ?? []).filter((x) => !names.current.includes(x)))).catch(() => {});
    if (n && moves()) setReel([...Array.from({ length: 11 }, () => funnyName(t)), n]); else { setMsg(any(PRAISE)); jump(); }
  };
  useLayoutEffect(() => {
    const g = gs.current, strip = $(".tmx-reel > div");
    if (!reel.length || !g || !strip) return;
    const faces = window.setInterval(() => setFlick(anyAv()), 85), calm = window.setTimeout(() => { clearInterval(faces); setFlick(""); jump(); }, 760);
    const tw = g.fromTo(strip, { yPercent: 0 }, { yPercent: (-100 * (reel.length - 1)) / reel.length, duration: 1.05, ease: "power3.out", onComplete: () => { setReel([]); setMsg(any(PRAISE)); pops($(".tmx-field"), ["🎰", "✨", "🎉", "✨", "⭐"], 6, 0.5); } });
    return () => { tw.kill(); clearInterval(faces); clearTimeout(calm); setFlick(""); };
  }, [reel]); // eslint-disable-line react-hooks/exhaustive-deps
  const type = (raw: string) => {
    setText(raw);
    const v = raw.replace(/\s+/g, " ").trim();
    if (v && isBoss(v, t.boss)) { setTyped(""); setMsg(t.bossSay); }
    else if (!v) { setTyped(""); setMsg(`Leave it empty and you stay ${funny}.`); }
    else { setTyped(v === funny ? "" : v); setMsg(v === funny ? "That's the one we gave you." : `Hello, ${v}.`); }
  };

  // ---------- agree ----------
  const stamp = (on: boolean) => {
    const s = $(".tmx-stamp"), b = box.current, g = moves();
    if (!s || !b) return;
    s.style.visibility = on ? "visible" : "";
    if (on && g) {
      g.fromTo(s, { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.28, ease: "power3.in", onComplete: () => { pops(s, PARTY, 18); mood("clap"); } });
      g.fromTo(b, { rotate: 0 }, { rotate: 1.4, duration: 0.07, delay: 0.28, yoyo: true, repeat: 5, clearProps: "transform" });
    }
  };
  const agree = async () => {
    if (busy) return;
    setBusy(true); stamp(true);
    const secs = Math.max(1, Math.round((Date.now() - read.current.t0) / 1000)), shown = new Promise((r) => setTimeout(r, moves() ? 900 : 0));
    let who = name;
    if (real) {
      type A = { ok: true; name: string; ver: number; id?: string } | { ok: false; say?: string };
      const r = await hints().then((dev) => post({ act: "agree", id: get("lc_vid"), funny, typed, av, skipped: read.current.skipped, secs, dev })).then((x) => x.json() as Promise<A>).catch((): A => ({ ok: false, say: "That didn't reach the site. Check your connection and press it again." }));
      if (!r.ok) {
        await shown; stamp(false); setBusy(false); setMsg(r.say || "That didn't go through. Press it once more.");
        $<HTMLInputElement>("#tmx-name")?.focus();
        return;
      }
      who = r.name || name;
      if (who !== name) { setFunny(who); setTyped(""); setText(who); }
      if (r.id) set("lc_vid", r.id);
      // from here on it's their name everywhere: reactions, comments, votes, the chat, Mini Shourobh
      const was = get("lc_name");
      set("lc_terms", String(r.ver)); set("lc_name", who); set("lc_av", av);
      if (!get("lc_chat_name") || get("lc_chat_name") === was) set("lc_chat_name", who);
      window.dispatchEvent(new Event("lc-name"));
    }
    await shown;
    const asks = d.lines.some((l) => l[0] === "map-pin");
    const r = asks ? await place() : "no";
    if (real && asks && r !== "shared") void post({ act: "noloc", r }).catch(() => {});
    enter(who, r === "shared");
  };

  /**
   * The same question the footer's button asks: the browser's own, and only a yes sends the place. The way in never hangs on it: "Come in without it"
   * is there the whole time, and as soon as they allow it they're in, while the place is still being found. Someone who allowed it on an earlier
   * visit wouldn't be asked by their browser at all, so the box asks them itself.
   */
  const place = () => new Promise<"shared" | "no" | "off">((ok) => {
    const done = (r: "shared" | "no" | "off") => { after.current = null; ok(r); };
    after.current = done;
    without.current = false;
    setGranted(false); setStep("asking");
    if (!real) return;
    if (!("geolocation" in navigator)) { done("off"); return; }
    const look = navigator.permissions?.query({ name: "geolocation" }).catch(() => null) ?? Promise.resolve(null);
    void look.then((p) => {
      if (p?.state === "granted") { setGranted(true); return; }
      if (p) p.onchange = () => { if (p.state === "granted") done("shared"); };
      find(done);
    });
  });
  const find = (done: (r: "shared" | "no" | "off") => void) => navigator.geolocation.getCurrentPosition((p) => {
    if (without.current) return; // they pressed "Come in without it" first, so that stands
    done("shared");
    void post({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }, "/api/visit/place").then((x) => x.json() as Promise<{ ok?: boolean }>).then((x) => { if (x.ok) { try { sessionStorage.setItem("lc_place", "1"); } catch { /* */ } window.dispatchEvent(new Event("lc-place")); } }).catch(() => {});
  }, (e) => { const r = e.code === e.PERMISSION_DENIED ? "no" : "off"; if (r === "off") void post({ act: "noloc", r }).catch(() => {}); done(r); }, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 });

  const enter = (who: string, shared: boolean) => {
    const g = moves(), it = wrap.current;
    const done = () => {
      setHello(fillName(shared ? t.hello : t.helloNo, who)); setStep("in");
      const h = document.documentElement.classList;
      if (mode !== "studio") h.remove("terms-wait");
      if (real) h.remove("terms-no");
    };
    if (!g || !it) { done(); return; }
    // the card with the location question goes at once; the box flies off and the site comes into focus behind it
    $(".tmx-ask")?.setAttribute("hidden", "");
    pops($(".tmx-stamp"), PARTY, 26, 1.3);
    root.current?.parentElement?.classList.add("gone");
    g.to(it, { y: -innerHeight * 1.15, rotate: 6, duration: 0.65, ease: "power2.in", delay: 0.15, onComplete: done });
  };
  useEffect(() => {
    if (step !== "in") return;
    const e = $(".tmx-toast"), out = setTimeout(() => setHello(""), 9000);
    if (e) moves()?.fromTo(e, { y: 90 }, { y: 0, duration: 0.5, ease: "back.out(1.7)" });
    return () => clearTimeout(out);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- reject: the shop closes ----------
  const speak = (s: string) => {
    setBub(s);
    const b = $(".tmx-bub");
    if (s && b) moves()?.fromTo(b, { scale: 0.6 }, { scale: 1, duration: 0.35, ease: "back.out(2.4)" });
  };
  const reject = () => {
    // one more in the owner's count, and nothing about who
    if (real && !said.current) { said.current = true; void post({ act: "reject" }).catch(() => {}); }
    setPicking(false); setSad(false); setStep("out");
    requestAnimationFrame(() => {
      const g = moves(), q = (s: string) => root.current?.querySelectorAll(s) ?? [];
      $("#tmx-back")?.focus({ preventScroll: true });
      if (!g) { setSad(true); setBub(`${t.say2} ${t.say3}`); return; }
      const bulbs = q(".tmx-bulbs i");
      tl.current?.kill();
      // y: 0, because GSAP reads the shutter's resting place in the stylesheet as pixels and would add the two
      g.set(bulbs, { backgroundColor: "#ffd98a" }); g.set(q(".tmx-night"), { opacity: 0 }); g.set(q(".tmx-shut"), { y: 0, yPercent: -102 }); g.set(q(".tmx-note"), { rotate: 0, opacity: 0 }); g.set(q(".tmx-rej"), { backgroundColor: "#4a5296" }); g.set(q(".tmx-tear"), { opacity: 0, y: 0 });
      const shop = q(".tmx-shop"), x = g.timeline();
      tl.current = x;
      x.add(() => speak(t.say1)).from(shop, { y: 60, duration: 0.5, ease: "back.out(1.4)" }, "<")
        .add(() => { setSad(true); speak(t.say2); }, "+=1.3").fromTo(shop, { x: -5 }, { x: 0, duration: 0.3, ease: "elastic.out(2,.3)" })
        .add(() => speak(t.say3), "+=1.4").to(q(".tmx-tear"), { opacity: 1, duration: 0.2 }, "+=.4").to(q(".tmx-tear"), { y: 60, opacity: 0, duration: 0.9, ease: "power1.in" })
        .add(() => speak(t.say4)).to(q(".tmx-rej"), { backgroundColor: "#1c1f3d", duration: 1.6 }, "+=.4").to(bulbs, { backgroundColor: "#4a4a58", duration: 0.05, stagger: 0.19 }, "<").to(q(".tmx-night"), { opacity: 0.55, duration: 0.3 }, "-=.15")
        .add(() => speak(""), "+=.7");
      for (const p of [-84, -80, -58, -53, -30, -26, 0]) x.to(q(".tmx-shut"), { yPercent: p, duration: 0.2, ease: "power2.in" }, "+=.06");
      x.fromTo(shop, { y: 7 }, { y: 0, duration: 0.5, ease: "elastic.out(1.4,.3)" }).to(q(".tmx-note"), { opacity: 1, duration: 0.05 }).fromTo(q(".tmx-note"), { rotate: -20 }, { rotate: 0, duration: 2.6, ease: "elastic.out(1.6,.16)" }, "<");
    });
  };
  const comeBack = () => {
    const g = moves(), q = (s: string) => root.current?.querySelectorAll(s) ?? [];
    const again = () => {
      setStep("box"); setBub("");
      requestAnimationFrame(() => { box.current?.focus({ preventScroll: true }); if (g && wrap.current) g.from(wrap.current, { y: 70, rotate: -3, duration: 0.6, ease: "back.out(1.6)", clearProps: "transform" }); });
    };
    tl.current?.kill(); setSad(false);
    if (!g) { again(); return; }
    g.set(q(".tmx-tear"), { opacity: 0 });
    tl.current = g.timeline().to(q(".tmx-shut"), { yPercent: -102, duration: 0.35, ease: "power2.out" }).to(q(".tmx-night"), { opacity: 0, duration: 0.2 }, "<").to(q(".tmx-bulbs i"), { backgroundColor: "#ffd98a", duration: 0.05, stagger: 0.05 }, "<").to(q(".tmx-rej"), { backgroundColor: "#4a5296", duration: 0.4 }, "<")
      .add(() => speak(t.backSay)).to(q(".tmx-shop"), { y: -14, duration: 0.16, yoyo: true, repeat: 3 }).add(again, "+=1.2");
  };

  const cur = avOf(av), skin = { "--mz-skin": d.m.skin, "--mz-hair": "#2a1b15", "--mz-beard": "#6b3b26", "--mz-ink": "#24160f", "--mz-acc": "#ff5a46" } as React.CSSProperties;
  const list = useMemo(() => (
    <ol onClick={again}>{t.rules.map((r, i) => (
      <li key={r.id} className={`tmx-r${r.real ? " real" : ""}`}>
        {t.emojis && r.emoji ? <span className={`tmx-em m-${r.move}`} aria-hidden><span>{r.emoji}</span></span> : <i className="tmx-n">{i + 1}</i>}
        <h3>{t.emojis && r.emoji && <small>{i + 1}</small>}{r.title}{r.real && <span className="tmx-tag"><i className="ti ti-pin-filled" aria-hidden />Real</span>}</h3><p>{r.text}</p>
      </li>
    ))}</ol>
  ), [t.rules, t.emojis]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={root} className="tmx-in" style={skin}>
      {boxed && (
        <div className={`tmx-dim${t.peek ? " pk" : ""}`}><div ref={wrap} className="tmx-bw">
          {t.peek && <div className="tmx-peek" aria-hidden><div className="tmx-head"><div dangerouslySetInnerHTML={{ __html: heads.peek }} /><div dangerouslySetInnerHTML={{ __html: heads.gasp }} /></div></div>}
          <div ref={box} className="tmx-box" role="dialog" aria-modal="true" aria-labelledby="tmx-t" tabIndex={-1} inert={picking}>
            <div className="tmx-pass">
              <button type="button" className="tmx-fb" aria-label="Pick another face" disabled={busy} onClick={() => setPicking(true)}><Face av={flick || av} /><i className="ti ti-pencil" aria-hidden /></button>
              <label htmlFor="tmx-name">{t.pass}<span>, your name here</span></label>
              <div className="tmx-field">
                <input id="tmx-name" aria-label="Your name" maxLength={PASS_NAME} autoComplete="off" spellCheck={false} value={text} disabled={busy} onChange={(e) => type(e.target.value)} onBlur={() => setText(typed || funny)} />
                {reel.length > 0 && <div className="tmx-reel" aria-hidden><div>{reel.map((n, i) => <span key={i}>{n}</span>)}</div></div>}
              </div>
              <button type="button" className="tmx-b" disabled={busy} onClick={roll}><i className="ti ti-dice-5" aria-hidden />Roll</button>
              <button type="button" className="tmx-b face" disabled={busy} onClick={() => setPicking(true)}><i className="ti ti-mood-smile" aria-hidden />Avatar</button>
              <p className="tmx-msg" role="status">{msg}</p>
            </div>
            <div className="tmx-rh">
              <h2 id="tmx-t">{t.title}</h2>
              <p>{t.rules.length} rules. The ones with <i className="ti ti-pin-filled" aria-label="a pin" /> are real. <span className="tmx-cheer" /></p>
              <div ref={road} className={`tmx-road${t.ride ? "" : " thin"}`} aria-hidden><i />{t.ride && <><b>🏁</b><div className="tmx-ride"><span dangerouslySetInnerHTML={{ __html: RICK }} /></div></>}</div>
            </div>
            <div className="tmx-body">
              <div ref={rules} className="tmx-rules" tabIndex={0} aria-label="The rules" onScroll={progress}>
                {list}
                <div ref={end} className="tmx-end" tabIndex={-1}>
                  <h3>{t.end}</h3>
                  <ul>{d.lines.map((l) => <li key={l[0]}><i className={`ti ti-${l[0]}`} aria-hidden /><span>{l[1]}<b>{l[2]}</b>{l[3]}</span></li>)}</ul>
                  <div className="tmx-yn"><button type="button" className="tmx-yes" disabled={busy} onClick={() => void agree()}>{t.yes}</button><button type="button" className="tmx-no" disabled={busy} onPointerEnter={() => mood("gasp")} onPointerLeave={() => mood("")} onClick={reject}>{t.no}</button></div>
                </div>
              </div>
              <button ref={skipBtn} type="button" className="tmx-skip" onClick={() => skip()}><i className="ti ti-arrow-down" aria-hidden /> {t.skip}</button>
            </div>
          </div>
          {t.peek && <div className="tmx-hands" aria-hidden><i dangerouslySetInnerHTML={{ __html: HANDS }} /><i dangerouslySetInnerHTML={{ __html: HANDS }} /></div>}
          {t.peek && <div className="tmx-say" aria-hidden><span /></div>}
          <div className="tmx-stamp" aria-hidden>{t.stamp}</div>
          {step === "asking" && (
            <div className="tmx-ask" role="status">
              <i className="ti ti-map-pin" aria-hidden />
              {granted ? <><b>Share where you are with the owner?</b><p>You allowed it here before, so your browser won&apos;t ask again.</p></>
                : <><b>{real ? "Your browser is asking where you are" : "Here their browser asks where they are"}</b><p>{real ? "Allow or Block, you come in either way." : "This is a preview, so nothing is asked or saved."}</p></>}
              <div>{(granted || !real) && <button type="button" className="tmx-yes" onClick={() => { if (!real) after.current?.("shared"); else if (after.current) { const f = after.current; f("shared"); find(() => {}); } }}>{real ? "Share it" : "Allow"}</button>}
                <button type="button" className="tmx-no" onClick={() => { without.current = true; after.current?.("no"); }}>{real ? "Come in without it" : "Block"}</button></div>
            </div>
          )}
          {picking && (
            <div className="tmx-pick" role="dialog" aria-modal="true" aria-label="Pick a face">
              <header><h2>Pick a face</h2><button type="button" onClick={() => setAv(anyAv(cur.k))}>Surprise me</button><button type="button" className="done" autoFocus onClick={() => { setPicking(false); requestAnimationFrame(jump); }}>Done</button></header>
              <div className="tmx-cols">{Array.from({ length: AV_N }, (_, i) => <button key={i} type="button" aria-label={AV_COLORS[i]} aria-pressed={i === cur.c} style={{ background: avInk(i) }} onClick={() => setAv(`${cur.k}:${i}`)} />)}</div>
              <div className="tmx-grid">{AV_KEYS.map((k) => <button key={k} type="button" aria-label={k} title={k} aria-pressed={k === cur.k} onClick={() => setAv(`${k}:${cur.c}`)}><Face av={`${k}:${cur.c}`} /></button>)}</div>
            </div>
          )}
        </div></div>
      )}
      {step === "out" && (
        <div className="tmx-rej">
          <svg className="tmx-wire" viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden><path d="M0 10 Q250 150 500 60 T1000 20" fill="none" stroke="#1a1a1a" strokeWidth="4" vectorEffect="non-scaling-stroke" /></svg>
          <div className="tmx-bulbs" aria-hidden>{BULBS.map(([x, y]) => <i key={x} style={{ left: `${x}%`, top: `${y}cqh` }} />)}</div>
          <div className="tmx-shop">
            <div className="tmx-bubs" role="status"><div className="tmx-bub" hidden={!bub}>{bub}</div></div>
            <div className="tmx-sign">{fillNick(t.sign, d.nick)}</div>
            <div className="tmx-awn" aria-hidden>{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
            <div className="tmx-win">
              <div className="tmx-who" hidden={!sad} dangerouslySetInnerHTML={{ __html: heads.sad }} /><div className="tmx-who" hidden={sad} dangerouslySetInnerHTML={{ __html: heads.glad }} />
              <i className="tmx-tear" aria-hidden /><div className="tmx-tea" dangerouslySetInnerHTML={{ __html: TEA }} /><div className="tmx-night" />
              <div className="tmx-shut"><div className="tmx-note">{t.note}<small>{t.noteSmall}</small></div></div>
            </div>
            <div className="tmx-sill" aria-hidden /><div className="tmx-wall" aria-hidden />
          </div>
          <div className="tmx-street"><button id="tmx-back" type="button" onClick={comeBack}>{t.back}</button></div>
        </div>
      )}
      {step === "in" && hello && <div className="tmx-toast" role="status"><Face av={av} /><span>{copy || hello}</span>{real && !copy && <button type="button" onClick={async () => { setCopy("Making your PDF."); setCopy(await keepCopy()); }}>Keep my copy</button>}</div>}
      <div className="tmx-bits" aria-hidden />
    </div>
  );
}
