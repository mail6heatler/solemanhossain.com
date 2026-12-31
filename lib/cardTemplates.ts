/**
 * Each section's collection of card templates, for what the designs already there don't fit (2026-12-31, the owner: "each section will have their own template
 * collection for them and highly editing options"). Life was the first, Me the second, Made the third; the next sections get a list of their own here, a drawing per
 * template in a file like components/site/tplLife.tsx, tplMe.tsx or tplMade.tsx, and its movement in tplEngine.ts. Everything else is shared: the card itself (TplCard.tsx), the dressing (lib/cardDress.ts), the
 * list of things on a card (`items.card.rows`), the shelf of pictures behind Add card and Change design (components/admin/studio/Shelf.tsx).
 *
 * The designs from before are "Heritage" (a crown in the dashboard, never on the site): they stay exactly as they are, and take colours, lettering and
 * movement off. A template is only ever chosen by hand, stored where the section keeps its look (`items.scrap.look` for Life, `items.card.look` for Me and Made).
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
  /** which older page its own page is drawn as (the full view and its editing stay the same) */ page: "diary" | "snaps" | "manual" | "sign" | "story" | "fact" | "plain" | "browser" | "code" | "sheet" | "notes" | "console";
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

export const MADE_TEMPLATES = {
  blueprint: {
    name: "Blueprint", good: "A plan, an idea, how something works",
    hint: "A blueprint taped to a desk, with a numbered part for each thing on its list. Each press sends the pencil to the next number and draws its picture. Without pictures it's the thing taken apart, piece by piece.",
    c: { bg: "#e8dcc0", obj: "#1f4f8b", trim: "#ffcf3f", text: "#17263a", btn: "#1f4f8b" }, font: "hand", mat: "paper", lay: "photo",
    rows: { many: "Parts", one: "part", t: "Part", s: "What it does", eg: [{ t: "Login page", s: "One button, no password" }, { t: "Database", s: "Remembers everything" }, { t: "Alarm", s: "Rings before it's too late" }, { t: "Battery", s: "Two days, on paper" }] },
    press: "Draw the next", label: { label: "In the corner of the drawing", ph: "Its Subsection", max: 26, from: "sub" }, page: "notes",
  },
  belt: {
    name: "Assembly line", good: "Automation, a process, step after step",
    hint: "A machine over a conveyor belt with a box for each step. Each press moves the belt on, the press comes down and stamps the box, and the next picture runs through the machine.",
    c: { bg: "#262b31", obj: "#f0b01e", trim: "#e2452f", text: "#f5f1e4", btn: "#f0b01e" }, font: "poster", mat: "metal", lay: "photo",
    rows: { many: "Steps", one: "step", t: "Step", s: "What happens in it", eg: [{ t: "Collect", s: "Forty Excel files, every morning" }, { t: "Clean", s: "Dates that aren't dates" }, { t: "Check", s: "Twice, because of last time" }, { t: "Send", s: "Before the first cha" }] },
    press: "Next step", label: { label: "Name on the machine", ph: "Its Subsection", max: 22, from: "sub" }, page: "code",
  },
  dials: {
    name: "Speedometer", good: "Results and numbers: accuracy, speed, users",
    hint: "A motorbike's speedometer, with the picture in the phone holder. Each press revs it: the needle drops, jumps and settles on the next number.",
    c: { bg: "#b4231a", obj: "#15171b", trim: "#ffd23f", text: "#fff3e4", btn: "#ffd23f" }, font: "digital", mat: "plastic", lay: "photo",
    rows: { many: "Readings", one: "reading", t: "What was measured", s: "The number first, then a few words", eg: [{ t: "Accuracy", s: "92% on pictures it never saw" }, { t: "Speed", s: "38 seconds, was an hour" }, { t: "Bugs left", s: "7 that I know of" }] },
    press: "Rev it", label: { label: "Name on the bike", ph: "Its Subsection", max: 22, from: "sub" }, page: "sheet",
  },
  shutter: {
    name: "Shop shutter", good: "A website, a shop, work for someone",
    hint: "A shop with a rolling shutter and a painted signboard. Each press drops the shutter with a bang and rolls it up again on the next picture.",
    c: { bg: "#1f6f5c", obj: "#c3c9ce", trim: "#f6c52b", text: "#f2fbf3", btn: "#f6c52b" }, font: "sign", mat: "metal", lay: "photo",
    rows: { many: "What's inside", one: "thing inside", t: "What it has", s: "A few words about it", eg: [{ t: "Home page", s: "Loads before you blink" }, { t: "Orders", s: "One tap, no phone calls" }, { t: "Night mode", s: "For load-shedding" }] },
    press: "Roll it up", label: { label: "On the signboard", ph: "Its Subsection", max: 24, from: "sub" }, page: "browser",
  },
  crane: {
    name: "Building site", good: "Something still being built: versions, milestones",
    hint: "A crane over a building with a floor for each version or step. Each press drops the next floor in place, and the crane lowers its picture.",
    c: { bg: "#9fd0ea", obj: "#ef8a1d", trim: "#b5432b", text: "#10273a", btn: "#10273a" }, font: "slab", mat: "metal", lay: "photo",
    rows: { many: "Floors", one: "floor", t: "Floor (a version, a step)", s: "What was built", eg: [{ t: "Version 1", s: "It opened. Mostly." }, { t: "Version 2", s: "Now it saves too" }, { t: "Version 3", s: "People asked for this one" }, { t: "Next", s: "Still wet concrete" }] },
    press: "Next floor", label: { label: "Banner on the crane", ph: "Its Subsection", max: 24, from: "sub" }, page: "browser",
  },
  circuit: {
    name: "Circuit board", good: "Robots, gadgets, the tools and code behind it",
    hint: "A circuit board with a chip for each part or tool. Each press sends a pulse along the copper to the next chip, whose light comes on, and the screen shows its picture.",
    c: { bg: "#151a26", obj: "#0c6b5c", trim: "#e9b949", text: "#eef4f1", btn: "#e9b949" }, font: "type", mat: "plastic", lay: "photo",
    rows: { many: "Chips", one: "chip", t: "Part or tool", s: "What it does here", eg: [{ t: "ESP32", s: "The brain, 600 taka" }, { t: "Motor", s: "Only turns left" }, { t: "Python", s: "Tells it where to go" }, { t: "Hot glue", s: "Holds all of it" }] },
    press: "Send a pulse", label: { label: "Printed on the board", ph: "Its Subsection", max: 24, from: "sub" }, page: "code",
  },
} as const satisfies Record<string, Template>;
export type MadeTemplate = keyof typeof MADE_TEMPLATES;

