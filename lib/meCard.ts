/**
 * G1's drawn cards (2026-12-30, the owner: "no preview direct so it in site with keep option"): each entry in Me is the thing it's about, a toy in its box, a
 * poster in the dark, a magnet, a CD player, a book that looks back, an old TV, a poet's notebook, a perfume bottle. They're note looks like the others
 * (lib/cardLook.ts), only ever chosen by hand under Looks like, and built to be used again: a new song or show only needs a new title and picture.
 * What a card says beyond its title, line, pictures and buttons is its Card details, kept with the project cards' in `items.card.more` (lib/projectCard.ts).
 * Drawn by components/site/MeCard.tsx, styled in app/me.css, moved by components/site/meEngine.ts.
 */
import { PROJECT_FIELDS, PROJECT_HINTS, isProjectLook, linesOf, type MoreKey, type ProjectField, type ProjectLook, type ProjectMore } from "./projectCard";

export const ME_LOOKS = [
  ["toybox", "Toy in its box"],
  ["lantern", "Poster in the dark"],
  ["magnet", "Magnet"],
  ["discman", "CD player"],
  ["novel", "Book on a desk"],
  ["telly", "Old TV"],
  ["couplet", "Poet's notebook"],
  ["perfume", "Perfume bottle"],
] as const;
export type MeLook = (typeof ME_LOOKS)[number][0];
export const isMeLook = (look: string): look is MeLook => ME_LOOKS.some(([k]) => k === look);

export const ME_HINTS: Record<MeLook, string> = {
  toybox: "A toy still in its box: the first picture (or its own Photo) behind the plastic, a Try me button that makes it talk, and Date, Place and Mood printed on the pack.",
  lantern: "The first picture in the dark, lit by a lantern that follows the mouse or a finger. Good for a film, a series or a game.",
  magnet: "A magnet with two buttons: each one pulls in its own words. Good for something you believe.",
  discman: "A CD player: Play spins the disc and counts the repeats. The title is written on the disc by hand. It plays no real sound; put the song's link under Buttons.",
  novel: "A book that opens when it's pressed. Its cover is the first picture, or, with What the eye says filled in, a drawn cover whose eye follows the visitor.",
  telly: "An old TV: the dial goes from snow to a clear picture, and every picture is a channel.",
  couplet: "A page of a notebook that a pen writes on, one couplet after another.",
  perfume: "A perfume bottle that sprays when it's pressed. With a shelf of names, each spray is the next one.",
};

const KICK: ProjectField = { k: "kick", label: "Small label above the title", ph: "Its Subsection", max: 40, hint: "Left empty, it's the Subsection." };
export const ME_FIELDS: Record<MeLook, ProjectField[]> = {
  toybox: [
    { k: "says", label: "What it says when pressed", ph: "Hello! Batteries not included.", max: 480, area: true, hint: "One line each time, up to eight." },
    { k: "press", label: "Word on the button", ph: "Try me", max: 10 },
    { k: "stamp", label: "Warning on the tape", ph: "Handle with care", max: 26 },
    KICK,
  ],
  lantern: [{ k: "say", label: "Whisper in the dark", ph: "Shh.", max: 40 }, KICK],
  magnet: [
    { k: "q1", label: "First button", ph: "Good vibes", max: 14 },
    { k: "good", label: "Words it pulls in", ph: "Kindness, Luck, Calm", max: 70, hint: "Up to four, with commas between them." },
    { k: "a1", label: "What it says then", ph: "Bring calm, and calm finds you.", max: 60 },
    { k: "q2", label: "Second button", ph: "Bad vibes", max: 14 },
    { k: "bad", label: "Words that one pulls in", ph: "Drama, Stress, Excuses", max: 70, hint: "Up to four, with commas between them." },
    { k: "a2", label: "What it says then", ph: "Bring drama, and drama moves in.", max: 60 },
    KICK,
  ],
  discman: [{ k: "name", label: "Name on the player", ph: "Discman", max: 16 }, KICK],
  novel: [
    { k: "by", label: "Writer, on the cover", ph: "George Orwell", max: 34 },
    { k: "eye", label: "What the eye says", ph: "I'm watching you.", max: 40, hint: "Filled in, the cover is drawn with an eye that follows people. Empty, the cover is the first picture." },
    { k: "inside", label: "Inside the book", ph: "What you took from it", max: 110 },
    KICK,
  ],
  telly: [{ k: "now", label: "Where you are", ph: "Episode 4 of 10", max: 30, hint: "Two numbers become a row of blocks, filled up to the first." }, KICK],
  couplet: [
    { k: "verses", label: "Your couplets", ph: "First line\nSecond line\n- Who wrote it", max: 1400, area: true, hint: "An empty line starts the next one, up to twelve. A line starting with - is the poet's name." },
    KICK,
  ],
  perfume: [
    { k: "label", label: "Name on the bottle", ph: "Eau de You", max: 26 },
    { k: "shelf", label: "Your perfumes", ph: "One name per line", max: 300, area: true, hint: "Up to ten. Each spray puts the next name on the bottle; empty, it keeps the name above." },
    { k: "say", label: "Words in the air", ph: "Always wearing one.", max: 60 },
    { k: "press", label: "Word on the button", ph: "Spray", max: 10 },
    KICK,
  ],
};

