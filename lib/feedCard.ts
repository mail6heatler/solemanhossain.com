/**
 * G5's drawn cards (2027-01-01, the owner: "the existing card can be more good… build all 14 cards"): the comic strip's thoughts as things that answer when
 * someone presses them, with Mini Shourobh as their hero: a video editor, an arm wrestle with a robot, pigeons on a roof at dawn, a stand of two crowds, a
 * revolving door, a buzzing phone, two switches, the last app, a poem walked line by line, a cassette and a pencil, a foggy bus window, an attendance register,
 * crumpled thoughts, pinball inside a head. They're comic panels like the older ones (lib/comicItem.ts, `items.comic.look`), only ever chosen by hand under
 * Looks like. Five are polls: the votes move the drawing itself. What a card says beyond its title, story, pictures and options is its Card details, kept with
 * the other drawn cards' in `items.card.more` (lib/projectCard.ts). Drawn by components/site/FeedCard.tsx and FeedPoll.tsx, styled in app/feed.css, moved by
 * components/site/feedEngine.ts.
 */
import type { MoreKey, ProjectField, ProjectMore } from "./projectCard";
import { linesOf } from "./projectCard";

export const FEED_POSTS = [
  ["rooftop", "Pigeons on a roof"],
  ["spindoor", "Revolving door"],
  ["lastapp", "The last app"],
  ["nightroad", "Night road, for a poem"],
  ["cassette", "Cassette and pencil"],
  ["foggy", "Foggy bus window"],
  ["rollcall", "Attendance register"],
  ["paperbin", "Crumpled thoughts"],
  ["pinball", "Pinball in a head"],
] as const;
/** the ones people vote on: how many options each can hold */
export const FEED_POLLS = [
  ["cutter", "Video editor", 2, 2],
  ["wrestle", "Arm wrestling a robot", 2, 2],
  ["stand", "A stand of two crowds", 2, 2],
  ["buzzer", "Buzzing phone", 2, 2],
  ["blackout", "Two switches", 2, 2],
] as const;
export type FeedPost = (typeof FEED_POSTS)[number][0];
export type FeedPollLook = (typeof FEED_POLLS)[number][0];
export type FeedLook = FeedPost | FeedPollLook;
export const FEED_LOOKS: readonly (readonly [FeedLook, string])[] = [...FEED_POSTS, ...FEED_POLLS.map(([k, n]) => [k, n] as const)];
export const isFeedPost = (look: string): look is FeedPost => FEED_POSTS.some(([k]) => k === look);
export const isFeedPoll = (look: string): look is FeedPollLook => FEED_POLLS.some(([k]) => k === look);
export const isFeedLook = (look: string): look is FeedLook => isFeedPost(look) || isFeedPoll(look);
/** the longest option that fits a button in these drawings */
export const FEED_WORD_MAX = 22;

export const FEED_HINTS: Record<FeedLook, string> = {
  cutter: "A video editor with a film track and a song track. A vote sets how long each clip is, and the edit plays on the beat or just misses it. The first picture is what's on its screen.",
  wrestle: "A robot arm wrestles Mini Shourobh, first option against second. Every vote pushes the arms over to that side.",
  stand: "A stadium stand shared by two crowds. The line between them moves with the votes, but neither side ever disappears. The first picture is on the big screen.",
  buzzer: "A phone that won't stop buzzing on a table. The first option pushes it over the edge, the second pulls it back by its cable.",
  blackout: "A room at night with two real switches: the first option takes the Wi-Fi, the second the light and the fan.",
  rooftop: "Mini Shourobh on a roof at dawn. One button lets a white pigeon fly up into the light, the other puts one more stone in the basket on his shoulder.",
  spindoor: "A revolving door: an old search goes in, and a full question comes out the other side. Each push is the next pair.",
  lastapp: "A phone full of apps. Save one and the rest fall off; then your own answer shows, which is the card's story.",
  nightroad: "A man on a village road at night. Each press he walks on and the next line of the poem lights up, until the sun is up at the last. The lines are the card's story.",
  cassette: "A cassette rewound with a pencil, counting every time. It plays no sound; put the song's link under Buttons.",
  foggy: "A bus window on a foggy morning that people wipe with the mouse or a finger. The first picture is what's outside; without one it's a winter street.",
  rollcall: "An attendance register with two names: one who turns up every day and one who hardly does. Every press is another morning.",
  paperbin: "Thoughts crumpled into paper balls. Open one, read it, and it goes in the bin. Each line of the card's story is one.",
  pinball: "A pinball table inside Mini Shourobh's head, which people can really play. The words of the title are the bumpers.",
};

