/**
 * G3's drawn cards (2027-01-01, the owner: "the pictures are ready in adventure folder make cards with them"): every trip is the thing you'd remember it by, and
 * it answers when pressed. Six go through the trip's pictures, one a press: a campfire, a bamboo raft, wet sand, a bus door, a train's roof, bags on a footpath;
 * four need none: a fall past every dream from space to the sea floor (lib/dreamFall.ts), a claw machine full of dreams, a jeep climbing to a place not seen yet, a metro's doors at rush hour. The story is on the card's back.
 * They're Adventures looks like the older five frames (TRIP_LOOKS in lib/cardLook.ts, `items.card.look`), only ever chosen by hand, and what a card says beyond
 * its title, line, pictures, story, tick lines and buttons is its Card details (`items.card.more`, lib/projectCard.ts).
 * Drawn by components/site/TravelCard.tsx, styled in app/travel.css, moved by components/site/travelEngine.ts.
 */
import type { TickLine } from "./tripPass";
import { linesOf, type MoreKey, type ProjectField, type ProjectMore } from "./projectCard";

export const TRAVEL_LOOKS = [
  ["campfire", "Campfire by the water"],
  ["raft", "Bamboo raft in a canyon"],
  ["sandwave", "Wet sand and a wave"],
  ["busdoor", "Open bus door"],
  ["trainroof", "Train roof at night"],
  ["bagpath", "Bags on the footpath"],
  ["freefall", "Fall from space to the sea"],
  ["clawgame", "Claw machine of dreams"],
  ["jeepclimb", "Jeep up the hill"],
  ["rushdoors", "Metro doors at rush hour"],
] as const;
export type TravelLook = (typeof TRAVEL_LOOKS)[number][0];
export const isTravelLook = (look: string): look is TravelLook => TRAVEL_LOOKS.some(([k]) => k === look);
/** the three that are made of a trip's tick lines */
export const isTicked = (k: string) => k === "freefall" || k === "clawgame" || k === "jeepclimb";

const TURNS = "The story is on its back: the Story button turns the card over.";
export const TRAVEL_HINTS: Record<TravelLook, string> = {
  campfire: `A campfire by the water at night. Each log thrown on makes it flare up and brings the next picture. ${TURNS}`,
  raft: `The picture is the sail of a bamboo raft between two rock walls. Each push of the pole goes deeper, to the next picture. ${TURNS}`,
  sandwave: `Wet sand under the picture. A press writes the visitor's own name in it, and they can draw there too; then a wave wipes it and leaves the next picture. Nothing they write is sent or kept. ${TURNS}`,
  busdoor: `The picture stands in a bus's open door. A press and the bus sways along the road; a video plays right there, with its sound. ${TURNS}`,
  trainroof: `Mini Shourobh on the roof of a train. He ducks under a bridge with every press and the next picture comes; its warning always shows. ${TURNS}`,
  bagpath: `A bag on the footpath for every picture, up to 30: press one and its picture comes out. Add a picture and there's one more bag. ${TURNS}`,
  freefall: `Mini Shourobh jumps from space and lands at a dream with every press, down to the sea floor. Each of the Tick lines hangs at its own height, found from its words; a ticked one has a flag. ${TURNS}`,
  clawgame: `A claw machine with a capsule for each of the Tick lines. It grabs one and shows what's inside, and now and then it slips, as they do. A ticked one is gold. ${TURNS}`,
  jeepclimb: `A jeep on a road up a hill, with a flag for each of the Tick lines; it starts from the last one that's ticked. At the top the sun comes up. ${TURNS}`,
  rushdoors: `A metro's doors that won't close, because there's always one more. Each press squeezes another person in. ${TURNS}`,
};

const CAPS: ProjectField = { k: "caps", label: "A line for each picture", ph: "The first morning\nEverybody, except the one with the camera", max: 1600, area: true, hint: "One per line, in the pictures' order. It takes the subtitle's place while that picture shows. Leave a line empty to skip a picture." };
const PRESS = (ph: string): ProjectField => ({ k: "press", label: "Word on the button", ph, max: 16 });
const STORY: ProjectField = { k: "q2", label: "Button that turns the card over", ph: "Story", max: 10 };
export const TRAVEL_FIELDS: Record<TravelLook, ProjectField[]> = {
  campfire: [PRESS("Throw a log"), { k: "label", label: "What it counts", ph: "Logs", max: 10 }, CAPS, STORY],
  raft: [PRESS("Push deeper"), CAPS, STORY],
  sandwave: [PRESS("Write my name"), { k: "label", label: "Written in the sand", ph: "Its Place", max: 16 }, CAPS, STORY],
  busdoor: [
    PRESS("Hold on"), { k: "a1", label: "Word on it while a video plays", ph: "Hop off", max: 16 },
    { k: "label", label: "Painted on the bus", ph: "Its Place", max: 16 }, { k: "note", label: "Small sign by the door", ph: "Hold tight", max: 24 }, CAPS, STORY,
  ],
  trainroof: [PRESS("Duck!"), { k: "note", label: "Warning on the train", ph: "Don't try this", max: 24, hint: "It always shows. Left empty, it says Don't try this." }, { k: "label", label: "What it counts", ph: "Bridges", max: 10 }, CAPS, STORY],
  bagpath: [PRESS("Next bag"), { k: "label", label: "Sign over the shop", ph: "Bus counter", max: 22 }, CAPS, STORY],
  freefall: [PRESS("Jump"), { k: "a1", label: "Word on it at the bottom", ph: "Back up", max: 16 }, CAPS, STORY],
  clawgame: [PRESS("Grab one"), { k: "label", label: "Lit sign on top", ph: "Dreams", max: 16 }, { k: "a2", label: "When it slips", ph: "It slipped. Try again.", max: 40 }, CAPS, STORY],
  jeepclimb: [PRESS("Drive up"), { k: "a1", label: "What it says at the top", ph: "The top. Look down.", max: 44 }, CAPS, STORY],
  rushdoors: [
    PRESS("Push in"),
    { k: "says", label: "What the lit board says", ph: "Doors closing\nPlease mind the backpack\nWhose elbow is this?", max: 300, area: true, hint: "One per line; each press is the next." },
    { k: "label", label: "What it counts", ph: "Inside", max: 10 }, CAPS, STORY,
  ],
};

