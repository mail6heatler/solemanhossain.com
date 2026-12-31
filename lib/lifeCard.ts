/**
 * G7's drawn cards (2026-12-31, the owner: "card seems same… can you change the cards with everything editing and can be used for later new cards"): Life is
 * photos, so every card is another way to look through them, and each press brings out the next one: a tin trunk, a school shirt to sign, a campus lift,
 * a concert, a penalty kick, a tea stall at 2 a.m., a gym mirror over a barbell. The story is on the card's back: it turns over.
 * They're Scrapbook looks like the older four pages (lib/scrapItem.ts, `items.scrap.look`), only ever chosen by hand under Looks like. What a card says beyond
 * its title, line, pictures, story and buttons is its Card details, kept with the other drawn cards' in `items.card.more` (lib/projectCard.ts).
 * Drawn by components/site/LifeCard.tsx, styled in app/life.css, moved by components/site/lifeEngine.ts.
 */
import type { MoreKey, ProjectField, ProjectMore } from "./projectCard";

export const LIFE_LOOKS = [
  ["trunk", "Tin trunk of old photos"],
  ["shirt", "Signed school shirt"],
  ["lift", "Campus lift"],
  ["gig", "Concert stage"],
  ["turf", "Penalty kick"],
  ["tong", "Tea stall at night"],
  ["gym", "Gym mirror and barbell"],
] as const;
export type LifeLook = (typeof LIFE_LOOKS)[number][0];
export const isLifeLook = (look: string): look is LifeLook => LIFE_LOOKS.some(([k]) => k === look);

const TURNS = "The story is on its back: the Story button turns the card over.";
export const LIFE_HINTS: Record<LifeLook, string> = {
  trunk: `An old tin trunk with its lid open. Each press pulls the next picture out of it. ${TURNS}`,
  shirt: `A white school shirt, signed on the last day. Each press signs it with the visitor's own name and brings the next picture; they can draw on it too. Only that visitor ever sees what they wrote. ${TURNS}`,
  lift: `A lift with a floor for every picture, up to 30. Press a floor and the doors open on it; add a picture and there's a new floor. ${TURNS}`,
  gig: `A stage at night with the picture on the big screen. Each press plays the next song: the lights sweep and the hands go up. No sound. ${TURNS}`,
  turf: `A goal to shoot at, with a chair for a keeper. A goal brings the next picture and goes on the scoreboard. ${TURNS}`,
  tong: `A tea stall at night. Each press pours one more cha, moves the clock on and brings the next picture. ${TURNS}`,
  gym: `The picture in the gym's mirror over a barbell. Each press is one more rep and the next picture. The plates are the Ticked days; a day off stays an empty ring. ${TURNS}`,
};

const CAPS: ProjectField = { k: "caps", label: "A line for each picture", ph: "Eid morning, all of us\nThe tunnel by the river", max: 1600, area: true, hint: "One per line, in the pictures' order. It takes the subtitle's place while that picture shows. Leave a line empty to skip a picture." };
const PRESS = (ph: string): ProjectField => ({ k: "press", label: "Word on the button", ph, max: 16 });
const STORY: ProjectField = { k: "q2", label: "Button that turns the card over", ph: "Story", max: 10 };
export const LIFE_FIELDS: Record<LifeLook, ProjectField[]> = {
  trunk: [PRESS("Dig deeper"), { k: "label", label: "Painted on the trunk", ph: "Its Place", max: 18 }, CAPS, STORY],
  shirt: [
    PRESS("Sign it"),
    { k: "shelf", label: "Signatures already on it", ph: "Rafi\nTanvir\nKeep in touch!", max: 160, area: true, hint: "One per line, up to seven, short ones. Left empty, the shirt has scribbles nobody can read." },
    { k: "label", label: "On the pocket", ph: "Its Date", max: 22 }, CAPS, STORY,
  ],
  lift: [PRESS("Next floor"), { k: "label", label: "Plate over the doors", ph: "Its Date", max: 34 }, CAPS, STORY],
  gig: [PRESS("Next song"), { k: "label", label: "What it counts", ph: "Song", max: 10 }, CAPS, STORY],
  turf: [
    PRESS("Shoot"),
    { k: "name", label: "Your visitor, on the scoreboard", ph: "You", max: 10 },
    { k: "q1", label: "The keeper, on the scoreboard", ph: "The chair", max: 12 },
    { k: "a1", label: "When it goes in", ph: "Goal!", max: 16 },
    { k: "a2", label: "When it doesn't", ph: "Saved by a chair!", max: 22 }, CAPS, STORY,
  ],
  tong: [
    PRESS("One more cha"),
    { k: "label", label: "The stall's sign", ph: "চা", max: 14 },
    { k: "now", label: "The clock starts at", ph: "2:00", max: 5, hint: "Hours and minutes, like 2:00. Every cha takes a quarter of an hour." }, CAPS, STORY,
  ],
  gym: [PRESS("One more rep"), { k: "label", label: "What it counts", ph: "Reps", max: 10 }, CAPS, STORY],
};

/** Words of the design itself, used when their box is empty. */
const WORDS: Record<LifeLook, ProjectMore> = {
  trunk: { press: "Dig deeper" },
  shirt: { press: "Sign it" },
  lift: { press: "Next floor" },
  gig: { press: "Next song", label: "Song" },
  turf: { press: "Shoot", name: "You", q1: "The chair", a1: "Goal!", a2: "Saved by a chair!" },
  tong: { press: "One more cha", label: "চা", now: "2:00" },
  gym: { press: "One more rep", label: "Reps" },
};
export const lifeOf = (look: LifeLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || WORDS[look][k] || (k === "q2" ? "Story" : "");
/** The pictures' own lines, in order; an empty one leaves the subtitle standing. */
export const capsOf = (more: ProjectMore | undefined) => (more?.caps ?? "").split("\n").map((x) => x.trim().slice(0, 90)).slice(0, 30);
/** Minutes after midnight on the stall's clock. */
export function clockOf(text: string) {
  const m = /^(\d{1,2})[:.]?(\d{2})?$/.exec(text.trim());
  return m ? (Number(m[1]) % 24) * 60 + Math.min(59, Number(m[2] ?? 0)) : 120;
}

/** The older page an entry's own page is drawn as: it keeps the look it had before the card in the row changed. */
export const LIFE_PAGE: Record<LifeLook, "diary" | "ritual" | "snaps"> = { trunk: "snaps", shirt: "diary", lift: "diary", gig: "snaps", turf: "snaps", tong: "diary", gym: "ritual" };
