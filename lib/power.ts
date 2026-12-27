/**
 * Load-shedding mode (the owner said "go with all" on the Power Station preview, 2026-11-30, https://claude.ai/artifact/RjxkmnMMgCFJJeh6pHm3rr).
 * The Power Station page (/admin/power) cuts the power on the site: the main breaker (with a timer), zone levers by section, device and city,
 * a schedule, a surge, a generator and an IPS that keeps one section lit. Visitors in the dark pick a light (lantern, candle…), and their own
 * real power cuts (the charger stopping, the Wi-Fi dropping, the "Current gese" button) darken the site just for them.
 *
 * This is the switchboard's state. It lives in the `secrets` table (key `power`, lib/powerServer.ts), never in the settings document, because a
 * lever must reach visitors in seconds without rebuilding any page; visitors read it through /api/power. Nothing in it is private.
 * The same pure functions decide "is it dark?" on the server and in the visitor's browser.
 */

export const POWER_LIGHTS = [
  ["candle", "🕯️", "Candle"],
  ["lantern", "🏮", "Hurricane lantern"],
  ["kupi", "🪔", "Kupi bati"],
  ["torch", "🔦", "Phone torch"],
  ["charger", "💡", "Charger light"],
  ["match", "🔥", "Matchbox"],
  ["jar", "✨", "Firefly jar"],
] as const;
export type LightKey = (typeof POWER_LIGHTS)[number][0];
export const LIGHT_KEYS = POWER_LIGHTS.map(([k]) => k) as LightKey[];
export const lightOf = (k: string) => POWER_LIGHTS.find(([x]) => x === k) ?? POWER_LIGHTS[0];

/** Bangladesh's eight divisions, and everyone else */
export const POWER_CITIES = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh", "Abroad"] as const;
export type PowerCity = (typeof POWER_CITIES)[number];
export const POWER_TIMERS = [0, 15, 30, 60, 120] as const;
export const POWER_DAYS = ["Daily", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const POWER_REACTS = ["😩", "😂", "😱", "🥵", "❤️"] as const;

export type PowerSlot = { t: string; m: number; d: string };
export type PowerCfg = {
  /** the whole feature: off means nothing of it on the site at all */
  on: boolean;
  /** the main breaker: false = pulled down. `offUntil` is when the timer brings it back (0 = only by hand) */
  main: boolean; offAt: number; offUntil: number; timerMin: number;
  /** zone levers: what's switched OFF ("hero" counts as a section) */
  secOff: string[]; devOff: ("desk" | "phone")[]; cityOff: string[];
  gen: boolean;
  /** a section kept lit through any cut ("" = none) */
  ips: string;
  schedOn: boolean; sched: PowerSlot[];
  /** when the owner last pressed Surge (visitors flicker for 2 seconds if they hear about it in time) */
  surgeAt: number;
  /** the visitor's side */
  tray: LightKey[]; candleMin: number; matches: number;
  /** the light tray shows to visitors only when the owner allows it (off by default since 2026-11-30); off, they keep the first light */
  trayOn: boolean;
  others: boolean; charger: boolean; wifi: boolean; ase: "always" | "cuts" | "off"; mz: boolean; react: boolean;
  /** Mini Shourobh's lines, one per line (one is picked each time) */
  cutLines: string; backLines: string;
};

export const DEFAULT_POWER: PowerCfg = {
  on: true,
  main: true, offAt: 0, offUntil: 0, timerMin: 0,
  secOff: [], devOff: [], cityOff: [],
  gen: false, ips: "",
  schedOn: false, sched: [{ t: "21:00", m: 15, d: "Daily" }],
  surgeAt: 0,
  tray: [...LIGHT_KEYS], candleMin: 30, matches: 10, trayOn: false,
  others: true, charger: true, wifi: true, ase: "always", mz: true, react: true,
  cutLines: "Uh oh… current gelo? 🕯️\nArey! Load shedding again 😩\nWho turned off the lights?! 😱",
  backLines: "Current eshe gese! 🎉\nLights are back! 🙌",
};

const str = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.slice(0, max) : d);
const num = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d; };
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const list = (v: unknown, ok: (s: string) => boolean, max = 40) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok(x)))].slice(0, max) : []);

