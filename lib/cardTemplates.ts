/**
 * Each section's collection of card templates, for what the designs already there don't fit (2026-12-31, the owner: "each section will have their own template
 * collection for them and highly editing options"). Life is the first; the next sections get a list of their own here, a drawing per template in a file like
 * components/site/tplLife.tsx, and its movement in tplEngine.ts. Everything else is shared: the card itself (TplCard.tsx), the dressing (lib/cardDress.ts), the
 * list of things on a card (`items.card.rows`), the shelf of pictures behind Add card and Change design (components/admin/studio/Shelf.tsx).
 *
 * The designs from before are "Heritage" (a crown in the dashboard, never on the site): they stay exactly as they are, and take colours, lettering and
 * movement off. A template is only ever chosen by hand, stored where the section keeps its look (`items.scrap.look` for Life).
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
  press: string; label: { label: string; ph: string; max: number; hint?: string };
  /** which older page its own page is drawn as (the full view and its editing stay the same) */ page: "diary" | "snaps";
};

export const LIFE_TEMPLATES = {
  tiffin: {
    name: "Tiffin carrier", good: "Food, home cooking, office lunch",
    hint: "A tiffin carrier on a gamcha. Each tier is a dish: press the button, or a tier, and it slides open with its picture.",
    c: { bg: "#ece4d3", obj: "#b9c1c9", trim: "#b3261e", text: "#22190f", btn: "#8f1d17" }, font: "slab", mat: "metal", lay: "photo",
    rows: { many: "Dishes", one: "dish", t: "Dish", s: "A few words about it", eg: [{ t: "Kacchi", s: "Every Eid, no debate" }, { t: "Shutki bhorta", s: "Too hot for guests" }, { t: "Dal", s: "Goes with everything" }, { t: "Mutton rezala", s: "Fridays only" }] },
    press: "Open next", label: { label: "Engraved on the lid", ph: "Its Place", max: 16 }, page: "diary",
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
    press: "Ring the bell", label: { label: "Plate at the top", ph: "Its Place", max: 18 }, page: "snaps",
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

/** Every section's templates together: a key is used once, whichever section it's in. */
export const TEMPLATES: Record<string, Template> = { ...LIFE_TEMPLATES };
export type TemplateLook = LifeTemplate;
export const LIFE_TEMPLATE_LOOKS = (Object.keys(LIFE_TEMPLATES) as LifeTemplate[]).map((k) => [k, LIFE_TEMPLATES[k].name] as const);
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
 * The shelf: which section layouts have a collection, and for the older designs what each is good for. `about` are the decorations (lib/scrapItem.ts) a design
 * suits and `pics` how many pictures it's at its best with, which put the likely ones first.
 */
export const SHELVES: Record<string, Record<string, { good: string; about: readonly string[]; pics: readonly [number, number]; days?: 1 }>> = {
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
