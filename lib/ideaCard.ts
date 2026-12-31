/**
 * G4's drawn cards (2026-12-31, the owner: "do what we did to me section with its own theme and idea… keep them as they can be used for later as template"):
 * every influence is a small experiment, touched before it's read: a page that puts itself back together, a podcast studio, backwards writing under a mirror,
 * a tank each question drains, a computer from the nineties, a stone that sees who's looking, a lightning coil, a year in dots, a machine that eats books.
 * They're Study shelf looks like the older five (lib/studyItem.ts, `items.study.look`), only ever chosen by hand under Looks like, and stand on the same shelf
 * under the same lamp. What a card says beyond its title, line, pictures and buttons is its Card details, kept with the other drawn cards' in
 * `items.card.more` (lib/projectCard.ts). Drawn by components/site/IdeaCard.tsx, styled in app/ideas.css, moved by components/site/ideasEngine.ts.
 */
import type { MoreKey, ProjectField, ProjectMore } from "./projectCard";
import { linesOf } from "./projectCard";

export const IDEA_LOOKS = [
  ["shred", "Shredded page"],
  ["studio", "Podcast studio"],
  ["mirrorink", "Mirror writing"],
  ["tank", "Water tank"],
  ["retro", "Computer from the 90s"],
  ["orb", "Seeing stone"],
  ["coil", "Lightning coil"],
  ["dots", "A year in dots"],
  ["muncher", "Hungry machine"],
] as const;
export type IdeaLook = (typeof IDEA_LOOKS)[number][0];
export const isIdeaLook = (look: string): look is IdeaLook => IDEA_LOOKS.some(([k]) => k === look);

export const IDEA_HINTS: Record<IdeaLook, string> = {
  shred: "A page with the first picture and one sentence on it. A press shreds it, and the next one slides the strips back together. Good for news or a hot take.",
  studio: "A podcast studio: the first picture is the cover, and each press on the mic brings up the next thing they talk about. It plays no sound; put the episode's link under Buttons.",
  mirrorink: "A sentence written backwards on old paper, and a mirror that follows the mouse or a finger to read it. Good for a secret, a riddle or a quote.",
  tank: "A tank that every question drains a little, until it's empty. Good for anything that costs more than it seems.",
  retro: "A cream computer from the nineties: Enter types the next line of somebody's story. The first picture is open in a window beside it.",
  orb: "A dark glass stone that says what it sees when it's touched. It can tell visitors about their own screen, worked out on their device and never sent.",
  coil: "A coil whose lightning jumps to the mouse or a finger. The first picture hangs in a frame beside it. Good for an inventor, science or energy.",
  dots: "Every day of a year as a dot. A slider of hours a day shows how many of those days go to it. Good for any habit.",
  muncher: "A machine that eats books, chews and spits paper. Good for anything that's being used up.",
};

const KICK: ProjectField = { k: "kick", label: "Small label above the title", ph: "Its Subsection", max: 40, hint: "Left empty, it's the Subsection." };
const TRY = (ph: string): ProjectField => ({ k: "try", label: "Label on the shelf", ph, max: 26, hint: "Tells people what to do with the card." });
export const IDEA_FIELDS: Record<IdeaLook, ProjectField[]> = {
  shred: [
    { k: "secret", label: "What the page says", ph: "Shredding me won't help.", max: 110, area: true },
    { k: "q1", label: "Button on a whole page", ph: "Shred it", max: 14 },
    { k: "q2", label: "Button on a shredded one", ph: "Put it back", max: 14 },
    TRY("Shred the page"), KICK,
  ],
  studio: [
    { k: "says", label: "What they talk about", ph: "The first galaxies\nWhat animals feel", max: 480, area: true, hint: "One per line, up to eight. Each press on the mic brings up the next." },
    TRY("Press the mic"), KICK,
  ],
  mirrorink: [
    { k: "secret", label: "What's written backwards", ph: "If you can read this, you found the mirror.", max: 110, area: true, hint: "Type it the normal way; the card turns it around." },
    TRY("Move the mirror"), KICK,
  ],
  tank: [
    { k: "says", label: "What people ask", ph: "Write my essay.\nWhat should I cook?", max: 480, area: true, hint: "One per line, up to eight. Each one drains the tank, and the last empties it." },
    { k: "a1", label: "What it says when it's empty", ph: "That's the tank empty.", max: 60 },
    { k: "label", label: "What's in the tank", ph: "Water", max: 14 },
    { k: "q1", label: "Button", ph: "Ask it", max: 12 },
    { k: "q2", label: "Button when it's empty", ph: "Fill it up", max: 12 },
    { k: "note", label: "Small note beside the button", ph: "A picture of the idea, not a measurement.", max: 70 },
    TRY("Ask it something"), KICK,
  ],
  retro: [
    { k: "says", label: "What comes up on the screen", ph: "1991 Writes the Linux kernel\n2005 Builds Git", max: 480, area: true, hint: "One line each time Enter is pressed, up to six. Short ones read best." },
    { k: "name", label: "Name of the window", ph: "story.txt", max: 14 },
    TRY("Press Enter"), KICK,
  ],
  orb: [
    { k: "say", label: "On the stone before it's touched", ph: "Touch me.", max: 50 },
    { k: "says", label: "What it sees", ph: "You're on {device}.\nIt's {time} where you are.", max: 480, area: true, hint: "One line per touch, up to eight. {device}, {time}, {language}, {screen}, {place} and {minutes} become the visitor's own, worked out on their device. A line without them stays as you wrote it." },
    { k: "note", label: "Small note beside the buttons", ph: "Worked out on your own device. Nothing is sent.", max: 70 },
    TRY("Touch the stone"), KICK,
  ],
  coil: [{ k: "press", label: "Word on the button", ph: "Switch it on", max: 14 }, TRY("Catch the lightning"), KICK],
  dots: [
    { k: "num", label: "Hours a day to start with", ph: "5", max: 4, hint: "From 0 to 12." },
    { k: "label", label: "What takes them", ph: "on your phone", max: 24, hint: "It reads: 5 hours a day on your phone." },
    TRY("Slide the hours"), KICK,
  ],
  muncher: [
    { k: "says", label: "What it says after each bite", ph: "Tasty. What was it about?\nMore, please.", max: 480, area: true, hint: "One per line, up to eight. The first is what it says before it's fed." },
    { k: "shelf", label: "Names on the books", ph: "History\nPoems\nMaps", max: 160, area: true, hint: "One per line, up to ten." },
    { k: "press", label: "Word on the button", ph: "Feed it", max: 12 },
    { k: "label", label: "What it counts", ph: "Books eaten", max: 20 },
    TRY("Feed it a book"), KICK,
  ],
};

