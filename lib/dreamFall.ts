/**
 * The bucket list as a fall from space to the sea floor (2027-01-02, the owner: "go, build the space to sea floor one"; `freefall` in lib/travelCard.ts):
 * every tick line hangs at its own height, worked out from its words, so a dream added later finds its place by itself. What no word is known for floats by
 * as a hot-air balloon, in the middle of the sky. Drawn by components/site/fallArt.tsx and TravelCard.tsx, moved by components/site/travelEngine.ts.
 */
import type { TickLine } from "./tripPass";

/** what hangs there, how high (100 is space, 0 the sea floor), and its words; the first that fits wins, so the surest words come first */
const KINDS: [kind: string, high: number, words: RegExp][] = [
  ["rocket", 100, /\b(rockets?|space(ship|craft|walk)?|outer space|nasa|moon|mars|astronauts?|orbit|satellites?|zero gravity|aurora|northern lights)\b/i],
  ["skydive", 86, /\b(sky ?div\w*|parachut\w*|paraglid\w*|wingsuit\w*|jump (out of|from) (a|the) plane)\b/i],
  ["bungee", 76, /\b(bung[ey]e?\w*|zip ?lin\w*|cliff jump\w*|giant swing)\b/i],
  ["sunrise", 64, /\b(sunrises?|sunsets?|above the clouds|clouds?|sajek)\b/i],
  ["scuba", 0, /\b(scuba|snorkel\w*|div(e|es|ing)|corals?|under ?water|sharks?|whales?|dolphins?|sea ?floor|submarines?|great barrier reef)\b/i],
  ["camp", 14, /\b(camp\w*|tents?|islands?|beach(es)?|saint martin\S*|st\.? martin\S*|cox\S*|maldives|bonfires?)\b/i],
  ["boat", 10, /\b(boats?|ships?|sail\w*|cruises?|yachts?|kayak\w*|raft\w*|rivers?|surf(ing)?|swim\w*|oceans?|seas?)\b/i],
  ["snow", 58, /\b(snow\w*|ski(ing)?|ice|glaciers?|igloo|antarctica|iceland|winter)\b/i],
  ["peak", 54, /\b(trek\w*|hik(e|es|ing)|climb\w*|mountains?|hills?|peaks?|summits?|keokradong|tahjindong|everest|himalayas?|base camp|volcano\w*)\b/i],
  ["stadium", 44, /\b(messi|ronaldo|neymar|football|soccer|cricket|stadiums?|world cup|match(es)?|final|camp nou|wembley|olympics?)\b/i],
  ["stage", 42, /\b(concerts?|sing\w*|songs?|guitars?|piano|bands?|festivals?|on stage|perform\w*|coldplay|tomorrowland|danc\w*)\b/i],
  ["run", 36, /\b(marathons?|run(ning)?|race|triathlon|ironman|\d+ ?k(m|ms)?|cycl\w*|walk)\b/i],
  ["map", 30, /\b(divisions?|districts?|64|bangladesh)\b/i],
  ["world", 48, /\b(travel\w*|trips?|tours?|world|countr(y|ies)|continents?|cit(y|ies)|visit|abroad|backpack\w*|paris|london|tokyo|japan|new york|dubai|istanbul|switzerland|italy|egypt|pyramids?)\b/i],
  ["balloon", 70, /\b(balloons?|fl(y|ying|ight)|planes?|pilot|helicopters?|cappadocia)\b/i],
];
export type FallKind = "rocket" | "skydive" | "bungee" | "sunrise" | "scuba" | "camp" | "boat" | "snow" | "peak" | "stadium" | "stage" | "run" | "map" | "world" | "balloon";

/** how he floats there: a helmet in space, a parachute in the air, on a cord upside down, a mask under the sea */
export type FallZone = "space" | "air" | "cord" | "sea";
export type FallStop = { text: string; done: boolean; kind: FallKind; zone: FallZone; /** its sky: where it starts, in the middle, where it ends */ top: string; mid: string; end: string; /** the sea begins here */ surf: boolean };

/** the sky's colours on the way down */
const SKY: [high: number, colour: string][] = [[100, "#0a0d2b"], [86, "#1d3f8f"], [76, "#3277c8"], [64, "#ef9f86"], [58, "#8fc3e6"], [48, "#6cb9e8"], [36, "#8fd0ec"], [24, "#a9def0"], [10, "#bfeaf0"], [0, "#0f86a3"]];
const DEEP = "#06304f";
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t = 0.5) => { const x = rgb(a), y = rgb(b); return `#${x.map((n, i) => Math.round(n + (y[i] - n) * t).toString(16).padStart(2, "0")).join("")}`; };
const skyAt = (h: number) => { const i = SKY.findIndex(([z]) => z <= h); return i <= 0 ? SKY[0][1] : mix(SKY[i][1], SKY[i - 1][1], (h - SKY[i][0]) / (SKY[i - 1][0] - SKY[i][0])); };

/** The tick lines from the highest to the deepest, each with its place. Lines at the same height keep the owner's order. */
export function fallOf(ticks: TickLine[], title: string): FallStop[] {
  const all = (ticks.length ? ticks : [{ text: title, done: false }])
    .map((t) => { const [kind, high] = KINDS.find(([, , w]) => w.test(t.text)) ?? ["balloon", 50]; return { ...t, kind: kind as FallKind, high: high as number }; })
    .sort((a, b) => b.high - a.high);
  const wet = (i: number) => all[i]?.kind === "scuba";
  return all.map(({ text, done, kind, high }, i) => {
    const mid = skyAt(high), up = i ? all[i - 1].high : Math.min(100, high + 12), low = i < all.length - 1 ? all[i + 1].high : Math.max(6, high - 12);
    const sea = wet(i), surf = sea && !wet(i - 1);
    return {
      text, done, kind, mid, surf, zone: sea ? "sea" : kind === "bungee" ? "cord" : high >= 95 ? "space" : "air",
      top: surf ? (i ? skyAt(Math.max(10, up)) : "#a9def0") : sea ? mix(mid, DEEP, 0.7) : i ? mix(mid, skyAt(up)) : mix(mid, skyAt(up), 0.6),
      end: sea ? DEEP : wet(i + 1) ? mid : mix(mid, skyAt(low)),
    };
  });
}
