/**
 * Each section's collection of card templates, for what the designs already there don't fit (2026-12-31, the owner: "each section will have their own template
 * collection for them and highly editing options"). Life was the first, Me the second; the next sections get a list of their own here, a drawing per template in a file
 * like components/site/tplLife.tsx or tplMe.tsx, and its movement in tplEngine.ts. Everything else is shared: the card itself (TplCard.tsx), the dressing (lib/cardDress.ts), the
 * list of things on a card (`items.card.rows`), the shelf of pictures behind Add card and Change design (components/admin/studio/Shelf.tsx).
 *
 * The designs from before are "Heritage" (a crown in the dashboard, never on the site): they stay exactly as they are, and take colours, lettering and
 * movement off. A template is only ever chosen by hand, stored where the section keeps its look (`items.scrap.look` for Life, `items.card.look` for Me).
 */
import { cleanDress, type Colours, type Dress, type DressFont, type DressLayout, type DressMat } from "./cardDress";
import { cleanPartSizes } from "./partSize";
import { cleanMore, type MoreKey, type ProjectField, type ProjectMore } from "./projectCard";

/** One thing on a card: a dish, a friend, a month. The first goes with the first picture, the second with the second. */
export type Row = { t: string; s: string };
export const ROWS_MAX = 24;
export function cleanRows(raw: unknown): Row[] {
  if (!Array.isArray(raw)) return [];
  const w = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
  return raw.slice(0, ROWS_MAX).map((r) => ({ t: w((r as Row)?.t, 40), s: w((r as Row)?.s, 70) })).filter((r) => r.t || r.s);
}

export type Template = {
  name: string; /** what it's good for, under its picture on the shelf */ good: string; hint: string;
  c: Colours; font: DressFont; mat: DressMat; lay: DressLayout;
  /** what its list holds, as the editor names it, and examples for the empty boxes (never shown on the site) */
  rows: { many: string; one: string; t: string; s: string; eg: readonly Row[] };
  press: string; label: { label: string; ph: string; max: number; hint?: string; /** what stands there when it's empty; without it, its date */ from?: "place" | "sub" };
  /** which older page its own page is drawn as (the full view and its editing stay the same) */ page: "diary" | "snaps" | "manual" | "sign" | "story" | "fact" | "plain";
};

