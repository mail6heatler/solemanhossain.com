// The visitor log (2026-12-27, the owner's ask): what's shared by the recorder on the site, the server and the dashboard's box on the
// Overview. Switches and words are `settings.ops.vlog` (they can reach browsers); who visited is only in the tables `visitors`, `visits`,
// `visit_steps`, `vlinks` and `visit_replays`, read through requireAdmin (lib/visitsServer.ts). Nothing is deleted unless the owner does it.

export type VlogSettings = {
  /** the main switch: off records nothing (what's already there stays) */
  on: boolean;
  ip: boolean; device: boolean; loc: boolean; replay: boolean; links: boolean;
  alerts: boolean; /** also a message for every new visitor */ alertNew: boolean;
  names: boolean; time: boolean; charts: boolean; clicks: boolean; merge: boolean; find: boolean;
  /** the box on the Overview */ box: boolean;
  /** the footer's line, shown whenever the log is on */ note: string;
  /** the words on the footer's location button */ locBtn: string;
};
export const DEFAULT_VLOG: VlogSettings = {
  on: true, ip: true, device: true, loc: true, replay: true, links: true, alerts: true, alertNew: false, names: true, time: true, charts: true,
  clicks: true, merge: true, find: true, box: true,
  note: "This site records visits, including scrolling and taps.", locBtn: "Share my location with Shourobh",
};
export const VLOG_MAX = { note: 140, locBtn: 50, name: 40, text: 2000 } as const;

export function cleanVlog(raw: unknown): VlogSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_VLOG };
  for (const k of Object.keys(DEFAULT_VLOG) as (keyof VlogSettings)[]) {
    if (k === "note" || k === "locBtn") { const s = typeof o[k] === "string" ? (o[k] as string).replace(/\s+/g, " ").slice(0, VLOG_MAX[k]) : ""; if (s.trim()) out[k] = s; }
    else if (typeof o[k] === "boolean") (out as Record<string, unknown>)[k] = o[k];
  }
  return out;
}

export type VDevice = { type: "phone" | "tablet" | "pc" | ""; model: string; code: string; os: string; br: string; scr: string; lang: string };
export const NO_DEVICE: VDevice = { type: "", model: "", code: "", os: "", br: "", scr: "", lang: "" };
/** s a section, o an entry opened, r a reaction or vote, c something written, h shared, d the résumé, l a link, g the exact location */
export type VKind = "s" | "o" | "r" | "c" | "h" | "d" | "l" | "g";
export type VStep = { kind: VKind; label: string; icon: string; at: string; secs: number; /** its section, for the time per section */ sec: string };
export type VVisit = { id: string; at: string; secs: number; src: string; ip: string; place: string; sure: VSure; dev: string; now: boolean; rep: boolean; steps: VStep[] };
/** how the place is known: they shared their exact spot, someone on the same internet connection did, or it's only what the connection suggests */
export type VSure = "shared" | "likely" | "guess";
export type VRow = {
  id: string; name: string; /** the funny name the Terms box gave them, and their avatar (lib/avatars.ts); empty for visitors from before it */ funny: string; av: string;
  /** their agreement: when, whether they scrolled through the rules or skipped, and how the question about their location ended */ ag: { id: number; at: string; read: boolean; secs: number; loc: "shared" | "no" | "off" | "" } | null;
  star: boolean; me: boolean; device: VDevice; city: string; country: string; ip: string; sure: VSure;
  n: number; secs: number; first: string; last: string; now: boolean; here: string; src: string;
  r: number; c: number; d: number; loc: boolean; rep: boolean;
};
export type VFull = VRow & {
  note: string; ownName: string; typedName: string; spot: { lat: number; lng: number; acc: number; at: string } | null; visits: VVisit[]; more: number;
  /** other browsers joined into this one */ joined: { id: string; label: string }[];
};
export type VBox = { now: number; total: number; rows: VRow[] };
export type VFilter = "all" | "now" | "star" | "new" | "back" | "phone" | "pc" | "loc" | "noloc" | "read" | "me";
export type VList = { rows: VRow[]; total: number; now: number; counts: Record<VFilter, number>; /** how many pressed Reject in the Terms box */ no: number };