/** Everything the Power Station stores, cleaned on read and on save */
export function cleanPower(raw: unknown): PowerCfg {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, d = DEFAULT_POWER;
  const sched = Array.isArray(r.sched)
    ? r.sched.slice(0, 12).map((s) => {
        const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
        const t = /^\d{2}:\d{2}$/.test(String(o.t)) ? String(o.t) : "21:00";
        return { t, m: num(o.m, 1, 600, 15), d: (POWER_DAYS as readonly string[]).includes(String(o.d)) ? String(o.d) : "Daily" };
      })
    : d.sched;
  const tray = list(r.tray, (k) => (LIGHT_KEYS as string[]).includes(k)) as LightKey[];
  return {
    on: bool(r.on, d.on),
    main: bool(r.main, d.main), offAt: num(r.offAt, 0, 9e15, 0), offUntil: num(r.offUntil, 0, 9e15, 0),
    timerMin: (POWER_TIMERS as readonly number[]).includes(Number(r.timerMin)) ? Number(r.timerMin) : 0,
    secOff: list(r.secOff, (s) => /^[a-z0-9-]{1,60}$/.test(s)),
    devOff: list(r.devOff, (s) => s === "desk" || s === "phone") as ("desk" | "phone")[],
    cityOff: list(r.cityOff, (s) => (POWER_CITIES as readonly string[]).includes(s)),
    gen: bool(r.gen, d.gen), ips: /^[a-z0-9-]{0,60}$/.test(String(r.ips ?? "")) ? String(r.ips ?? "") : "",
    schedOn: bool(r.schedOn, d.schedOn), sched,
    surgeAt: num(r.surgeAt, 0, 9e15, 0),
    tray: tray.length ? tray : [...LIGHT_KEYS], candleMin: num(r.candleMin, 1, 240, d.candleMin), matches: num(r.matches, 1, 50, d.matches), trayOn: bool(r.trayOn, d.trayOn),
    others: bool(r.others, d.others), charger: bool(r.charger, d.charger), wifi: bool(r.wifi, d.wifi),
    ase: r.ase === "cuts" || r.ase === "off" || r.ase === "always" ? r.ase : d.ase,
    mz: bool(r.mz, d.mz), react: bool(r.react, d.react),
    cutLines: str(r.cutLines, 600, d.cutLines), backLines: str(r.backLines, 600, d.backLines),
  };
}

/** the main breaker is down (and its timer, if any, hasn't brought it back yet) */
export const mainOff = (c: PowerCfg, now: number) => !c.main && (!c.offUntil || now < c.offUntil);

const DAY3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Dhaka's clock: weekday (0 = Sunday) and minutes since midnight */
function dhaka(now: number) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now)).map((x) => [x.type, x.value]));
    return { day: Math.max(0, DAY3.indexOf(p.weekday)), min: (Number(p.hour) % 24) * 60 + Number(p.minute), sec: new Date(now).getUTCSeconds() };
  } catch {
    const d = new Date(now + 6 * 3600e3); // Dhaka is UTC+6 all year
    return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), sec: d.getUTCSeconds() };
  }
}
const slotMin = (s: PowerSlot) => { const [h, m] = s.t.split(":").map(Number); return h * 60 + m; };
const dayOk = (s: PowerSlot, day: number) => s.d === "Daily" || s.d === DAY3[day];

/** Is a scheduled cut on right now (Dhaka time), and until when? A slot may run past midnight into the next day. */
export function schedNow(c: PowerCfg, now: number): { on: boolean; until: number; label: string } {
  if (!c.schedOn) return { on: false, until: 0, label: "" };
  const { day, min, sec } = dhaka(now);
  for (const s of c.sched) {
    const st = slotMin(s);
    for (const back of [0, 1]) {
      const d = (day - back + 7) % 7, since = min + back * 1440 - st;
      if (dayOk(s, d) && since >= 0 && since < s.m) return { on: true, until: now + ((s.m - since) * 60 - sec) * 1000, label: s.t };
    }
  }
  return { on: false, until: 0, label: "" };
}
/** minutes until the next scheduled cut starts (Infinity if none) */
export function schedNext(c: PowerCfg, now: number) {
  if (!c.schedOn || !c.sched.length) return Infinity;
  const { day, min } = dhaka(now);
  let best = Infinity;
  for (const s of c.sched) for (let k = 0; k < 8; k++) {
    const wait = k * 1440 + slotMin(s) - min;
    if (wait > 0 && dayOk(s, (day + k) % 7)) { best = Math.min(best, wait); break; }
  }
  return best;
}