export const LIFE_TEMPLATES = {
  tiffin: {
    name: "Tiffin carrier", good: "Food, home cooking, office lunch",
    hint: "A tiffin carrier on a gamcha. Each tier is a dish: press the button, or a tier, and it slides open with its picture.",
    c: { bg: "#ece4d3", obj: "#b9c1c9", trim: "#b3261e", text: "#22190f", btn: "#8f1d17" }, font: "slab", mat: "metal", lay: "photo",
    rows: { many: "Dishes", one: "dish", t: "Dish", s: "A few words about it", eg: [{ t: "Kacchi", s: "Every Eid, no debate" }, { t: "Shutki bhorta", s: "Too hot for guests" }, { t: "Dal", s: "Goes with everything" }, { t: "Mutton rezala", s: "Fridays only" }] },
    press: "Open next", label: { label: "Engraved on the lid", ph: "Its Place", max: 16, from: "place" }, page: "diary",
  },
  carrom: {
    name: "Carrom board", good: "Friends, adda, a team, a hostel room",
    hint: "A carrom board with a piece for each friend. Press Strike, or a piece, and the striker sends it into a pocket and brings that friend's picture.",
    c: { bg: "#2a1a10", obj: "#7a4520", trim: "#c22a1e", text: "#fbeed8", btn: "#d9a441" }, font: "poster", mat: "wood", lay: "photo",
    rows: { many: "Friends", one: "friend", t: "Name", s: "What they're known for", eg: [{ t: "Rafi", s: "Always the last to arrive" }, { t: "Tanvir", s: "Never pays for cha" }, { t: "Sakib", s: "Has a plan, always" }, { t: "Nayeem", s: "Asleep since 2019" }, { t: "Fahim", s: "Goalkeeper, by force" }] },
    press: "Strike", label: { label: "Painted on the board", ph: "Its Date", max: 20 }, page: "snaps",
  },
  ricksha: {
    name: "Rickshaw art", good: "City life, streets, the journey home",
    hint: "The painted tin on the back of a rickshaw. Each press rings the bell: the wheels turn, and the next picture and painted words roll in.",
    c: { bg: "#0f5a6b", obj: "#cf2318", trim: "#f7c600", text: "#fff6dc", btn: "#f7c600" }, font: "sign", mat: "metal", lay: "photo",
    rows: { many: "Painted words", one: "line", t: "Painted words", s: "Smaller words under them", eg: [{ t: "Dhaka", s: "No horn please" }, { t: "Mirpur 10", s: "40 taka, not one less" }, { t: "Old Dhaka", s: "Hold on tight" }] },
    press: "Ring the bell", label: { label: "Plate at the top", ph: "Its Place", max: 18, from: "place" }, page: "snaps",
  },
  almanac: {
    name: "Tear-off calendar", good: "A year, a month, days that count",
    hint: "A wall calendar with its picture on top and a pad of days under it. Each press tears a page off: the next date and the next picture.",
    c: { bg: "#3d4a3a", obj: "#e9dfc6", trim: "#b3261e", text: "#f6f1e1", btn: "#e9b949" }, font: "slab", mat: "paper", lay: "photo",
    rows: { many: "Dates", one: "date", t: "Day, month or year", s: "What happened", eg: [{ t: "14 April", s: "Panta ilish on the roof" }, { t: "June", s: "Exams, then rain" }, { t: "16 Dec", s: "Flag on every rickshaw" }, { t: "31 Dec", s: "Rooftop, no plan" }] },
    press: "Tear a page", label: { label: "Printed across the pad", ph: "Its Date", max: 22 }, page: "diary",
  },
  slides: {
    name: "Slide viewer", good: "Childhood, old photos, the family album",
    hint: "An old slide viewer. Each press pulls the lever, the reel turns and the next slide drops in, with its note written on the frame.",
    c: { bg: "#17233a", obj: "#c42b20", trim: "#f1c40f", text: "#f3efe2", btn: "#c42b20" }, font: "marker", mat: "plastic", lay: "photo",
    rows: { many: "Slides", one: "slide", t: "Written on the slide", s: "And a small line", eg: [{ t: "Nanabari, 2004", s: "First time in a boat" }, { t: "Class two", s: "Front row, left" }, { t: "New bicycle", s: "Lasted a week" }] },
    press: "Next slide", label: { label: "Name on the viewer", ph: "Its Date", max: 16 }, page: "snaps",
  },
  lights: {
    name: "Event lights", good: "Weddings, Eid, a concert, a big night",
    hint: "A lit-up gate at night with a sign over it. Each press runs the lights: they go out, race around the gate and come back on with the next event.",
    c: { bg: "#120d1c", obj: "#3a2350", trim: "#ffc53d", text: "#fff4dc", btn: "#ffc53d" }, font: "sign", mat: "neon", lay: "photo",
    rows: { many: "Events", one: "event", t: "On the sign", s: "A small line", eg: [{ t: "Holud", s: "Thursday, the rooftop" }, { t: "Biye", s: "Friday, 800 guests" }, { t: "Bou bhat", s: "Sunday, everyone asleep" }] },
    press: "Run the lights", label: { label: "Sign when the list is empty", ph: "Its Date", max: 22 }, page: "snaps",
  },
} as const satisfies Record<string, Template>;
export type LifeTemplate = keyof typeof LIFE_TEMPLATES;

