// The Terms box (2026-12-27, the owner's plan): after the launch screen a visitor gets a pass (a funny name nobody else has, an avatar), a long and
// mostly silly list of rules, and Agree or Reject. What's shared by the site (components/site/TermsBox.tsx, TermsView.tsx), the server
// (lib/termsServer.ts) and the dashboard's page (/admin/terms). The words and switches are `settings.terms`, which browsers can see; who agreed is
// only in the table `agreements`, read through requireAdmin.
//
// Two things are kept true whatever is edited here: nothing is recorded about a visitor before they agree, and the lines above the buttons
// (termsLines) say what agreeing does. They aren't on the dashboard's page to edit, because the PDF record leans on them.
import type { MascotSettings } from "./mascot";

/** what a rule's emoji does as the rule scrolls in (the `m-` keyframes in app/terms.css), and its name on the dashboard */
export const RULE_MOVES = {
  pop: "Pops up", flip: "Flips over", spin: "Turns around", jump: "Jumps", shake: "Shakes", wave: "Waves", drop: "Drops in", drive: "Drives in", stuck: "Drives in, gets stuck",
  steam: "Steams", flash: "Flashes", sparkle: "Sparkles", vanish: "Leaves again",
} as const;
export type RuleMove = keyof typeof RULE_MOVES;
export type TermsRule = { id: string; /** part of the agreement; the others are jokes */ real: boolean; title: string; text: string; /** beside it, or "" for only its number */ emoji: string; move: RuleMove };
export type TermsSettings = {
  on: boolean;
  /** the box: its size in percent, how blurred the site behind it is, and the fun: rule emojis, Mini Shourobh peeking over it, the rickshaw */
  size: number; blur: number; emojis: boolean; peek: boolean; ride: boolean;
  /** goes up when a real rule changes (saveTerms), and everyone is asked again */ ver: number;
  /** ask the browser for the exact location after Agree */ loc: boolean;
  title: string; /** what the box says as they scroll, one per line, spread over the way down */ cheers: string;
  rules: TermsRule[];
  pass: string; stamp: string; skip: string; end: string; yes: string; no: string;
  /** the two halves of a funny name */ wordsA: string; wordsB: string;
  /** names nobody may take, and the answer to someone who tries */ boss: string; bossSay: string;
  hello: string; helloNo: string;
  /** the shop that closes when they reject */ sign: string; say1: string; say2: string; say3: string; say4: string; note: string; noteSmall: string; back: string; backSay: string;
};