/** Words of the design itself, used when their box is empty. Nothing here claims anything about the trip. */
const WORDS: Record<TravelLook, ProjectMore> = {
  campfire: { press: "Throw a log", label: "Logs" },
  raft: { press: "Push deeper" },
  sandwave: { press: "Write my name" },
  busdoor: { press: "Hold on", a1: "Hop off", note: "Hold tight" },
  trainroof: { press: "Duck!", note: "Don't try this", label: "Bridges" },
  bagpath: { press: "Next bag" },
  freefall: { press: "Jump", a1: "Back up" },
  clawgame: { press: "Grab one", label: "Dreams", a2: "It slipped. Try again." },
  jeepclimb: { press: "Drive up", a1: "The top. Look down." },
  rushdoors: { press: "Push in", label: "Inside", says: "Doors closing\nPlease mind the backpack\nWhose elbow is this?\nBreathe in, everybody\nDoors closing. Really, this time" },
};
export const travelOf = (look: TravelLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || WORDS[look][k] || (k === "q2" ? "Story" : "");
export const boardOf = (more: ProjectMore | undefined) => linesOf(travelOf("rushdoors", more, "says"), 12);

/** What's in the claw machine: a capsule per tick line, or one about the trip itself. */
export const dreamsOf = (ticks: TickLine[], title: string): TickLine[] => (ticks.length ? ticks : [{ text: title, done: false }]);

/** Where the capsules lie in the machine, from the bottom up: left and bottom in % of the glass, each 13% wide; the chute is on the right. */
export const PILE: [x: number, y: number][] = [[2, 1], [15.5, 0], [29, 1.5], [42.5, 0], [56, 1], [8.500, 15.500], [22, 16], [35.500, 15], [49, 16.500], [15, 30.500], [28.500, 31], [42, 30.500]];

/** The road up the hill, in % of its drawing (320 by 200), and a place on it: `f` is 0 at the foot and 1 at the top. Two places a little apart say which way the jeep points. */
export const ROAD: [x: number, y: number][] = [[10, 91], [40, 89], [74, 83], [84, 75], [72, 67], [44, 63], [24, 56], [24, 47], [42, 42], [62, 37], [66, 29], [56, 23], [49, 17]];
const LONG = ROAD.slice(1).map(([x, y], i) => Math.hypot((x - ROAD[i][0]) * 3.2, (y - ROAD[i][1]) * 2)), ALL = LONG.reduce((a, b) => a + b, 0);
export function roadAt(f: number): [x: number, y: number] {
  let left = Math.max(0, Math.min(1, f)) * ALL;
  for (let i = 0; i < LONG.length; i++) {
    if (left <= LONG[i]) { const t = left / LONG[i]; return [ROAD[i][0] + (ROAD[i + 1][0] - ROAD[i][0]) * t, ROAD[i][1] + (ROAD[i + 1][1] - ROAD[i][1]) * t]; }
    left -= LONG[i];
  }
  return ROAD[ROAD.length - 1];
}
/** Which way the jeep faces there (1 right, -1 left) and how much it leans. */
export function leanAt(f: number): [dir: 1 | -1, deg: number] {
  const [ax, ay] = roadAt(f - 0.03), [bx, by] = roadAt(f + 0.03), dx = (bx - ax) * 3.2, dy = (by - ay) * 2, dir = dx < 0 ? -1 : 1;
  return [dir, Math.max(-26, Math.min(26, (Math.atan2(dy, Math.abs(dx) || 0.001) * 180) / Math.PI)) * dir];
}

/** The older frame an entry's own page is drawn as: it keeps the look it had before the card in the row changed. */
export const TRAVEL_PAGE: Record<TravelLook, "ticket" | "camera" | "bucket" | "polaroid"> = {
  campfire: "ticket", raft: "ticket", sandwave: "ticket", busdoor: "camera", trainroof: "camera", bagpath: "polaroid", freefall: "bucket", clawgame: "bucket", jeepclimb: "bucket", rushdoors: "camera",
};
