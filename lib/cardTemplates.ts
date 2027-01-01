/**
 * Each section's collection of card templates, for what the designs already there don't fit (2026-12-31, the owner: "each section will have their own template
 * collection for them and highly editing options"). Life was the first, Me the second, Made the third, Influences the fourth, Feed the fifth, Growth the sixth, Adventures the seventh and last; each has a list of its own here, a drawing per
 * template in a file like components/site/tplLife.tsx, tplMe.tsx, tplMade.tsx, tplIdeas.tsx, tplFeed.tsx, tplGrowth.tsx or tplTrips.tsx, and its movement in tplEngine.ts. Everything else is shared: the card itself (TplCard.tsx), the dressing (lib/cardDress.ts), the
 * list of things on a card (`items.card.rows`), the shelf of pictures behind Add card and Change design (components/admin/studio/Shelf.tsx).
 *
 * The designs from before are "Heritage" (a crown in the dashboard, never on the site): they stay exactly as they are, and take colours, lettering and
 * movement off. A template is only ever chosen by hand, stored where the section keeps its look (`items.scrap.look` for Life, `items.study.look` for Influences, `items.comic.look` for Feed, `items.award.look` for Growth, `items.card.look` for Me, Made and Adventures).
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
  press: string; label: { label: string; ph: string; max: number; hint?: string; /** what stands there when it's empty; without it, its date */ from?: "place" | "sub"; /** or a word of its own */ own?: string };
  /** which older page its own page is drawn as (the full view and its editing stay the same) */ page: "diary" | "snaps" | "manual" | "sign" | "story" | "fact" | "plain" | "browser" | "code" | "sheet" | "notes" | "console" | "book" | "player" | "portrait" | "note" | "say" | "hot" | "quick" | "trophy" | "cert" | "medal" | "ticket" | "camera" | "bucket" | "polaroid" | "postcard";
  /** more words of this design's own, with what they are when their box is empty (`ph`) */ extra?: readonly ProjectField[];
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

/** Influences' collection (2026-12-31): a bookshelf, a wanted poster, a film clapperboard, an old radio, a detective's case board, a row of dominoes. Complete without a picture, like Me's. */
export const IDEA_TEMPLATES = {
  library: {
    name: "Bookshelf", good: "Books, a reading list, writers",
    hint: "A wooden bookshelf with a spine for each book on its list. Each press, or a press on a spine, pulls the next one out of the row, and its picture comes along the shelf. Without pictures the book itself faces you, its name on the cover.",
    c: { bg: "#1f3d36", obj: "#7d4b26", trim: "#dba93f", text: "#f6edd9", btn: "#dba93f" }, font: "book", mat: "wood", lay: "photo",
    rows: { many: "Books", one: "book", t: "Book", s: "Who wrote it, or what it did to you", eg: [{ t: "Feluda", s: "Read under the desk in class seven" }, { t: "1984", s: "Finished it looking over my shoulder" }, { t: "Himu", s: "Walked barefoot for a day" }, { t: "The Alchemist", s: "Everyone told me to" }, { t: "Sapiens", s: "Ruined every dinner talk since" }] },
    press: "Next book", label: { label: "Brass plate on the shelf", ph: "Its Subsection", max: 26, from: "sub" }, page: "book",
  },
  wanted: {
    name: "Wanted poster", good: "One person: a hero, a writer, a teacher",
    hint: "An old poster nailed to a plank wall: the person's picture, and a charge for each thing they did to you. Each press rips it off, and the next one is nailed up.",
    c: { bg: "#4b2f1c", obj: "#ecd5a3", trim: "#a5281c", text: "#fbeed3", btn: "#e5b44c" }, font: "slab", mat: "paper", lay: "photo",
    rows: { many: "Charges", one: "charge", t: "What they did", s: "The evidence", eg: [{ t: "Stole my whole summer", s: "With one book" }, { t: "Asked one question", s: "I'm still answering it" }, { t: "Never gave the answer", s: "Only a better question" }] },
    press: "Next charge", label: { label: "Big word on the poster", ph: "WANTED", max: 12, own: "WANTED" }, page: "portrait",
  },
  clapper: {
    name: "Clapperboard", good: "A film, a series, a talk you can't forget",
    hint: "A film clapperboard with a scene for each line of its list. Each press lifts the arm and snaps it shut: the next scene, the next picture.",
    c: { bg: "#7f1721", obj: "#1c1f24", trim: "#f4f0e3", text: "#fff1e2", btn: "#ffc93f" }, font: "marker", mat: "plastic", lay: "photo",
    rows: { many: "Scenes", one: "scene", t: "Scene", s: "Why it stayed", eg: [{ t: "The train leaves", s: "I was still on the platform" }, { t: "One line of dialogue", s: "Said it for a month" }, { t: "The ending", s: "Sat through all the credits" }] },
    press: "Action!", label: { label: "Production, on the board", ph: "Its Subsection", max: 24, from: "sub" }, page: "player",
  },
  tuner: {
    name: "Old radio", good: "A song, a podcast, a voice",
    hint: "An old wooden radio with a station for each thing on its list. Each press turns the knob, and the needle glides along the lit dial to the next one. A number like 98.4 FM in a station puts the needle there. It plays no sound: put the link to listen under Buttons.",
    c: { bg: "#17434b", obj: "#7e4a1f", trim: "#ffb648", text: "#fdf2dc", btn: "#ffb648" }, font: "poster", mat: "wood", lay: "photo",
    rows: { many: "Stations", one: "station", t: "Station", s: "What plays there", eg: [{ t: "98.4 FM", s: "The drive home from office" }, { t: "Match day", s: "102.4 FM, ball by ball" }, { t: "Midnight show", s: "One voice, lights off" }] },
    press: "Turn the knob", label: { label: "Name on the radio", ph: "Its Subsection", max: 22, from: "sub" }, page: "player",
  },
  clues: {
    name: "Case board", good: "An idea, a theory, how things connect",
    hint: "A detective's cork board with a note pinned up for each clue. Each press, or a press on a note, runs the string on to the next one, and its picture is pinned up.",
    c: { bg: "#22303e", obj: "#c2935c", trim: "#d2261b", text: "#f0f3f6", btn: "#f0c34e" }, font: "type", mat: "paper", lay: "photo",
    rows: { many: "Clues", one: "clue", t: "Clue", s: "What it means", eg: [{ t: "It was free", s: "So the product was me" }, { t: "Nobody read the terms", s: "Not even the lawyer" }, { t: "The ad knew", s: "I'd only said it out loud" }, { t: "Same company", s: "All three apps" }] },
    press: "Next clue", label: { label: "Name of the case", ph: "Its Subsection", max: 24, from: "sub" }, page: "note",
  },
  domino: {
    name: "Dominoes", good: "One thing that led to another",
    hint: "A row of dominoes with one for each step. Each press tips the next one over and knocks the picture flat, and the next picture stands up. A press on a later domino tips all of them up to it.",
    c: { bg: "#12593b", obj: "#f4ebd7", trim: "#c9331f", text: "#f3f8ec", btn: "#f3c440" }, font: "slab", mat: "plastic", lay: "photo",
    rows: { many: "Dominoes", one: "domino", t: "What happened", s: "What it led to", eg: [{ t: "One video", s: "At 2 a.m., by accident" }, { t: "One book", s: "Because of the video" }, { t: "A new subject", s: "Because of the book" }, { t: "This whole site", s: "Because of all that" }] },
    press: "Tip the next", label: { label: "On the edge of the table", ph: "Its Subsection", max: 26, from: "sub" }, page: "note",
  },
} as const satisfies Record<string, Template>;
export type IdeaTemplate = keyof typeof IDEA_TEMPLATES;