/** the whole site is dark for a visitor in this city on this device */
export const siteCut = (c: PowerCfg, now: number, city: string, dev: "desk" | "phone") =>
  c.on && (mainOff(c, now) || schedNow(c, now).on || c.devOff.includes(dev) || c.cityOff.includes(city));
/** anything at all is switched off on the switchboard */
export const anyCut = (c: PowerCfg, now: number) => c.on && (mainOff(c, now) || schedNow(c, now).on || c.devOff.length > 0 || c.cityOff.length > 0 || c.secOff.length > 0);

/** what's causing the cut, in words, for the log book and the status line */
export function causeOf(c: PowerCfg, now: number, names: Record<string, string> = {}) {
  const p: string[] = [];
  if (mainOff(c, now)) p.push(c.offUntil ? `Main breaker (timer ${c.timerMin >= 60 ? c.timerMin / 60 + " h" : c.timerMin + " min"})` : "Main breaker");
  const s = schedNow(c, now); if (s.on) p.push(`Schedule ${s.label}`);
  if (c.devOff.includes("desk")) p.push("Computers");
  if (c.devOff.includes("phone")) p.push("Phones");
  if (c.cityOff.length) p.push(c.cityOff.join(", "));
  if (c.secOff.length) p.push("Section: " + c.secOff.map((k) => names[k] || (k === "hero" ? "Hero" : k)).join(", "));
  return p.join(" + ");
}

/** a visitor's city from the host's location headers: the division in Bangladesh, otherwise Abroad. Nothing finer is ever kept. */
const BD_REGION: Record<string, PowerCity> = { A: "Barishal", B: "Chattogram", C: "Dhaka", D: "Khulna", E: "Rajshahi", F: "Rangpur", G: "Sylhet", H: "Mymensingh" };
const BD_CITY: [RegExp, PowerCity][] = [
  [/dhaka|dacca|narayan|gazipur|savar|tongi|tangail|faridpur|manikganj|munshiganj|narsingdi|kishoreganj|gopalganj|madaripur|rajbari|shariatpur/i, "Dhaka"],
  [/chitta|chatto|comilla|cumilla|cox|feni|noakhali|lakshmipur|chandpur|brahman|rangamati|bandarban|khagrachari/i, "Chattogram"],
  [/sylhet|moulvi|habiganj|sunamganj/i, "Sylhet"],
  [/rajshahi|bogra|bogura|pabna|natore|naogaon|sirajganj|joypurhat|nawabganj/i, "Rajshahi"],
  [/khulna|jessore|jashore|kushtia|satkhira|bagerhat|jhenaidah|magura|narail|chuadanga|meherpur/i, "Khulna"],
  [/barisal|barishal|patuakhali|bhola|pirojpur|jhalokati|barguna/i, "Barishal"],
  [/rangpur|dinajpur|kurigram|gaibandha|nilphamari|lalmonirhat|thakurgaon|panchagarh/i, "Rangpur"],
  [/mymensingh|jamalpur|netrokona|sherpur/i, "Mymensingh"],
];
export function cityFrom(country: string, region: string, city: string): PowerCity {
  if (!country) return "Dhaka"; // local testing has no location
  if (country.toUpperCase() !== "BD") return "Abroad";
  const r = region.toUpperCase().replace(/^BD-/, "");
  if (BD_REGION[r]) return BD_REGION[r];
  const c = (() => { try { return decodeURIComponent(city); } catch { return city; } })();
  for (const [re, name] of BD_CITY) if (re.test(c)) return name;
  return "Dhaka";
}

/** What /api/power tells a visitor */
export type PowerView = {
  on: boolean; cfg?: PowerCfg; now: number; city: PowerCity;
  /** other visitors in the dark right now (city and light only) */
  others: { city: string; light: string; name?: string; av?: string }[];
  /** how many visitors per city said "Current gese" in the last 30 minutes */
  reports: Record<string, number>;
};

export const linesOf = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