/** a stretch of a light replay, as the recorder sends it (components/site/visitReplay.ts): the screen's size, the keys its samples point at, and the samples */
export type VChunk = { n: number; w: number; h: number; k: string[]; e: number[][] };
/** a visit to play back: a page after another, each at the size of the visitor's screen */
export type VPlay = { at: string; touch: boolean; pages: { page: string; w: number; h: number; keys: string[]; ev: number[][] }[] };
/** the Charts page, over the chosen days; `left` counts the visits whose last place was this section, out of `ended` */
export type VCharts = {
  visits: number; people: number; stay: number; ended: number; hours: number[]; /** from Sunday */ days: number[];
  sections: { name: string; avg: number; n: number; left: number }[];
  from: { name: string; n: number }[]; devices: { name: string; n: number }[]; places: { name: string; n: number }[]; clicks: { name: string; n: number }[];
};
export type VLinks = {
  links: { slug: string; name: string; place: string; n: number; people: number; last: string; who: { id: string; name: string }[] }[];
  /** where a new link can open, besides the homepage's top */ places: { slug: string; label: string }[];
};
/** someone who could be the same person: `same` says why */
export type VAlike = { id: string; name: string; device: VDevice; city: string; country: string; last: string; same: string };

export const shortId = (id: string) => `#${id.slice(0, 4).toUpperCase()}`;
export const whoIs = (v: { id: string; name: string }) => v.name || shortId(v.id);
/** a source inside a sentence: “came from a direct link” */
export const srcSay = (s: string) => (s === "Direct link" ? "a direct link" : s || "somewhere unknown");
/** a source at the start of a line: “your link for Rafi” gets its capital, “iPhone” would lose its own */
export const srcCap = (s: string) => (s.startsWith("your ") ? `Y${s.slice(1)}` : s);
export const placeOf = (v: { city: string; country: string }) => v.city || v.country || "";
export function dur(n: number) {
  const s = Math.round(n);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}