const RULES: [number, string, string][] = [
  [1, "This is one person's website", "It belongs to Soleman Hossain, better known as Shourobh. It is not a bank, a shop or a government office. If you came to renew your passport, you are very lost."],
  [0, "Shoes are optional", "Slippers, lungi, full wedding dress. We can't see you, so please feel free."],
  [1, "We write down your visit", "Which pages you open, how long you stay, your device and your internet address. It goes in a private book that only the owner reads."],
  [0, "Messi is the GOAT", "By scrolling past this line you accept it as scientific fact. Ronaldo fans may still enter, quietly."],
  [1, "Your taps can be replayed", "The owner can watch where your pointer went and what you tapped, like cricket highlights but slower. Words you type and don't send are never recorded."],
  [0, "Tea first, questions later", "Any problem reported before tea will be treated as fiction."],
  [1, "Your browser will ask where you are", "This happens right after you agree. Press Allow, and the owner sees your exact spot on a map. Press Block, and you still get in. Other visitors never see your exact spot."],
  [0, "No running near the comments", "Someone slipped on a hot take last week. It was awful."],
  [1, "Your name and avatar come with you", "They show beside your reactions, comments, shares and chats. Choose ones you can live with."],
  [0, "Kacchi without aloo is a crime", "Nobody enforces this. Everybody feels it."],
  [1, "Comments go public at once", "The moment you post, everyone can read it. Everyone includes your mother."],
  [0, "Rule 12 is on leave", "It will be back on Sunday. Please behave as if it were here."],
  [1, "Messages go to the owner", "Only the owner reads them, and may pin a nice one on the public Wall for everyone to see."],
  [0, "Do not blame the Wi-Fi", "The Wi-Fi has feelings, and it was working fine until you said that."],
  [1, "Other visitors may spot you", "People on the same page can see your pointer moving, with your name and your city. Wave at them."],
  [0, "Lost time is not our problem", "You came for two minutes. It is now 2 a.m. We are not sorry."],
  [1, "Be nice", "No abuse, no hate, no spam. Break this one and you'll be blocked. We'll also be disappointed, which is worse."],
  [0, "Rule 19 is a liar", "Do not believe a word it says."],
  [0, "Rule 18 is telling the truth", "Think about it. Take your time."],
  [1, "Hands off the photos", "The photos, writing and design belong to the owner. Ask before you use them. Sharing a link is always welcome."],
  [0, "The traffic clause", "If this site loads faster than you can cross Farmgate, you must say wow. Out loud."],
  [1, "This browser remembers you", "Your name, avatar and choices are kept in it, so you won't have to do this again. Clear your browser and you're a stranger, with a brand new funny name."],
  [0, "The grandmother clause", "If your grandmother asks, you were studying."],
  [0, "No time travel", "Visits made in the past or the future must be reported to the front desk."],
  [1, "Your record stays until the owner deletes it", "That covers your visits and a copy of this agreement. Want yours gone? Ask through Connect, at the bottom of the site."],
  [0, "You look great today", "This one is legally binding."],
  [1, "The rules can change", "If a real one changes, this box comes back and asks you again."],
  [0, "The snack policy", "Crumbs in the keyboard remain the property of the keyboard."],
  [0, "Almost there", "Most people never see this line. You are already better than them. Don't tell them."],
  [0, "You read all of it", "We're as surprised as you are. There is no prize, only respect, and a small note to the owner."],
];

/** each starting rule's emoji and move, by its number. Only emojis Windows 10 can draw too */
const FUN: [string, RuleMove][] = [
  ["🏠", "pop"], ["🥿", "flip"], ["📝", "shake"], ["🐐", "jump"], ["🎬", "flip"], ["🍵", "steam"], ["📍", "drop"], ["🏃", "drive"], ["📛", "spin"], ["🥔", "jump"],
  ["📣", "shake"], ["🌴", "vanish"], ["💌", "drive"], ["📶", "flash"], ["👋", "wave"], ["⏰", "shake"], ["🤝", "shake"], ["🤥", "flip"], ["🧐", "spin"], ["📸", "flash"],
  ["🛺", "stuck"], ["🍪", "spin"], ["👵", "wave"], ["⏳", "flip"], ["📦", "drop"], ["😎", "sparkle"], ["🔄", "spin"], ["🍟", "drop"], ["🏁", "wave"], ["🏆", "vanish"],
];
const funOf = (id: string) => (/^r\d+$/.test(id) ? FUN[Number(id.slice(1)) - 1] : undefined);

export const TERMS_LIMITS = { size: [80, 120], blur: [0, 24] } as const;
export const DEFAULT_TERMS: TermsSettings = {
  on: true, ver: 1, loc: true, size: 100, blur: 12, emojis: true, peek: true, ride: true,
  title: "The very serious rules",
  cheers: "Scroll, if you dare.\nYou're actually reading?\nStill here. Impressive.\nYour thumb is strong.\nNobody gets this far.\nYou made it.",
  rules: RULES.map(([real, title, text], i) => ({ id: `r${i + 1}`, real: real === 1, title, text, emoji: FUN[i][0], move: FUN[i][1] })),
  pass: "Visitor pass", stamp: "Let in", skip: "Skip to the end", end: "So, are you coming in?", yes: "Agree and enter", no: "Reject",
  wordsA: "Pink Motor Jugger Kacchi Rickshaw Sleepy Tea Mango Turbo Disco Salty Golden Lazy Jolly Spicy Cosmic Foggy Bouncy Sneaky Dizzy Electric Fuchka Monsoon Metro Grumpy Velvet Thunder Banana Pixel Jhal Deshi Wobbly Chill Biryani Lungi",
  wordsB: "Bunny Moon Jack King Rocket Ilish Tiger Minister Samosa Pirate Wizard Penguin Toaster Noodle Cricket Boss Panda Drummer Falcon Goat Biscuit Comet Robot Detective Mishti Turtle Hero Cactus Ninja Captain Duck Sultan Pickle Dragon",
  boss: "soleman shourob", bossSay: "Nice try. That name belongs to the boss.",
  hello: "Welcome, {name}! Your spot is shared with the owner.", helloNo: "Welcome, {name}! No location, no problem.",
  sign: "{nick}'s place", say1: "Come in, come in!", say2: "Wait. You said no?", say3: "I made tea and everything.", say4: "Fine. I'll just stand here. In the dark.",
  note: "Closed, because you said no.", noteSmall: "The tea is getting cold.", back: "I changed my mind", backSay: "I knew it! Sit, the tea is still hot.",
};