/** Feed's collection (2027-01-01): a comic strip, a ballot box, this or that, a pressure cooker, a loudspeaker van, a station board. In the comic's thick ink, and complete without a picture. The ballot box is the only one for polls. */
export const FEED_TEMPLATES = {
  panels: {
    name: "Comic strip", good: "Jokes, overheard talk, a chat",
    hint: "A strip of comic panels drawn from its list: who's talking, and what they said. The faces are drawn from the names (Boss, Abbu, ChatGPT, a cat), and Me is Mini Shourobh. A line without a name is the storyteller's. Each press tells it again, or turns to the next three lines. A picture gets a panel of its own.",
    c: { bg: "#ffcf33", obj: "#fff9ea", trim: "#ff5a46", text: "#17110d", btn: "#e2341f" }, font: "comic", mat: "paper", lay: "photo",
    rows: { many: "Lines", one: "line", t: "Who", s: "What they said", eg: [{ t: "Boss", s: "Can you stay ten minutes?" }, { t: "Me", s: "Sure. Which month?" }, { t: "Boss", s: "..." }, { t: "Me", s: "My chair knows me better than my bed!" }] },
    press: "Tell it", label: { label: "On top of the strip", ph: "Its Subsection", max: 28, from: "sub" }, page: "say",
  },
  ballot: {
    name: "Ballot box", good: "A vote with 2 to 8 choices",
    hint: "A ballot paper with your poll's choices beside a see-through box. A press on a choice stamps it, and the vote drops into the box: one slip for every vote, plain until that visitor has voted, then in the colours of the choices. The small pictures on the paper belong to no party.",
    c: { bg: "#1b4f8f", obj: "#fff8e6", trim: "#ffc928", text: "#fff9ea", btn: "#ffc928" }, font: "comic", mat: "paper", lay: "photo",
    rows: { many: "Choices", one: "choice", t: "Choice", s: "", eg: [{ t: "Cha", s: "" }, { t: "Coffee", s: "" }, { t: "Lemon water", s: "" }, { t: "Sleep", s: "" }] },
    press: "Shake the box", label: { label: "On top of the paper", ph: "Its Subsection", max: 28, from: "sub" }, page: "quick",
  },
  either: {
    name: "This or that", good: "Quick choices: cha or coffee?",
    hint: "A stack of cards with two choices on each. People swipe or tap a side and see what you would pick, with a score at the end. It's worked out on their own device: nothing is sent or kept. Type a choice as Cha or coffee; a single thing (Pineapple on pizza) gets Nope and Yes.",
    c: { bg: "#5b2bc4", obj: "#fff4dc", trim: "#ff7a2f", text: "#fff7e8", btn: "#ffd23f" }, font: "comic", mat: "paper", lay: "photo",
    rows: { many: "Choices", one: "choice", t: "This or that", s: "Your pick, and why if you like", eg: [{ t: "Cha or coffee", s: "Cha, always" }, { t: "Bus or rickshaw", s: "Rickshaw" }, { t: "Call or text", s: "Text. Please" }, { t: "Pineapple on pizza", s: "No" }, { t: "Hills or sea", s: "Hills" }] },
    press: "Toss a coin", label: { label: "On top of the cards", ph: "Its Subsection", max: 24, from: "sub" }, page: "quick",
    extra: [{ k: "says", label: "What it says at the end", ph: "Are you me?\nWe'd get along\nWe can still have cha\nLet's argue about it", max: 200, area: true, hint: "One per line, from all the same picks as you to none." }],
  },
  cooker: {
    name: "Pressure cooker", good: "Rants, things that get on your nerves",
    hint: "A pressure cooker on the stove with a rant for each line of its list. Each press lets it whistle and blows the next one out in steam, and its gauge climbs. It makes no sound.",
    c: { bg: "#f0532d", obj: "#c9d2d9", trim: "#ffd23f", text: "#fff8ec", btn: "#17110d" }, font: "comic", mat: "metal", lay: "photo",
    rows: { many: "Rants", one: "rant", t: "What's boiling over", s: "And why", eg: [{ t: "Quick question", s: "It was never quick" }, { t: "Reply all", s: "Four hundred people now know" }, { t: "A meeting about meetings", s: "There was a second one" }, { t: "Seen. No reply.", s: "Since Tuesday" }] },
    press: "Let it whistle", label: { label: "On the cooker", ph: "Its Subsection", max: 20, from: "sub" }, page: "hot",
  },
  mike: {
    name: "Loudspeaker van", good: "Announcements, news, a meme",
    hint: "A van with two horns on its roof, shouting one line of its list at a time, with Mini Shourobh at the wheel. A photo or a meme is the banner on its side. Each press drives it off, and it comes round with the next one. It makes no sound.",
    c: { bg: "#2aa7dc", obj: "#ffd23f", trim: "#e2341f", text: "#0d1a24", btn: "#17110d" }, font: "comic", mat: "plastic", lay: "photo",
    rows: { many: "Announcements", one: "announcement", t: "Announcement", s: "The small print", eg: [{ t: "Attention please!", s: "The wifi is back" }, { t: "Lost: one charger", s: "Reward: friendship" }, { t: "Biryani on Friday", s: "Bring your own plate" }] },
    press: "Drive on", label: { label: "Painted on the van", ph: "Its Subsection", max: 22, from: "sub" }, page: "hot",
  },
  station: {
    name: "Station board", good: "Plans, and how late they are",
    hint: "The board of a railway station: a train for each plan, and how it's going. Start a plan with a time (17:30 Cha) and it gets its own column. The lamp takes its colour from your words: on time, now and done are green, delayed and maybe amber, cancelled and never red. Each press, a train leaves and the board flips on.",
    c: { bg: "#ffb52e", obj: "#20262e", trim: "#ffd23f", text: "#1b1206", btn: "#17110d" }, font: "comic", mat: "metal", lay: "photo",
    rows: { many: "Trains", one: "train", t: "Plan (a time first, if it has one)", s: "How it's going", eg: [{ t: "6:00 Gym", s: "Delayed" }, { t: "9:00 Office", s: "On time" }, { t: "17:30 Cha", s: "Now boarding" }, { t: "Big idea", s: "Platform 9" }, { t: "23:00 Sleep", s: "Cancelled" }] },
    press: "Next train", label: { label: "Name of the station", ph: "Its Subsection", max: 24, from: "sub" }, page: "say",
  },
} as const satisfies Record<string, Template>;
export type FeedTemplate = keyof typeof FEED_TEMPLATES;