/** Words of the design itself, used when their box is empty. Nothing here claims anything about the owner. */
const WORDS: Record<MeLook, ProjectMore> = {
  toybox: { press: "Try me", says: "Hello!" },
  lantern: {},
  magnet: { q1: "Good vibes", q2: "Bad vibes" },
  discman: { name: "Discman" },
  novel: {},
  telly: {},
  couplet: {},
  perfume: { press: "Spray" },
};
export const meOf = (look: MeLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || WORDS[look][k] || "";

export type Verse = { lines: string[]; by: string };
/** The notebook's couplets: an empty line between two, a line starting with a dash for the poet. */
export const versesOf = (text: string): Verse[] => text.split(/\n\s*\n/).map((v) => {
  const rows = v.split("\n").map((x) => x.trim()).filter(Boolean);
  return { lines: rows.filter((x) => !/^[-–—]\s/.test(x)).slice(0, 4), by: rows.find((x) => /^[-–—]\s/.test(x))?.replace(/^[-–—]\s+/, "") ?? "" };
}).filter((v) => v.lines.length).slice(0, 12);

/** "Episode 4 of 10" as [4, 10]; null when there's nothing to count. */
export function placeIn(text: string): [number, number] | null {
  const m = text.match(/(\d+)\D+(\d+)/), a = Number(m?.[1]), b = Number(m?.[2]);
  return m && b > 1 && b <= 30 && a <= b ? [a, b] : null;
}

/** The older card an entry's own page is drawn as: the page keeps the look it had before the card in the row became a drawing. */
const PAGE_OF: Record<MeLook, "manual" | "sign" | "story" | "fact"> = { toybox: "manual", lantern: "story", magnet: "sign", discman: "story", novel: "story", telly: "story", couplet: "fact", perfume: "fact" };
export const pageLookOf = <T extends string>(look: T) => (isMeLook(look) ? PAGE_OF[look] : look);

export function meFacts(look: string, more: ProjectMore | undefined): [string, string][] {
  if (!isMeLook(look)) return [];
  const v = (k: MoreKey) => more?.[k]?.trim() ?? "", out: [string, string][] = [];
  if (look === "telly" && v("now")) out.push(["Right now", v("now")]);
  if (look === "novel" && v("by")) out.push(["Written by", v("by")]);
  if (look === "perfume" && v("shelf")) out.push(["On the shelf", linesOf(v("shelf"), 10).join(" · ")]);
  return out;
}

/** Both sections' drawn cards, for the dashboard: does this look have Card details, and which boxes. */
export const isDrawnLook = (look: string): look is ProjectLook | MeLook => isProjectLook(look) || isMeLook(look);
export const drawnFields = (look: ProjectLook | MeLook): ProjectField[] => (isMeLook(look) ? ME_FIELDS[look] : PROJECT_FIELDS[look]);
export const DRAWN_HINTS: Record<string, string> = { ...PROJECT_HINTS, ...ME_HINTS };