/** the longest each may be */
export const TERMS_MAX = {
  title: 60, cheers: 400, pass: 24, stamp: 14, skip: 28, end: 50, yes: 28, no: 20, wordsA: 1500, wordsB: 1500, boss: 200, bossSay: 90, hello: 120, helloNo: 120,
  sign: 30, say1: 60, say2: 60, say3: 60, say4: 60, note: 50, noteSmall: 60, back: 34, backSay: 60,
} as const;
export const RULE_MAX = { title: 90, text: 420, n: 80 } as const;
/** a visitor's own name */
export const PASS_NAME = 24;

const line = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").slice(0, max);
const words = (v: unknown, max: number) => [...new Set(line(v, max).split(/[\s,]+/).map((w) => w.replace(/[^\p{L}\p{M}]/gu, "").slice(0, 14)).filter(Boolean))].map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

/** one emoji (or whatever single sign they pasted), never a word */
const emojiOf = (v: unknown) => { const s = line(v, 40).trim(); return s ? (typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)][0]?.segment ?? "" : [...s][0]).slice(0, 24) : ""; };

export function cleanTerms(raw: unknown): TermsSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, d = DEFAULT_TERMS, out: TermsSettings = { ...d };
  if (typeof o.on === "boolean") out.on = o.on;
  for (const k of ["loc", "emojis", "peek", "ride"] as const) if (typeof o[k] === "boolean") out[k] = o[k] as boolean;
  for (const k of ["size", "blur"] as const) if (Number.isFinite(o[k])) out[k] = Math.round(Math.min(TERMS_LIMITS[k][1], Math.max(TERMS_LIMITS[k][0], Number(o[k]))));
  if (Number.isInteger(o.ver) && Number(o.ver) > 0) out.ver = Math.min(99_999, Number(o.ver));
  for (const k of Object.keys(TERMS_MAX) as (keyof typeof TERMS_MAX)[]) {
    if (typeof o[k] !== "string") continue;
    const v = k === "cheers" ? (o[k] as string).split(/\r?\n/).map((l) => line(l, 80).trim()).filter(Boolean).slice(0, 12).join("\n") : k === "wordsA" || k === "wordsB" ? words(o[k], TERMS_MAX[k]) : line(o[k], TERMS_MAX[k]);
    // an empty box means the usual words; only the list of refused names may really be empty
    if (v.trim() || k === "boss") out[k] = v;
  }
  if (Array.isArray(o.rules)) {
    const seen = new Set<string>(), list: TermsRule[] = [];
    for (const x of o.rules.slice(0, RULE_MAX.n) as Partial<TermsRule>[]) {
      const title = line(x?.title, RULE_MAX.title).trim(), text = line(x?.text, RULE_MAX.text).trim();
      if (!title && !text) continue;
      let id = /^[a-z0-9]{1,14}$/.test(String(x.id)) ? String(x.id) : `r${list.length + 1}`;
      while (seen.has(id)) id = `${id.slice(0, 10)}${list.length}`;
      // rules saved before they had emojis get the starting ones
      const f = funOf(id), move = Object.hasOwn(RULE_MOVES, String(x.move)) ? (x.move as RuleMove) : f?.[1] ?? "pop";
      seen.add(id); list.push({ id, real: x.real === true, title, text, emoji: typeof x.emoji === "string" ? emojiOf(x.emoji) : f?.[0] ?? (x.real ? "📌" : "😄"), move });
    }
    if (list.length) out.rules = list;
  }
  return out;
}
/** what agreeing means: when this changes, everyone is asked again. Jokes, order and buttons don't count. */
export const termsSig = (t: TermsSettings) => JSON.stringify([t.loc, t.rules.filter((r) => r.real).map((r) => [r.title.trim(), r.text.trim()]).sort()]);