/** Growth's six (2027-01-01, the owner: "build all of them existing and new 6"): they hang on the same wall as its drawn cards (lib/growthCard.ts), in the same wood, gold, parchment and red ink. */
export const GROWTH_TEMPLATES = {
  medalrack: {
    name: "Medal rack", good: "Races, contests, hackathons, sports",
    hint: "A wooden rack with a medal on every hook. Each press swings the next one forward and spins it on its ribbon, with its story on the board. Say how it went in the second box (1st, gold, runner-up, 3rd place) and the medal is made of it, with that written on it; without that it's a medal for taking part.",
    c: { bg: "#e7dac0", obj: "#7a4a24", trim: "#b8241d", text: "#2b2016", btn: "#8f1d17" }, font: "slab", mat: "wood", lay: "photo",
    rows: { many: "Medals", one: "medal", t: "What it was for", s: "How it went (1st, gold, finished…)", eg: [{ t: "City half marathon", s: "Finished, then slept 11 hours" }, { t: "Hackathon", s: "2nd place, no sleep" }, { t: "Carrom night", s: "Champion, still disputed" }, { t: "Spelling contest", s: "3rd, out of 4" }, { t: "Office football", s: "Runner-up on penalties" }] },
    press: "Next medal", label: { label: "Carved on the rack", ph: "Its Subsection", max: 24, from: "sub" }, page: "trophy",
  },
  striker: {
    name: "Test your strength", good: "Numbers, streaks, records",
    hint: "The strongman game of a village fair. Each press swings the hammer and sends the puck up to the next number on your list: the biggest one rings the bell, and the others go as high as they are beside it. No sound.",
    c: { bg: "#13233c", obj: "#b3261e", trim: "#ffcb3d", text: "#fdf1d6", btn: "#ffcb3d" }, font: "sign", mat: "wood", lay: "photo",
    rows: { many: "Numbers", one: "number", t: "What you counted", s: "The number, and a word about it", eg: [{ t: "Push-ups", s: "45 in one go" }, { t: "Days without sugar", s: "12, then a wedding" }, { t: "Problems solved", s: "100 and counting" }, { t: "Cups of cha this week", s: "31" }] },
    press: "Hit it", label: { label: "Painted under the bell", ph: "Strength test", max: 20, own: "Strength test" }, page: "medal",
  },
  jacket: {
    name: "Flight jacket", good: "Skills, courses, tools, clubs, volunteering",
    hint: "A flight jacket with a patch for each thing you've learned or joined. Each press sews the next one on, stitch by stitch, with its words. The patches are drawn from your words: never a real company's badge.",
    c: { bg: "#ddd2b8", obj: "#4b5434", trim: "#e2892f", text: "#23261a", btn: "#3a4128" }, font: "slab", mat: "paper", lay: "photo",
    rows: { many: "Patches", one: "patch", t: "Skill, course or club", s: "A few words about it", eg: [{ t: "Python", s: "Speaks it in his sleep" }, { t: "Excel", s: "VLOOKUP, no fear" }, { t: "Debate club", s: "Won two, lost his voice" }, { t: "First aid", s: "Can tie a good knot" }, { t: "Driving", s: "Dhaka certified" }, { t: "Cooking", s: "Eggs, five ways" }] },
    press: "Sew the next", label: { label: "On the name tape", ph: "Its Subsection", max: 22, from: "sub" }, page: "cert",
  },
  marks: {
    name: "Report card", good: "Results, test scores, languages, a boss's remark",
    hint: "A school report card. Each press, the red pen writes the next mark and rings it. A mark can be a letter (A+), a number, or a whole remark.",
    c: { bg: "#2c4539", obj: "#fbf4df", trim: "#c0201a", text: "#f4f1e2", btn: "#edbd4c" }, font: "book", mat: "paper", lay: "photo",
    rows: { many: "Marks", one: "mark", t: "Subject", s: "The mark, or a remark", eg: [{ t: "Turning up", s: "A+" }, { t: "Sleeping on time", s: "F" }, { t: "Mental maths", s: "87" }, { t: "Parallel parking", s: "See me" }, { t: "Making cha", s: "Head of the class" }] },
    press: "Next mark", label: { label: "Top of the card", ph: "Report card", max: 26, own: "Report card" }, page: "cert",
  },
  height: {
    name: "Height marks", good: "Year by year, growing up, levels",
    hint: "The door frame every home has, with a pencil line for each year. Each press, Mini Shourobh stands against it again, a little taller, and the next line is drawn. The first row of your list is the smallest.",
    c: { bg: "#d5dccb", obj: "#a06a35", trim: "#b3261e", text: "#26241b", btn: "#6d3c15" }, font: "marker", mat: "wood", lay: "photo",
    rows: { many: "Years", one: "year", t: "Year, age or level", s: "What changed", eg: [{ t: "2019", s: "Could barely open Excel" }, { t: "2021", s: "First program that ran" }, { t: "2023", s: "First one that ran twice" }, { t: "2026", s: "Fixes other people's" }] },
    press: "Measure again", label: { label: "Written on the wall", ph: "Its Date", max: 22 }, page: "medal",
  },
  summit: {
    name: "The summit", good: "A goal, a long road, step by step",
    hint: "A mountain with a camp for each step. Each press, Mini Shourobh climbs to the next camp and plants a flag; the last step on your list is the top. After it he goes back down and starts again.",
    c: { bg: "#bcd2dd", obj: "#5a6a78", trim: "#cf2a1d", text: "#15232e", btn: "#1d3a50" }, font: "poster", mat: "wood", lay: "photo",
    rows: { many: "Camps", one: "camp", t: "Step", s: "How it went", eg: [{ t: "Base camp", s: "Had an idea, and biscuits" }, { t: "Camp one", s: "Learned what I didn't know" }, { t: "Camp two", s: "Lost the map, found a friend" }, { t: "The top", s: "Good view. Bad network." }] },
    press: "Climb on", label: { label: "On the signpost", ph: "Its Subsection", max: 24, from: "sub" }, page: "trophy",
  },
} as const satisfies Record<string, Template>;
export type GrowthTemplate = keyof typeof GROWTH_TEMPLATES;