const KICK: ProjectField = { k: "kick", label: "Caption in the corner", ph: "Its Subsection", max: 34, hint: "Left empty, it's the Subsection." };
export const FEED_FIELDS: Record<FeedLook, ProjectField[]> = {
  cutter: [{ k: "name", label: "Name of the file", ph: "final_final_v7.mp4", max: 24 }, KICK],
  wrestle: [{ k: "say", label: "What the robot says", ph: "I read every book you didn't.", max: 44 }, { k: "a1", label: "What Mini Shourobh says back", ph: "I still have your plug.", max: 44 }, KICK],
  stand: [{ k: "num", label: "Number over the first crowd", ph: "10", max: 3 }, { k: "label", label: "Number over the second crowd", ph: "7", max: 3 }, KICK],
  buzzer: [{ k: "says", label: "Messages that come in", ph: "Where are you?\nSeen 9:41??\nHello??", max: 200, area: true, hint: "One per line, up to six. Short ones read best." }, KICK],
  blackout: [{ k: "a1", label: "What he says without Wi-Fi", ph: "It's still loading.", max: 34 }, { k: "say", label: "What he says in the dark", ph: "Current gese!", max: 34 }, KICK],
  rooftop: [{ k: "good", label: "Button that lets a pigeon fly", ph: "A win", max: 14 }, { k: "bad", label: "Button that adds a stone", ph: "A loss", max: 14 }, KICK],
  spindoor: [
    { k: "says", label: "What goes in and what comes out", ph: "laptop price bd > I have 60,000 taka and edit videos. Which laptop?", max: 480, area: true, hint: "One pair per line, up to six: the old words, then > and the new ones." },
    { k: "head", label: "Over what goes in", ph: "Then", max: 12 }, { k: "now", label: "Over what comes out", ph: "Now", max: 12 }, { k: "press", label: "Word on the button", ph: "Push the door", max: 16 }, KICK,
  ],
  lastapp: [
    { k: "says", label: "Apps on the phone", ph: "Chat\nMaps\nCamera\nMusic", max: 200, area: true, hint: "One per line, up to eight. Their pictures follow their names." },
    { k: "good", label: "The one you'd save", ph: "Camera", max: 14 }, { k: "say", label: "What Mini Shourobh asks first", ph: "You first. Tap the one you'd save.", max: 60 }, { k: "press", label: "Button that brings them back", ph: "Bring them back", max: 16 }, KICK,
  ],
  nightroad: [{ k: "press", label: "Word on the button", ph: "Walk on", max: 16 }, KICK],
  cassette: [{ k: "name", label: "Small print on the label", ph: "Side A", max: 18 }, { k: "label", label: "What it counts", ph: "Played", max: 16 }, { k: "press", label: "Word on the button", ph: "Rewind it", max: 16 }, KICK],
  foggy: [{ k: "say", label: "Written in the fog", ph: "7 AM", max: 14 }, { k: "label", label: "Sticker on the frame", ph: "হাত ও মাথা বাইরে রাখবেন না", max: 40 }, KICK],
  rollcall: [
    { k: "good", label: "Who's there every day", ph: "Discipline", max: 14 }, { k: "bad", label: "Who hardly ever is", ph: "Motivation", max: 14 },
    { k: "head", label: "Printed at the top", ph: "Attendance", max: 20 }, { k: "press", label: "Word on the button", ph: "Next morning", max: 16 }, KICK,
  ],
  paperbin: [{ k: "press", label: "Word on the button", ph: "Next thought", max: 16 }, { k: "a1", label: "When they're all in the bin", ph: "Head empty. Finally.", max: 34 }, KICK],
  pinball: [{ k: "press", label: "Word on the button", ph: "Launch", max: 12 }, { k: "label", label: "What it counts", ph: "Thoughts", max: 14 }, KICK],
};