/** Words of the design itself, used when their box is empty. Nothing here claims anything about the owner or the subject. */
const WORDS: Record<IdeaLook, ProjectMore> = {
  shred: { q1: "Shred it", q2: "Put it back", try: "Shred the page" },
  studio: { try: "Press the mic" },
  mirrorink: { try: "Move the mirror" },
  tank: { says: "Write my essay.\nWhat should I cook?\nDraw me a cat in space.\nIs it going to rain?\nTell me a joke.", a1: "That's the tank empty.", label: "Water", q1: "Ask it", q2: "Fill it up", note: "A picture of the idea, not a measurement.", try: "Ask it something" },
  retro: { name: "story.txt", try: "Press Enter" },
  orb: { say: "Touch me.", says: "You're on {device}.\nIt's {time} where you are.\nYou read in {language}.\nYour clock is set to {place}.\nYour screen is {screen}.\nYou've been here for {minutes}.\nI never asked. You never noticed.", note: "Worked out on your own device. Nothing is sent.", try: "Touch the stone" },
  coil: { press: "Switch it on", try: "Catch the lightning" },
  dots: { num: "5", label: "on your phone", try: "Slide the hours" },
  muncher: { says: "Got any old books?\nTasty. What was it about?\nMore, please.", shelf: "History\nPoems\nLetters\nMaps\nScience", press: "Feed it", label: "Books eaten", try: "Feed it a book" },
};
export const ideaOf = (look: IdeaLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || WORDS[look][k] || "";

const MONTHS: [string, number][] = [["January", 31], ["February", 28], ["March", 31], ["April", 30], ["May", 31], ["June", 30], ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31]];
export const HOURS_MAX = 12;
export const hoursOf = (text: string) => { const n = parseFloat(text); return Number.isFinite(n) ? Math.max(0, Math.min(HOURS_MAX, Math.round(n * 2) / 2)) : 5; };
/** What some hours a day come to in a year of 365 days: whole days of 24 hours, and the last of them if they were taken one after another from 1 January. */
export function yearOf(hours: number): { days: number; until: string } {
  const days = Math.round((hours * 365) / 24);
  let left = days;
  for (const [name, n] of MONTHS) { if (left <= n) return { days, until: days ? `That's 1 January to ${left} ${name}, day and night.` : "The whole year is yours." }; left -= n; }
  return { days, until: "" };
}
/** The first `n` days of the year as dots, a row per month: a path of nothing but round line ends. */
export function dotsPath(n: number): string {
  let out = "", left = n;
  MONTHS.forEach(([, len], m) => { for (let d = 0; d < Math.min(left, len); d++) out += `M${20 + d * 10} ${6 + m * 10}h0`; left = Math.max(0, left - len); });
  return out;
}
export const MONTH_LETTERS = MONTHS.map(([n]) => n[0]);

/** The older shelf object an entry's own page is drawn as: the page keeps the look it had before the card in the row became an experiment. */
export const IDEA_PAGE: Record<IdeaLook, "book" | "player" | "portrait" | "phone" | "note"> = { shred: "phone", studio: "player", mirrorink: "note", tank: "phone", retro: "portrait", orb: "note", coil: "portrait", dots: "player", muncher: "note" };

export function ideaFacts(look: string, more: ProjectMore | undefined): [string, string][] {
  if (look !== "studio" || !more?.says?.trim()) return [];
  return [["They talk about", linesOf(more.says, 8).join(" · ")]];
}