/** Adventures' six (2027-01-01, the owner: "extra 6 for later used like before you did also"): they travel the same dashed route as its drawn cards (lib/travelCard.ts). */
export const TRIP_TEMPLATES = {
  packcase: {
    name: "Suitcase", good: "A packing list, going home, a long trip",
    hint: "An open suitcase with the picture strapped inside its lid. Each press throws in the next thing on your list, and the luggage tag says what it is and why it's coming.",
    c: { bg: "#22343c", obj: "#9a5f2c", trim: "#d9482f", text: "#f7ecd6", btn: "#e3a53d" }, font: "marker", mat: "paper", lay: "photo",
    rows: { many: "Packing list", one: "thing", t: "What goes in", s: "Why it's coming", eg: [{ t: "Charger", s: "Packed first, lost first" }, { t: "Lungi", s: "Non-negotiable" }, { t: "Muri and chanachur", s: "Gone before the bridge" }, { t: "One good shirt", s: "For the photos" }, { t: "Football", s: "No space. Packed anyway." }, { t: "Ma's achar", s: "Checked baggage, VIP" }] },
    press: "Pack it", label: { label: "On the luggage tag", ph: "Its Place", max: 22, from: "place" }, page: "bucket",
  },
  planewin: {
    name: "Plane window", good: "A flight, a view, somewhere far",
    hint: "The window seat. Each press pulls the shade down and up again, and there's the next picture over the clouds, with the next line on the little screen.",
    c: { bg: "#cfd8de", obj: "#f4f5f2", trim: "#1d4f8c", text: "#14222d", btn: "#c8331f" }, font: "plain", mat: "plastic", lay: "photo",
    rows: { many: "Views", one: "view", t: "What you see", s: "What you think about it", eg: [{ t: "Clouds", s: "Free, unlimited, included" }, { t: "Dhaka at night", s: "All the lights, none of the horns" }, { t: "A river, from above", s: "Looks like a loose thread" }, { t: "The wing", s: "Still attached. Good." }] },
    press: "Lift the shade", label: { label: "Seat or flight number", ph: "Seat 12A", max: 18, own: "Seat 12A" }, page: "ticket",
  },
  ferry: {
    name: "River launch", good: "A trip by river, stop by stop",
    hint: "A three-decker launch on the river. Each press blows its smoke and sails it to the next ghat on your list; the board on the bank says where you are. No sound.",
    c: { bg: "#0f4a5c", obj: "#f6f1e2", trim: "#c62a1c", text: "#f4f5e8", btn: "#f2b632" }, font: "sign", mat: "metal", lay: "photo",
    rows: { many: "Ghats", one: "ghat", t: "Ghat or place", s: "What happened there", eg: [{ t: "Sadarghat", s: "Jump, don't think" }, { t: "Chandpur", s: "Ilish on the deck" }, { t: "Hizla", s: "Everyone asleep" }, { t: "Barisal", s: "Sunrise, cha, home" }] },
    press: "Next ghat", label: { label: "Painted on its side", ph: "MV Bhai Bhai", max: 20, own: "MV Bhai Bhai" }, page: "ticket",
  },
  stampbook: {
    name: "Passport", good: "Countries, districts, every place you've been",
    hint: "A passport open at its stamps. Each press brings the stamp down for the next place on your list, in another shape and ink. The stamps are made from your own words, never a real country's.",
    c: { bg: "#3f141c", obj: "#f1e8d2", trim: "#1c4a8a", text: "#f8ecd8", btn: "#d9a441" }, font: "type", mat: "paper", lay: "photo",
    rows: { many: "Stamps", one: "stamp", t: "Place", s: "When, or a few words", eg: [{ t: "Bandarban", s: "Entered on foot" }, { t: "Cox's Bazar", s: "Left with sand" }, { t: "Kolkata", s: "3 days, 9 meals" }, { t: "Sylhet", s: "For the cha" }, { t: "Sajek", s: "Pending" }] },
    press: "Stamp it", label: { label: "Printed on the page", ph: "Arrivals", max: 20, own: "Arrivals" }, page: "postcard",
  },
  milepost: {
    name: "Road milestones", good: "A road trip, a long drive, a bike ride",
    hint: "A milestone on the side of a long road. Each press drives on: this one goes past and the next comes up. Start the second box with the distance (240 km) and it's painted on the stone.",
    c: { bg: "#a5cbe0", obj: "#f7f3e6", trim: "#f0b91a", text: "#13222c", btn: "#1b6440" }, font: "slab", mat: "paper", lay: "photo",
    rows: { many: "Milestones", one: "milestone", t: "Place", s: "How far, and a word about it", eg: [{ t: "Bhairab", s: "75 km, first cha" }, { t: "Madhabpur", s: "130 km, wrong turn" }, { t: "Sreemangal", s: "180 km, seven-layer cha" }, { t: "Sylhet", s: "240 km. Still cha." }] },
    press: "Drive on", label: { label: "On the road sign", ph: "Its Place", max: 20, from: "place" }, page: "camera",
  },
  keyrack: {
    name: "Hotel key rack", good: "Hotels, hostels, every floor you've slept on",
    hint: "The wall of keys behind a hotel's desk. Each press takes the next key off its hook and swings it over with its story on the tag. Start the second box with Room 204 and that's the number over the hook.",
    c: { bg: "#2c1d14", obj: "#94632f", trim: "#a8201a", text: "#f8ecd2", btn: "#d3a53a" }, font: "book", mat: "wood", lay: "photo",
    rows: { many: "Rooms", one: "room", t: "Where you slept", s: "Room 204, and how it was", eg: [{ t: "Hotel Sea Breeze", s: "Room 204, no breeze" }, { t: "A friend's floor", s: "Breakfast included" }, { t: "The night bus", s: "Seat D3, neck gone" }, { t: "Tent number two", s: "View: everything" }, { t: "Nanu's house", s: "Five stars" }] },
    press: "Take a key", label: { label: "Carved over the keys", ph: "Reception", max: 20, own: "Reception" }, page: "postcard",
  },
} as const satisfies Record<string, Template>;
export type TripTemplate = keyof typeof TRIP_TEMPLATES;