/** Words of the design itself, used when their box is empty. Nothing here claims anything about the owner or the subject. */
const WORDS: Record<FeedLook, ProjectMore> = {
  cutter: { name: "final_final_v7.mp4" },
  wrestle: { say: "I read every book you didn't.", a1: "I still have your plug." },
  stand: { num: "10", label: "7" },
  buzzer: { says: "Where are you?\nSeen 9:41??\nHello??\nCall me back\nU there?" },
  blackout: { a1: "It's still loading.", say: "Current gese!" },
  rooftop: { good: "A win", bad: "A loss" },
  spindoor: { says: "laptop price bd > I have 60,000 taka and I edit videos. Which laptop, and why that one?\nhow to sleep fast > I drink cha at 11 and wake at 7. Fix my evening, hour by hour.", head: "Then", now: "Now", press: "Push the door" },
  lastapp: { says: "Chat\nMaps\nCamera\nMusic\nBank\nGames\nMail\nVideo", say: "You first. Tap the one you'd save.", press: "Bring them back" },
  nightroad: { press: "Walk on" },
  cassette: { name: "Side A", label: "Played", press: "Rewind it" },
  foggy: { say: "7 AM", label: "হাত ও মাথা বাইরে রাখবেন না" },
  rollcall: { good: "Discipline", bad: "Motivation", head: "Attendance", press: "Next morning" },
  paperbin: { press: "Next thought", a1: "Head empty. Finally." },
  pinball: { press: "Launch", label: "Thoughts" },
};
export const feedOf = (look: FeedLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || WORDS[look][k] || "";

/** "old words > new words", a pair per line; a line without the sign is only what comes out. */
export const pairsOf = (text: string): [string, string][] => linesOf(text, 6).map((x) => { const [a, ...b] = x.split(/\s*(?:>|→)\s*/); return b.length ? [a, b.join(" ")] : ["", a]; });

/** The word that bursts on the card at its moment, or when someone votes, unless the owner typed one (Sound effect). A quiet card has none. */
export const FEED_SFX: Partial<Record<FeedLook, string>> = {
  cutter: "Cut!", wrestle: "Crunch!", stand: "Goal!", buzzer: "Bzzz!", blackout: "Click!", rooftop: "Whoosh!", spindoor: "Whoosh!", lastapp: "Saved!", cassette: "Click!", rollcall: "Thud!", paperbin: "Swish!", pinball: "Ding!",
};

const APPS: [RegExp, string, string][] = [
  [/cam|photo|galler/, "camera", "#ff5a46"], [/chat|messag|messen|whats|talk/, "message", "#25b35f"], [/map|route|ride|uber|pathao/, "map-2", "#2f8fe8"], [/music|song|spot/, "music", "#8a4be0"],
  [/bank|money|pay|kash|nagad|wallet/, "coin", "#d3307c"], [/game|play/, "device-gamepad-2", "#f08a1d"], [/mail/, "mail", "#3b6fe0"], [/video|tube|film|reel|tok/, "video", "#d92c2c"],
  [/news/, "news", "#4a5568"], [/book|read|quran/, "book", "#1f8a63"], [/calend|date/, "calendar", "#e0453a"], [/note/, "notes", "#e2b019"], [/weather|cloud/, "cloud", "#3aa7d8"], [/clock|alarm/, "clock", "#2c2f3a"],
  [/shop|food|panda/, "package", "#e2567f"], [/phone|call/, "phone", "#2aa84a"], [/health|run|gym/, "barbell", "#12997f"],
];
/** an app's drawing and colour, from its name */
export const appOf = (name: string): [string, string] => { const a = APPS.find(([re]) => re.test(name.toLowerCase())); return a ? [a[1], a[2]] : ["apps", "#5b6478"]; };

/** The older panel an entry's own page is drawn as: the page keeps the look it had before the card in the row became one of these. */
export const FEED_PAGE: Record<FeedLook, "say" | "hot" | "poem" | "stuck" | "loop" | "vibe" | "dump" | "chaos" | "quick" | "scale" | "vs"> = {
  cutter: "vs", wrestle: "vs", stand: "vs", buzzer: "scale", blackout: "vs", rooftop: "hot", spindoor: "hot", lastapp: "quick", nightroad: "poem", cassette: "loop", foggy: "vibe", rollcall: "stuck", paperbin: "dump", pinball: "chaos",
};

export function feedFacts(look: string, more: ProjectMore | undefined): [string, string][] {
  if (look !== "spindoor" || !more?.says?.trim()) return [];
  return pairsOf(more.says).filter(([a]) => a);
}

/** The words on a pinball table's bumpers: the title's own, when they're few and short enough to be all of it. */
export function bumpersOf(title: string): { words: string[]; all: boolean } {
  const list = title.split(/[\s,·|/]+/).filter(Boolean), words = list.filter((w) => Array.from(w).length <= 10).slice(0, 6);
  return { words, all: words.length > 0 && words.length === list.length };
}