/** Every section's templates together: a key is used once, whichever section it's in. */
export const TEMPLATES: Record<string, Template> = { ...LIFE_TEMPLATES, ...ME_TEMPLATES, ...MADE_TEMPLATES };
export type TemplateLook = LifeTemplate | MeTemplate | MadeTemplate;
export const isMeTemplate = (look: string): look is MeTemplate => Object.hasOwn(ME_TEMPLATES, look);
export const isMadeTemplate = (look: string): look is MadeTemplate => Object.hasOwn(MADE_TEMPLATES, look);
export const LIFE_TEMPLATE_LOOKS = (Object.keys(LIFE_TEMPLATES) as LifeTemplate[]).map((k) => [k, LIFE_TEMPLATES[k].name] as const);
export const ME_TEMPLATE_LOOKS = (Object.keys(ME_TEMPLATES) as MeTemplate[]).map((k) => [k, ME_TEMPLATES[k].name] as const);
export const MADE_TEMPLATE_LOOKS = (Object.keys(MADE_TEMPLATES) as MadeTemplate[]).map((k) => [k, MADE_TEMPLATES[k].name] as const);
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
 * list (lib/scrapItem.ts for Life, lib/meMotif.ts for Me, lib/madeMotif.ts for Made), and `pics` how many pictures it's at its best with, which put the likely
 * ones first. `lend`: at home without a picture, but the shelf shows it with one.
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
  windows: {
    blueprint: { good: MADE_TEMPLATES.blueprint.good, about: ["idea", "design", "class", "lab"], pics: [0, 12] },
    belt: { good: MADE_TEMPLATES.belt.good, about: ["auto", "data", "code"], pics: [0, 12], lend: true },
    dials: { good: MADE_TEMPLATES.dials.good, about: ["data", "ai", "team"], pics: [0, 8] },
    shutter: { good: MADE_TEMPLATES.shutter.good, about: ["web", "shop", "app"], pics: [1, 12] },
    crane: { good: MADE_TEMPLATES.crane.good, about: ["build", "app", "class"], pics: [0, 12], lend: true },
    circuit: { good: MADE_TEMPLATES.circuit.good, about: ["bot", "chip", "code"], pics: [0, 12] },
    cabin: { good: "Space, fire, one big number", about: ["lab"], pics: [0, 0] },
    mobile: { good: "An app, a screenshot per screen", about: ["app"], pics: [2, 6] },
    scanner: { good: "A picture an AI looked at, and its scores", about: ["ai", "health"], pics: [2, 2] },
    ladder: { good: "Research on how something thinks", about: ["ai", "lab"], pics: [0, 0] },
    arcade: { good: "A game: people can play it", about: ["game"], pics: [0, 0] },
    mirror: { good: "This website, or one with its own colours", about: ["web", "design"], pics: [0, 0] },
    leafy: { good: "Plants, or an AI that looks at them", about: ["plant"], pics: [0, 0] },
    lookup: { good: "A chatbot that answers from a document", about: ["ai"], pics: [0, 0] },
    sheet: { good: "Data, reports, analysis", about: ["data"], pics: [0, 1] },
    code: { good: "Code, a script, a problem you solved", about: ["code", "class"], pics: [0, 1] },
    notes: { good: "Brain dumps and first ideas", about: ["idea"], pics: [0, 1] },
    console: { good: "Side quests, things made for fun", about: ["game"], pics: [0, 1] },
    browser: { good: "Anything with a link and a screenshot", about: ["web", "app"], pics: [0, 1], lend: true },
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