export const clockIn = (iso: string, tz: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
const dayKey = (d: Date, tz: string) => d.toLocaleDateString("en-CA", { timeZone: tz });
export function dayIn(iso: string, tz: string) {
  const d = new Date(iso), k = dayKey(d, tz), now = new Date();
  if (k === dayKey(now, tz)) return "Today";
  if (k === dayKey(new Date(now.getTime() - 86400_000), tz)) return "Yesterday";
  return d.toLocaleDateString("en-GB", { timeZone: tz, day: "numeric", month: "short", ...(k.slice(0, 4) !== dayKey(now, tz).slice(0, 4) ? { year: "numeric" } : {}) });
}

// ---------- which device ----------
/** Samsung's codes whose first two digits aren't the whole name */
const SAM_A: Record<string, string> = {
  A022: "A02", A025: "A02s", A035: "A03", A037: "A03s", A032: "A03 Core", A042: "A04e", A045: "A04", A047: "A04s", A055: "A05", A057: "A05s", A105: "A10", A107: "A10s",
  A205: "A20", A207: "A20s", A217: "A21s", A305: "A30", A307: "A30s", A505: "A50", A507: "A50s", A705: "A70", A707: "A70s",
};
const SAM_S: Record<string, string> = {
  G970: "S10e", G973: "S10", G975: "S10+", G980: "S20", G981: "S20", G985: "S20+", G986: "S20+", G988: "S20 Ultra", G780: "S20 FE", G781: "S20 FE",
  G991: "S21", G996: "S21+", G998: "S21 Ultra", G990: "S21 FE", S901: "S22", S906: "S22+", S908: "S22 Ultra", S911: "S23", S916: "S23+", S918: "S23 Ultra", S711: "S23 FE",
  S921: "S24", S926: "S24+", S928: "S24 Ultra", S721: "S24 FE", S931: "S25", S936: "S25+", S937: "S25 Edge", S938: "S25 Ultra", S731: "S25 FE",
  N970: "Note 10", N975: "Note 10+", N980: "Note 20", N981: "Note 20", N985: "Note 20 Ultra", N986: "Note 20 Ultra", N770: "Note 10 Lite",
  F711: "Z Flip3", F721: "Z Flip4", F731: "Z Flip5", F741: "Z Flip6", F926: "Z Fold3", F936: "Z Fold4", F946: "Z Fold5", F956: "Z Fold6",
};
/** iPhones only tell their model inside Facebook's and Messenger's own browsers */
const IPHONE: Record<string, string> = {
  "10,1": "8", "10,4": "8", "10,2": "8 Plus", "10,5": "8 Plus", "10,3": "X", "10,6": "X", "11,8": "XR", "11,2": "XS", "11,4": "XS Max", "11,6": "XS Max",
  "12,1": "11", "12,3": "11 Pro", "12,5": "11 Pro Max", "12,8": "SE (2020)", "13,1": "12 mini", "13,2": "12", "13,3": "12 Pro", "13,4": "12 Pro Max",
  "14,4": "13 mini", "14,5": "13", "14,2": "13 Pro", "14,3": "13 Pro Max", "14,6": "SE (2022)", "14,7": "14", "14,8": "14 Plus", "15,2": "14 Pro", "15,3": "14 Pro Max",
  "15,4": "15", "15,5": "15 Plus", "16,1": "15 Pro", "16,2": "15 Pro Max", "17,1": "16 Pro", "17,2": "16 Pro Max", "17,3": "16", "17,4": "16 Plus", "17,5": "16e",
};
/** a name for what the phone calls itself; the code is always shown beside it, so nothing is lost when only the maker is known */
export function modelName(code: string): string {
  const c = code.trim();
  if (!c || c === "K") return "";
  const sm = /^SM-([A-Z])(\d{3})/i.exec(c);
  if (sm) {
    const k = sm[1].toUpperCase() + sm[2];
    if (SAM_S[k]) return `Samsung Galaxy ${SAM_S[k]}`;
    if (sm[1] === "A") return `Samsung Galaxy ${SAM_A[k] ?? `A${sm[2].slice(0, 2)}`}`;
    if (sm[1] === "M") return `Samsung Galaxy M${sm[2].slice(0, 2)}`;
    if (sm[1] === "E") return `Samsung Galaxy F${sm[2].slice(0, 2)}`;
    if (sm[1] === "X" || sm[1] === "T" || sm[1] === "P") return "Samsung Galaxy Tab";
    return "Samsung phone";
  }
  if (/^23129RA/i.test(c)) return "Xiaomi Redmi Note 13";
  if (/^(redmi|mi |poco|xiaomi)/i.test(c)) return /^xiaomi/i.test(c) ? c : `Xiaomi ${c}`;
  if (/^(M2\d{3}|2\d{6,}|2\d{3,}[A-Z])/i.test(c)) return "Xiaomi phone";
  if (/^RMX\d/i.test(c)) return "realme phone";
  if (/^CPH\d/i.test(c)) return "OPPO or OnePlus phone";
  if (/^V\d{4}/.test(c) || /^vivo/i.test(c)) return "vivo phone";
  if (/^I2\d{3}$/.test(c)) return "iQOO phone";
  if (/^(KB|LE|IN|NE|HD|GM|AC|DN|IV|EB|BE)2\d{3}$/.test(c)) return "OnePlus phone";
  if (/^pixel/i.test(c)) return `Google ${c}`;
  if (/^moto/i.test(c) || /^XT\d{4}/.test(c)) return /^XT/.test(c) ? "Motorola phone" : `Motorola ${c}`;
  if (/^(ELE|VOG|ANE|MAR|LYA|EML|CLT|JNY|YAL|STK|POT|DUB|AMN|MED)-/.test(c)) return "Huawei phone";
  return c; // Infinix X6525, TECNO KI5k, itel A665L, Nokia G21… already say their name
}

type Raw = { ua: string; model?: string; plat?: string; platver?: string; w?: number; h?: number; langs?: string[]; touch?: number };
export function readDevice(r: Raw): VDevice {
  const ua = r.ua, model = (r.model ?? "").slice(0, 60);
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && (r.touch ?? 0) > 1), iphone = /iPhone|iPod/.test(ua), android = /Android/.test(ua);
  let type: VDevice["type"] = iphone ? "phone" : ipad ? "tablet" : android ? (/Mobile/.test(ua) ? "phone" : "tablet") : "pc";
  let name = "", code = "", os = "";
  const ver = (re: RegExp) => (re.exec(ua)?.[1] ?? "").replace(/_/g, ".");
  if (iphone || ipad) {
    const dv = /FBDV\/(iPhone|iPad)([\d,]+)/.exec(ua);
    name = iphone ? (dv && IPHONE[dv[2]] ? `iPhone ${IPHONE[dv[2]]}` : "iPhone") : "iPad";
    code = dv ? `${dv[1]}${dv[2]}` : "";
    const v = ver(/OS (\d+(?:_\d+)?)/);
    os = `${iphone ? "iOS" : "iPadOS"}${v ? ` ${v}` : ""}`;
  } else if (android) {
    code = model || (/Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build|\)|;)/i.exec(ua)?.[1] ?? "").trim();
    if (code === "K") code = "";
    name = modelName(code) || (type === "tablet" ? "Android tablet" : "Android phone");
    if (/Tab|^SM-[XTP]/i.test(code)) type = "tablet";
    const v = (r.platver ?? "").split(".")[0] || ver(/Android (\d+)/);
    os = `Android${v && v !== "0" ? ` ${v}` : ""}`;
    if (!model && !code) os = "Android"; // a browser that hides the model hides the version too
  } else if (/CrOS/.test(ua)) { name = "Chromebook"; os = "ChromeOS"; }
  else if (/Windows/.test(ua)) { name = "Windows PC"; os = r.platver ? `Windows ${Number(r.platver.split(".")[0]) >= 13 ? "11" : "10"}` : "Windows"; }
  else if (/Macintosh/.test(ua)) { name = "Mac"; os = `macOS${r.platver ? ` ${r.platver.split(".")[0]}` : ""}`; }
  else if (/Linux/.test(ua)) { name = "Linux computer"; os = "Linux"; }
  else { name = "Unknown device"; type = ""; }
  const w = Math.round(r.w ?? 0), h = Math.round(r.h ?? 0);
  const names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "language" }) : null;
  const lang = [...new Set((r.langs ?? []).slice(0, 4).map((l) => { try { return names?.of(l.split("-")[0]) ?? l; } catch { return ""; } }).filter(Boolean))].slice(0, 3).join(", ");
  return { type, model: name, code: code && code !== name ? code : "", os, br: browserOf(ua), scr: w > 0 && h > 0 && w < 20000 && h < 20000 ? `${w} × ${h}` : "", lang };
}
export function browserOf(ua: string) {
  if (/Messenger|Orca-Android|MessengerForiOS/i.test(ua)) return "Messenger";
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return "Facebook app";
  if (/Instagram/.test(ua)) return "Instagram app";
  if (/LinkedInApp/.test(ua)) return "LinkedIn app";
  if (/WhatsApp/.test(ua)) return "WhatsApp";
  if (/TikTok|musical_ly|Bytedance/i.test(ua)) return "TikTok app";
  if (/Edg(A|iOS)?\//.test(ua)) return "Edge";
  if (/OPR\/|Opera|OPT\//.test(ua)) return "Opera";
  if (/SamsungBrowser/.test(ua)) return "Samsung Internet";
  if (/Firefox\/|FxiOS/.test(ua)) return "Firefox";
  if (/UCBrowser/.test(ua)) return "UC Browser";
  if (/MiuiBrowser/.test(ua)) return "Mi Browser";
  if (/HeyTapBrowser/.test(ua)) return "OPPO Browser";
  if (/VivoBrowser/.test(ua)) return "vivo Browser";
  if (/Chrome\/|CriOS/.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Another browser";
}

// ---------- which town a shared location is in ----------
/** Bangladesh's towns, each with a point or a few (a big city has its edges too): the nearest one names a shared location, with nobody else asked */
const TOWNS: [string, ...number[]][] = [
  ["Dhaka", 23.75, 90.39, 23.865, 90.4, 23.71, 90.43, 23.81, 90.36], ["Savar", 23.858, 90.267], ["Gazipur", 23.999, 90.42, 23.905, 90.405], ["Narayanganj", 23.62, 90.5],
  ["Narsingdi", 23.92, 90.72], ["Munshiganj", 23.545, 90.53], ["Manikganj", 23.865, 90.005], ["Tangail", 24.25, 89.92], ["Kishoreganj", 24.445, 90.78], ["Faridpur", 23.605, 89.84],
  ["Rajbari", 23.757, 89.645], ["Gopalganj", 23.005, 89.83], ["Madaripur", 23.165, 90.19], ["Shariatpur", 23.21, 90.35], ["Mymensingh", 24.755, 90.405], ["Jamalpur", 24.92, 89.945],
  ["Sherpur", 25.02, 90.015], ["Netrokona", 24.88, 90.73], ["Chattogram", 22.345, 91.82, 22.24, 91.8], ["Cox's Bazar", 21.44, 91.98], ["Teknaf", 20.865, 92.3], ["Cumilla", 23.46, 91.185],
  ["Feni", 23.015, 91.397], ["Noakhali", 22.83, 91.1], ["Lakshmipur", 22.945, 90.83], ["Chandpur", 23.23, 90.655], ["Brahmanbaria", 23.96, 91.11], ["Rangamati", 22.65, 92.175],
  ["Kaptai", 22.5, 92.22], ["Bandarban", 22.195, 92.22], ["Khagrachhari", 23.11, 91.985], ["Sajek", 23.38, 92.29], ["Sylhet", 24.895, 91.87], ["Moulvibazar", 24.48, 91.775],
  ["Sreemangal", 24.31, 91.73], ["Habiganj", 24.375, 91.415], ["Sunamganj", 25.065, 91.395], ["Rajshahi", 24.37, 88.6], ["Natore", 24.42, 88.985], ["Naogaon", 24.805, 88.94],
  ["Chapainawabganj", 24.595, 88.275], ["Pabna", 24.005, 89.245], ["Sirajganj", 24.455, 89.705], ["Bogura", 24.85, 89.37], ["Joypurhat", 25.1, 89.025], ["Rangpur", 25.745, 89.25],
  ["Dinajpur", 25.63, 88.635], ["Thakurgaon", 26.03, 88.465], ["Panchagarh", 26.335, 88.555], ["Nilphamari", 25.93, 88.855], ["Lalmonirhat", 25.915, 89.45], ["Kurigram", 25.805, 89.635],
  ["Gaibandha", 25.33, 89.54], ["Khulna", 22.815, 89.565], ["Jessore", 23.165, 89.21], ["Satkhira", 22.715, 89.07], ["Bagerhat", 22.655, 89.785], ["Narail", 23.165, 89.5],
  ["Magura", 23.485, 89.42], ["Jhenaidah", 23.545, 89.175], ["Kushtia", 23.9, 89.12], ["Chuadanga", 23.64, 88.85], ["Meherpur", 23.765, 88.635], ["Barishal", 22.7, 90.37],
  ["Patuakhali", 22.355, 90.33], ["Kuakata", 21.82, 90.12], ["Bhola", 22.685, 90.645], ["Pirojpur", 22.58, 89.975], ["Jhalokathi", 22.64, 90.2], ["Barguna", 22.155, 90.12],
];
/** the nearest town within 45 km, or "" (at sea, or abroad) */
export function nearTown(lat: number, lng: number) {
  let best = 45, name = "";
  for (const [n, ...p] of TOWNS) for (let i = 0; i < p.length; i += 2) {
    const km = Math.hypot((lat - p[i]) * 111, (lng - p[i + 1]) * 111 * Math.cos((lat * Math.PI) / 180));
    if (km < best) { best = km; name = n; }
  }
  return name;
}

// ---------- where they came from ----------
const SOURCES: [RegExp, string][] = [
  [/(^|\.)(facebook|fb)\.com$|^com\.facebook\.(katana|lite)$/, "Facebook"], [/(^|\.)messenger\.com$|^com\.facebook\.(orca|mlite)$|^m\.me$/, "Messenger"], [/(^|\.)instagram\.com$|^com\.instagram/, "Instagram"],
  [/(^|\.)google\.|^com\.google\.android\.(googlequicksearchbox|gm)$/, "Google"], [/(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin/, "LinkedIn"], [/whatsapp/, "WhatsApp"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"], [/^t\.co$|(^|\.)(x|twitter)\.com$/, "X"], [/(^|\.)github\.(com|io)$/, "GitHub"], [/(^|\.)bing\.com$/, "Bing"], [/duckduckgo/, "DuckDuckGo"],
  [/(^|\.)(t\.me|telegram\.(org|me))$|^org\.telegram/, "Telegram"], [/(^|\.)reddit\.com$/, "Reddit"], [/(^|\.)tiktok\.com$/, "TikTok"], [/(^|\.)yahoo\./, "Yahoo"], [/(^|\.)(chatgpt\.com|openai\.com)$/, "ChatGPT"], [/(^|\.)claude\.ai$/, "Claude"],
];
/** `ref` is the page they came from, `q` the address's own marks (fbclid, gclid, utm_source); an app's own browser says which app it is */
export function sourceOf(ref: string, q: string, ua: string, ownHost: string) {
  let host = "";
  try { host = new URL(ref).hostname.toLowerCase().replace(/^www\./, ""); } catch { /* no page before this one */ }
  if (host && host !== ownHost.replace(/^www\./, "")) return SOURCES.find(([re]) => re.test(host))?.[1] ?? host.slice(0, 60);
  const p = new URLSearchParams(q);
  const utm = (p.get("utm_source") ?? "").replace(/[^\w .-]/g, "").trim().slice(0, 30);
  if (utm) return SOURCES.find(([re]) => re.test(`${utm.toLowerCase()}.com`))?.[1] ?? utm;
  if (p.has("igsh") || p.has("igshid")) return "Instagram";
  if (p.has("gclid")) return "Google";
  const app = browserOf(ua);
  if (app === "Messenger" || app === "WhatsApp") return app;
  if (/ app$/.test(app)) return app.replace(/ app$/, "");
  if (p.has("fbclid")) return "Facebook";
  return "Direct link";
}