/** Every section's templates together: a key is used once, whichever section it's in. */
export const TEMPLATES: Record<string, Template> = { ...LIFE_TEMPLATES, ...ME_TEMPLATES, ...MADE_TEMPLATES, ...IDEA_TEMPLATES, ...FEED_TEMPLATES, ...GROWTH_TEMPLATES, ...TRIP_TEMPLATES };
export type TemplateLook = LifeTemplate | MeTemplate | MadeTemplate | IdeaTemplate | FeedTemplate | GrowthTemplate | TripTemplate;
export const isMeTemplate = (look: string): look is MeTemplate => Object.hasOwn(ME_TEMPLATES, look);
export const isMadeTemplate = (look: string): look is MadeTemplate => Object.hasOwn(MADE_TEMPLATES, look);
export const isIdeaTemplate = (look: string): look is IdeaTemplate => Object.hasOwn(IDEA_TEMPLATES, look);
export const isFeedTemplate = (look: string): look is FeedTemplate => Object.hasOwn(FEED_TEMPLATES, look);
export const isGrowthTemplate = (look: string): look is GrowthTemplate => Object.hasOwn(GROWTH_TEMPLATES, look);
export const isTripTemplate = (look: string): look is TripTemplate => Object.hasOwn(TRIP_TEMPLATES, look);
/** the templates people vote on */
export const isPollTemplate = (look: string) => look === "ballot";
export const LIFE_TEMPLATE_LOOKS = (Object.keys(LIFE_TEMPLATES) as LifeTemplate[]).map((k) => [k, LIFE_TEMPLATES[k].name] as const);
export const ME_TEMPLATE_LOOKS = (Object.keys(ME_TEMPLATES) as MeTemplate[]).map((k) => [k, ME_TEMPLATES[k].name] as const);
export const MADE_TEMPLATE_LOOKS = (Object.keys(MADE_TEMPLATES) as MadeTemplate[]).map((k) => [k, MADE_TEMPLATES[k].name] as const);
export const IDEA_TEMPLATE_LOOKS = (Object.keys(IDEA_TEMPLATES) as IdeaTemplate[]).map((k) => [k, IDEA_TEMPLATES[k].name] as const);
export const FEED_TEMPLATE_LOOKS = (Object.keys(FEED_TEMPLATES) as FeedTemplate[]).filter((k) => !isPollTemplate(k)).map((k) => [k, FEED_TEMPLATES[k].name] as const);
export const GROWTH_TEMPLATE_LOOKS = (Object.keys(GROWTH_TEMPLATES) as GrowthTemplate[]).map((k) => [k, GROWTH_TEMPLATES[k].name] as const);
export const TRIP_TEMPLATE_LOOKS = (Object.keys(TRIP_TEMPLATES) as TripTemplate[]).map((k) => [k, TRIP_TEMPLATES[k].name] as const);
export const isTemplate = (look: string): look is TemplateLook => Object.hasOwn(TEMPLATES, look);
export const TEMPLATE_HINTS: Record<TemplateLook, string> = Object.fromEntries(Object.entries(TEMPLATES).map(([k, t]) => [k, `${t.hint} The story is on its back.`])) as Record<TemplateLook, string>;