export const ME_TEMPLATES = {
  parrot: {
    name: "Fortune parrot", good: "Advice, sayings, odd facts, superstitions",
    hint: "A fortune-teller's green parrot and its row of envelopes. Each press sends it to one: it pulls it out, and your next words and picture are inside.",
    c: { bg: "#9c3a20", obj: "#d8a043", trim: "#f6ead0", text: "#fff2dc", btn: "#f4c544" }, font: "slab", mat: "wood", lay: "photo",
    rows: { many: "Envelopes", one: "envelope", t: "What it says", s: "And a small line under it", eg: [{ t: "Reply tomorrow", s: "Nothing good is sent at 3 am" }, { t: "Drink the cha first", s: "Then decide" }, { t: "Today is a kacchi day", s: "The parrot has spoken" }, { t: "Close ten tabs", s: "Any ten" }] },
    press: "Ask the parrot", label: { label: "Painted on the box", ph: "Its Subsection", max: 24, from: "sub" }, page: "fact",
  },
  mixer: {
    name: "Mixing desk", good: "What you're made of: tastes, skills, moods",
    hint: "A mixing desk with a slider for each thing you're made of. Press Next, or a slider: it jumps and settles at its level.",
    c: { bg: "#15181e", obj: "#39414e", trim: "#3ddc84", text: "#eef3f8", btn: "#3ddc84" }, font: "digital", mat: "plastic", lay: "photo",
    rows: { many: "Sliders", one: "slider", t: "What it is", s: "Its level, 0 to 100", eg: [{ t: "Tea", s: "95" }, { t: "Sleep", s: "20" }, { t: "Football", s: "88" }, { t: "Patience", s: "45" }, { t: "Excel", s: "90" }, { t: "Small talk", s: "12" }] },
    press: "Next slider", label: { label: "Name on the desk", ph: "Its Subsection", max: 20, from: "sub" }, page: "manual",
  },
  clock: {
    name: "Wall clock", good: "Your day, a routine, the hours that are yours",
    hint: "A wall clock. Each press turns its hands to the next hour of your day, with what happens then and its picture.",
    c: { bg: "#cfdce6", obj: "#6a3f20", trim: "#c8321f", text: "#16222e", btn: "#24506e" }, font: "book", mat: "wood", lay: "photo",
    rows: { many: "Hours", one: "hour", t: "Time, like 7:30 am", s: "What happens then", eg: [{ t: "7:30 am", s: "Alarm. Ignored." }, { t: "9:00 am", s: "First cha, first spreadsheet" }, { t: "6:15 pm", s: "The road home, all of it" }, { t: "1:40 am", s: "Best ideas arrive" }] },
    press: "Next hour", label: { label: "Name on the dial", ph: "Its Place", max: 14, from: "place" }, page: "plain",
  },
  jersey: {
    name: "Team shirt", good: "A team, players, heroes, your squad",
    hint: "A team shirt on a hanger. Each press spins it round to the next name and number, with their picture beside it.",
    c: { bg: "#18304f", obj: "#74b9e6", trim: "#102240", text: "#eef6ff", btn: "#ffd34d" }, font: "sign", mat: "paper", lay: "photo",
    rows: { many: "Players", one: "player", t: "Name", s: "Number first, then a few words", eg: [{ t: "Messi", s: "10 No debate" }, { t: "Rafi", s: "7 Never passes" }, { t: "Tanvir", s: "1 Goalkeeper, by force" }] },
    press: "Next player", label: { label: "Sign over the shirt", ph: "Its Subsection", max: 22, from: "sub" }, page: "story",
  },
  vending: {
    name: "Vending machine", good: "Favourites: snacks, games, films, gadgets",
    hint: "A vending machine with a button for each favourite. Press Get one, or a button: it drops, with its picture in the window.",
    c: { bg: "#fbe0c8", obj: "#cf2a22", trim: "#ffd447", text: "#2b0f08", btn: "#b51f18" }, font: "poster", mat: "metal", lay: "photo",
    rows: { many: "Favourites", one: "favourite", t: "What it is", s: "Why it's here", eg: [{ t: "Jhalmuri", s: "Extra morich, always" }, { t: "Old games", s: "Finished eleven times" }, { t: "Borhani", s: "The reason I go to weddings" }, { t: "Rain songs", s: "Even in March" }] },
    press: "Get one", label: { label: "Name on the machine", ph: "Its Subsection", max: 20, from: "sub" }, page: "story",
  },
  score: {
    name: "Scoreboard", good: "Numbers about you, counts, records",
    hint: "A cricket ground's scoreboard with hanging number plates. Each press flips them to the next number and what it counts.",
    c: { bg: "#3f7a35", obj: "#2b2018", trim: "#f6f1e2", text: "#f8fbe9", btn: "#ffd84a" }, font: "slab", mat: "wood", lay: "photo",
    rows: { many: "Numbers", one: "number", t: "Number (up to 6 letters fit the plates)", s: "What it counts", eg: [{ t: "2,431", s: "Cups of cha, roughly" }, { t: "0", s: "Alarms obeyed" }, { t: "47", s: "Tabs open right now" }, { t: "1", s: "Kacchi per wedding, officially" }] },
    press: "Next number", label: { label: "Painted at the top", ph: "Its Subsection", max: 22, from: "sub" }, page: "fact",
  },
} as const satisfies Record<string, Template>;
export type MeTemplate = keyof typeof ME_TEMPLATES;