/** the lines above the buttons: [icon, before, in bold, after]. They follow what's really switched on (`log`: the visitor log and its exact location). */
export type TermsLine = [string, string, string, string];
export function termsLines(t: TermsSettings, log: { on: boolean; loc: boolean }): TermsLine[] {
  return [
    ...(log.on ? [["notebook", "If you agree, ", "your visit is recorded", " for the owner."] as TermsLine] : []),
    ...(log.on && log.loc && t.loc ? [["map-pin", "Your browser then ", "asks for your location", ". You can say no and still come in."] as TermsLine] : []),
    ["file-text", "A ", "copy of this agreement", " is kept, with your name and the time."],
  ];
}
export const lineSay = (l: TermsLine) => l.slice(1).join("");

// ---------- names ----------
const any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** PinkBunny10, MotorMoon23: `digits` grows when the shorter ones run out */
export function funnyName(t: Pick<TermsSettings, "wordsA" | "wordsB">, digits = 2): string {
  const a = any(t.wordsA.split(" ")), b = any(t.wordsB.split(" ")), n = 1 + Math.floor(Math.random() * (10 ** digits - 1));
  return `${a}${b}${String(n).padStart(2, "0")}`;
}
/** whether it could have come from funnyName, so a browser can't send just anything as its given name */
export const isFunny = (s: string, t: Pick<TermsSettings, "wordsA" | "wordsB">) => {
  const m = /^(\D+)\d{2,6}$/.exec(s), b = t.wordsB.split(" ");
  return !!m && t.wordsA.split(" ").some((x) => m[1].startsWith(x) && b.includes(m[1].slice(x.length)));
};
const plain = (s: string) => s.normalize("NFKD").toLowerCase().replace(/0/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a").replace(/[^\p{L}]/gu, "");
export const isBoss = (name: string, boss: string) => { const n = plain(name); return boss.split(/[\s,]+/).map(plain).some((w) => w.length > 2 && n.includes(w)); };

// ---------- what travels ----------
/** what the box needs, from /api/terms */
export type TermsData = {
  t: TermsSettings; lines: TermsLine[]; /** funny names nobody has, for the first one and Roll */ names: string[];
  /** someone asked again keeps their pass */ mine: { name: string; funny: string; av: string } | null; m: MascotSettings; nick: string;
};
/** a record of someone agreeing, exactly as it was at that moment; later edits to the rules never reach it */
export type AgreementData = {
  v: 1; /** the visitor's short code */ code: string; name: string; funny: string; av: string; at: string; tz: string; button: string;
  dev: string; ip: string; /** what the internet address suggests */ place: string; read: boolean; secs: number; ver: number;
  /** what stood above the buttons */ said: string[]; /** [number, 1 for real, title, text] */ rules: [number, 0 | 1, string, string][]; site: string; owner: string;
};
/** how the question about the location ended: allowed, refused, or allowed but not found; null while there's no answer */
export type AgreementLoc = { r: "shared" | "no" | "off"; at: string; town?: string } | null;
export type Agreement = { id: number; d: AgreementData; loc: AgreementLoc; hash: string; /** still exactly what was saved */ intact: boolean };
/** one line in the dashboard's list of agreements */
export type AgreementRow = { id: number; name: string; funny: string; av: string; at: string; read: boolean; secs: number; loc: string; ver: number };

export const fillName = (s: string, name: string) => s.replace(/\{name\}/gi, name);
export const fillNick = (s: string, nick: string) => s.replace(/\{nick\}/gi, nick);