/** The words on the thing itself; the pictures' own lines and the word that turns the card over are the same boxes on every drawn card. */
export const templateFields = (look: TemplateLook): ProjectField[] => {
  const t = TEMPLATES[look];
  return [
    { k: "press", label: "Word on the button", ph: t.press, max: 16 },
    { k: "label", ...t.label },
    ...(t.extra ?? []),
    { k: "caps", label: "A line for each picture", ph: "Eid morning, all of us\nThe tunnel by the river", max: 1600, area: true, hint: "One per line, in the pictures' order. It takes the subtitle's place while that picture shows. Leave a line empty to skip a picture." },
    { k: "q2", label: "Button that turns the card over", ph: "Story", max: 10 },
  ];
};
export const templateWord = (look: TemplateLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || (k === "press" ? TEMPLATES[look].press : k === "q2" ? "Story" : TEMPLATES[look].extra?.find((f) => f.k === k)?.ph ?? "");
/** What an entry's own page says of its list. */
export const templateFacts = (look: string, rows: Row[] | undefined): [string, string][] => (isTemplate(look) && rows?.length ? [[TEMPLATES[look].rows.many, rows.map((r) => [r.t, r.s].filter(Boolean).join(": ")).join(" · ")]] : []);

/**
 * The shelf: which section layouts have a collection, and for the older designs what each is good for. `about` are what a design suits, by the section's own
 * list (lib/scrapItem.ts for Life, lib/meMotif.ts for Me, lib/madeMotif.ts for Made, lib/ideaMotif.ts for Influences, lib/feedMotif.ts for Feed, lib/growthMotif.ts for Growth, lib/tripMotif.ts for Adventures), and `pics` how many pictures it's at its best with, which put the likely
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
  study: {
    library: { good: IDEA_TEMPLATES.library.good, about: ["book", "word", "teacher"], pics: [0, 12] },
    wanted: { good: IDEA_TEMPLATES.wanted.good, about: ["person", "teacher"], pics: [0, 8], lend: true },
    clapper: { good: IDEA_TEMPLATES.clapper.good, about: ["film", "talk"], pics: [0, 12] },
    tuner: { good: IDEA_TEMPLATES.tuner.good, about: ["music", "talk"], pics: [0, 12], lend: true },
    clues: { good: IDEA_TEMPLATES.clues.good, about: ["mind", "web", "secret", "past"], pics: [0, 12] },
    domino: { good: IDEA_TEMPLATES.domino.good, about: ["idea", "money", "home"], pics: [0, 12], lend: true },
    shred: { good: "News, or a hot take torn to strips", about: ["news"], pics: [0, 1], lend: true },
    studio: { good: "A podcast, an interview, a long talk", about: ["talk"], pics: [0, 1], lend: true },
    mirrorink: { good: "A secret, a riddle, an old master", about: ["secret", "past"], pics: [0, 1] },
    tank: { good: "What something really costs", about: ["money"], pics: [0, 1] },
    retro: { good: "Somebody's story, typed line by line", about: ["person", "tech"], pics: [0, 1] },
    orb: { good: "Privacy, secrets, who's watching", about: ["web", "secret"], pics: [0, 1] },
    coil: { good: "An inventor, science, energy", about: ["science", "space"], pics: [0, 1] },
    dots: { good: "A habit: hours a day, days a year", about: ["mind"], pics: [0, 1] },
    muncher: { good: "Anything that's being used up", about: ["tech"], pics: [0, 1] },
    book: { good: "One book, its cover as the whole card", about: ["book"], pics: [0, 1], lend: true },
    player: { good: "A sound or a video people can play", about: ["music", "film", "talk"], pics: [0, 1] },
    portrait: { good: "One person, in a frame on the wall", about: ["person", "teacher"], pics: [1, 1] },
    phone: { good: "Something from the internet", about: ["web", "news"], pics: [0, 1] },
    note: { good: "Any thought, in plain words", about: ["any", "idea", "word"], pics: [0, 1] },
  },
  comic: {
    panels: { good: FEED_TEMPLATES.panels.good, about: ["joke", "talk", "work", "class"], pics: [0, 4] },
    either: { good: FEED_TEMPLATES.either.good, about: ["ask", "food"], pics: [0, 12] },
    cooker: { good: FEED_TEMPLATES.cooker.good, about: ["rant", "work", "net"], pics: [0, 6] },
    mike: { good: FEED_TEMPLATES.mike.good, about: ["news", "joke"], pics: [0, 12], lend: true },
    station: { good: FEED_TEMPLATES.station.good, about: ["plan", "late", "night"], pics: [0, 6] },
    ballot: { good: FEED_TEMPLATES.ballot.good, about: ["ask", "food", "film"], pics: [0, 1] },
    rooftop: { good: "A win or a loss you still feel", about: ["ball"], pics: [0, 1] },
    spindoor: { good: "Things you once believed, and now", about: ["mind"], pics: [0, 0] },
    lastapp: { good: "Which one would you keep?", about: ["net", "ask"], pics: [0, 0] },
    nightroad: { good: "A poem, line by line", about: ["word", "night"], pics: [0, 0] },
    cassette: { good: "A song on repeat", about: ["song"], pics: [0, 1] },
    foggy: { good: "A mood, a rainy day", about: ["city", "mind"], pics: [0, 1] },
    rollcall: { good: "A habit, day by day", about: ["class", "plan"], pics: [0, 1] },
    paperbin: { good: "Thoughts to throw away", about: ["mind", "word"], pics: [0, 1] },
    pinball: { good: "Many ideas at once: people can play it", about: ["mind", "game"], pics: [0, 0] },
    cutter: { good: "Two films, two cuts, two styles", about: ["film"], pics: [0, 1] },
    wrestle: { good: "Two that fight it out", about: ["ask", "film"], pics: [0, 1] },
    stand: { good: "Two teams, two players", about: ["ball"], pics: [0, 1] },
    buzzer: { good: "Something on your phone, yes or no", about: ["net"], pics: [0, 1] },
    blackout: { good: "Would you rather: this or that", about: ["ask", "night"], pics: [0, 1] },
    say: { good: "Any thought, in a speech bubble", about: ["any", "talk"], pics: [0, 1] },
    hot: { good: "A hot take, shouted", about: ["rant"], pics: [0, 1] },
    poem: { good: "A poem under a night sky", about: ["word"], pics: [0, 1] },
    stuck: { good: "A saying, on the fridge", about: ["word", "food"], pics: [0, 1] },
    loop: { good: "A song and its cover", about: ["song"], pics: [0, 1] },
    vibe: { good: "The mood right now", about: ["mind"], pics: [0, 1] },
    dump: { good: "Many small thoughts", about: ["mind"], pics: [0, 1] },
    chaos: { good: "A few loud words", about: ["mind"], pics: [0, 1] },
    quick: { good: "A question with an answer to reveal", about: ["ask"], pics: [0, 1] },
    scale: { good: "Overrated or underrated", about: ["ask", "film"], pics: [0, 0] },
    vs: { good: "One against the other", about: ["ask", "ball"], pics: [0, 0] },
    slash: { good: "Three choices", about: ["ask"], pics: [0, 0] },
    quad: { good: "Four choices", about: ["ask"], pics: [0, 0] },
    buttons: { good: "Any number of choices, or a poll with a picture", about: ["ask"], pics: [0, 1] },
  },
  awards: {
    medalrack: { good: GROWTH_TEMPLATES.medalrack.good, about: ["win", "race", "ball"], pics: [0, 12], lend: true },
    striker: { good: GROWTH_TEMPLATES.striker.good, about: ["count", "gym"], pics: [0, 6] },
    jacket: { good: GROWTH_TEMPLATES.jacket.good, about: ["tool", "cert", "team", "code"], pics: [0, 12] },
    marks: { good: GROWTH_TEMPLATES.marks.good, about: ["class", "lang", "job"], pics: [0, 6] },
    height: { good: GROWTH_TEMPLATES.height.good, about: ["year", "job"], pics: [0, 12], lend: true },
    summit: { good: GROWTH_TEMPLATES.summit.good, about: ["goal", "book"], pics: [0, 12], lend: true },
    journal: { good: "A paper, with its authors and a citation", about: ["paper"], pics: [0, 1] },
    framed: { good: "A certificate worth a frame", about: ["cert"], pics: [1, 1], lend: true },
    pressrun: { good: "News about you, a photo per edition", about: ["win", "team"], pics: [1, 6] },
    polaris: { good: "A certificate under the night sky", about: ["team", "cert"], pics: [0, 2], lend: true },
    tapin: { good: "The job you have now", about: ["job"], pics: [0, 1] },
    brainscan: { good: "Student life, and what's in your head", about: ["class"], pics: [0, 1] },
    matcher: { good: "Research with old pages or pictures", about: ["paper", "ai"], pics: [0, 1] },
    racebib: { good: "A race you ran, a photo per stop", about: ["race"], pics: [0, 6] },
    hundred: { good: "Many small wins, a square for each", about: ["count", "code"], pics: [0, 0] },
    oldbadge: { good: "A job that's over", about: ["job"], pics: [0, 1] },
    trophy: { good: "Something you're proud of", about: ["win"], pics: [0, 1] },
    cert: { good: "Any certificate or course", about: ["cert", "tool"], pics: [0, 1] },
    paper: { good: "A paper or a publication", about: ["paper"], pics: [0, 1] },
    id: { good: "A job, bright", about: ["job"], pics: [0, 1] },
    plate: { good: "A job, faded", about: ["job"], pics: [0, 1] },
    student: { good: "A school, college or university", about: ["class"], pics: [0, 1] },
    medal: { good: "Any news, in one front page", about: ["win", "star"], pics: [0, 1] },
    crack: { good: "Something hard you got through", about: ["goal"], pics: [0, 1] },
  },
  tickets: {
    packcase: { good: TRIP_TEMPLATES.packcase.good, about: ["bag", "crew"], pics: [0, 12], lend: true },
    planewin: { good: TRIP_TEMPLATES.planewin.good, about: ["fly", "city"], pics: [0, 12], lend: true },
    ferry: { good: TRIP_TEMPLATES.ferry.good, about: ["river", "sea"], pics: [0, 12] },
    stampbook: { good: TRIP_TEMPLATES.stampbook.good, about: ["city", "walk", "dream"], pics: [0, 12] },
    milepost: { good: TRIP_TEMPLATES.milepost.good, about: ["road", "ride", "hill"], pics: [0, 12], lend: true },
    keyrack: { good: TRIP_TEMPLATES.keyrack.good, about: ["stay", "city"], pics: [0, 12] },
    campfire: { good: "A night outdoors with friends, a log per photo", about: ["camp", "crew"], pics: [1, 12], lend: true },
    raft: { good: "Green water, rocks, a slow boat", about: ["river", "hill", "forest"], pics: [1, 12], lend: true },
    sandwave: { good: "The sea: visitors write in the sand", about: ["sea"], pics: [1, 12], lend: true },
    busdoor: { good: "City rides, a photo or a film in the doorway", about: ["bus", "city"], pics: [1, 6], lend: true },
    trainroof: { good: "Trains by night", about: ["train"], pics: [1, 8], lend: true },
    bagpath: { good: "Many photos of one journey, a bag for each", about: ["bag", "crew", "bus"], pics: [3, 30], lend: true },
    freefall: { good: "A list of dreams, each at its own height", about: ["dream"], pics: [0, 0] },
    clawgame: { good: "A list of dreams, one grabbed a press", about: ["dream"], pics: [0, 0] },
    jeepclimb: { good: "A plan, step by step up a hill", about: ["hill", "road"], pics: [0, 0] },
    rushdoors: { good: "Rush hour", about: ["train", "city"], pics: [0, 0] },
    ticket: { good: "Any trip, with its details", about: ["fly", "sea", "hill"], pics: [0, 1] },
    camera: { good: "A quest, or something you filmed", about: ["walk"], pics: [0, 1] },
    bucket: { good: "Tick lines on a notepad", about: ["dream"], pics: [0, 1] },
    polaroid: { good: "One photo you love", about: ["crew"], pics: [1, 1], lend: true },
    postcard: { good: "A moment and a few words", about: ["city", "walk"], pics: [0, 1], lend: true },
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