/** Every section's templates together: a key is used once, whichever section it's in. */
export const TEMPLATES: Record<string, Template> = { ...LIFE_TEMPLATES, ...ME_TEMPLATES };
export type TemplateLook = LifeTemplate | MeTemplate;
export const isMeTemplate = (look: string): look is MeTemplate => Object.hasOwn(ME_TEMPLATES, look);
export const LIFE_TEMPLATE_LOOKS = (Object.keys(LIFE_TEMPLATES) as LifeTemplate[]).map((k) => [k, LIFE_TEMPLATES[k].name] as const);
export const ME_TEMPLATE_LOOKS = (Object.keys(ME_TEMPLATES) as MeTemplate[]).map((k) => [k, ME_TEMPLATES[k].name] as const);
export const isTemplate = (look: string): look is TemplateLook => Object.hasOwn(TEMPLATES, look);
export const TEMPLATE_HINTS: Record<TemplateLook, string> = Object.fromEntries(Object.entries(TEMPLATES).map(([k, t]) => [k, `${t.hint} The story is on its back.`])) as Record<TemplateLook, string>;

/** The words on the thing itself; the pictures' own lines and the word that turns the card over are the same boxes on every drawn card. */
export const templateFields = (look: TemplateLook): ProjectField[] => {
  const t = TEMPLATES[look];
  return [
    { k: "press", label: "Word on the button", ph: t.press, max: 16 },
    { k: "label", ...t.label },
    { k: "caps", label: "A line for each picture", ph: "Eid morning, all of us\nThe tunnel by the river", max: 1600, area: true, hint: "One per line, in the pictures' order. It takes the subtitle's place while that picture shows. Leave a line empty to skip a picture." },
    { k: "q2", label: "Button that turns the card over", ph: "Story", max: 10 },
  ];
};
export const templateWord = (look: TemplateLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || (k === "press" ? TEMPLATES[look].press : k === "q2" ? "Story" : "");
/** What an entry's own page says of its list. */
export const templateFacts = (look: string, rows: Row[] | undefined): [string, string][] => (isTemplate(look) && rows?.length ? [[TEMPLATES[look].rows.many, rows.map((r) => [r.t, r.s].filter(Boolean).join(": ")).join(" · ")]] : []);

/**
 * The shelf: which section layouts have a collection, and for the older designs what each is good for. `about` are what a design suits, by the section's own
 * list (lib/scrapItem.ts for Life, lib/meMotif.ts for Me), and `pics` how many pictures it's at its best with, which put the likely ones first.
 */
export const SHELVES: Record<string, Record<string, { good: string; about: readonly string[]; pics: readonly [number, number]; days?: 1; lend?: true }>> = {
  scrapbook: {
    tiffin: { good: LIFE_TEMPLATES.tiffin.good, about: ["feast", "tea", "work"], pics: [1, 8] },
    carrom: { good: LIFE_TEMPLATES.carrom.good, about: ["tea", "night", "campus", "uni"], pics: [1, 9] },
    ricksha: { good: LIFE_TEMPLATES.ricksha.good, about: ["city", "night"], pics: [1, 12] },
    almanac: { good: LIFE_TEMPLATES.almanac.good, about: ["class", "uni", "work"], pics: [2, 24] },
    slides: { good: LIFE_TEMPLATES.slides.good, about: ["cricket", "village", "camera", "hills"], pics: [2, 24] },
    lights: { good: LIFE_TEMPLATES.lights.good, about: ["feast", "music", "night"], pics: [1, 12] },
    trunk: { good: "Childhood, the village, old photos", about: ["village", "cricket", "hills", "camera"], pics: [3, 30] },
    shirt: { good: "School, a last day, goodbyes", about: ["class", "campus", "uni"], pics: [2, 20] },
    lift: { good: "Campus, office, many photos", about: ["uni", "campus", "work", "city"], pics: [4, 30] },
    gig: { good: "Concerts, festivals, music", about: ["music"], pics: [2, 20] },
    turf: { good: "Football, the team, matches", about: ["football", "cricket"], pics: [2, 20] },
    tong: { good: "Late nights, cha, adda", about: ["tea", "night"], pics: [2, 20] },
    gym: { good: "The gym, or anything done on days of the week", about: ["gym"], pics: [1, 20], days: 1 },
    diary: { good: "One photo and a story", about: ["camera", "feast", "village"], pics: [0, 1] },
    lived: { good: "Homes and places you've lived", about: ["city", "hills", "village"], pics: [0, 1] },
    ritual: { good: "Habits and routines", about: ["gym", "work"], pics: [0, 1], days: 1 },
    snaps: { good: "Three quick photos", about: ["camera", "compass"], pics: [2, 3] },
  },
  notes: {
    parrot: { good: ME_TEMPLATES.parrot.good, about: ["mind", "star"], pics: [0, 8] },
    mixer: { good: ME_TEMPLATES.mixer.good, about: ["mind", "code", "tea", "gym"], pics: [0, 6] },
    clock: { good: ME_TEMPLATES.clock.good, about: ["night", "tea", "gym"], pics: [0, 12], lend: true },
    jersey: { good: ME_TEMPLATES.jersey.good, about: ["ball", "game"], pics: [0, 12], lend: true },
    vending: { good: ME_TEMPLATES.vending.good, about: ["food", "game", "film", "music"], pics: [0, 12], lend: true },
    score: { good: ME_TEMPLATES.score.good, about: ["win", "code", "ball"], pics: [0, 6] },
    toybox: { good: "You, as a toy that talks", about: ["mind"], pics: [1, 1] },
    lantern: { good: "A poster or a face, in the dark", about: ["film", "night"], pics: [1, 1] },
    magnet: { good: "What you like, and what you don't", about: ["mind", "food"], pics: [0, 0] },
    discman: { good: "A song on repeat", about: ["music"], pics: [1, 1] },
    novel: { good: "A book, or one long idea", about: ["book"], pics: [0, 1] },
    telly: { good: "A show or a film, a channel per picture", about: ["film", "game"], pics: [1, 5] },
    couplet: { good: "Poems, couplets, lines you wrote", about: ["book"], pics: [0, 1] },
    perfume: { good: "Perfumes, or a row of names to go through", about: ["star"], pics: [0, 0] },
    manual: { good: "Who you are, step by step", about: ["mind"], pics: [0, 1] },
    sign: { good: "A belief, a rule, a hill to die on", about: ["mind"], pics: [0, 1] },
    story: { good: "What you're into right now", about: ["fire", "game", "film", "music"], pics: [1, 6] },
    fact: { good: "One odd fact, as a card to collect", about: ["mind", "win"], pics: [0, 1] },
    plain: { good: "Anything, in plain words", about: ["star"], pics: [0, 1] },
  },
};
export const hasShelf = (layout: string) => Object.hasOwn(SHELVES, layout);
export const shelfOf = (layout: string) => Object.keys(SHELVES[layout] ?? {});

/** A design dressed and worded the way the owner likes it, kept in its section (`sections.templates`) for the next card: never its title, photos, story or list. */
export type MyTemplate = { id: string; name: string; look: string; dress?: Dress; more?: ProjectMore; parts?: NonNullable<Dress["p"]>; motif?: string };
export const MINE_MAX = 40;
export function cleanMine(raw: unknown): MyTemplate[] {
  let list: unknown = raw;
  if (typeof raw === "string") { try { list = JSON.parse(raw); } catch { list = []; } }
  if (!Array.isArray(list)) return [];
  const looks = new Set(Object.values(SHELVES).flatMap((s) => Object.keys(s))), out: MyTemplate[] = [];
  for (const x of list.slice(0, MINE_MAX) as Record<string, unknown>[]) {
    const id = String(x?.id ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 24), name = String(x?.name ?? "").trim().slice(0, 40), look = String(x?.look ?? "");
    if (!id || !name || !looks.has(look) || out.some((t) => t.id === id)) continue;
    const dress = cleanDress(x.dress), more = cleanMore(x.more), parts = cleanPartSizes(x.parts), motif = /^[a-z]{2,20}$/.test(String(x.motif ?? "")) ? String(x.motif) : "";
    out.push({ id, name, look, ...(dress ? { dress } : {}), ...(Object.keys(more).length ? { more } : {}), ...(Object.keys(parts).length ? { parts } : {}), ...(motif ? { motif } : {}) });
  }
  return out;
}
