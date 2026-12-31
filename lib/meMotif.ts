/**
 * What a card of Me is about, which decides the small drawing on its template (lib/cardTemplates.ts) and which designs the shelf offers first: picked from its
 * tags, then its other words, or chosen in Colours & style (`m:<key>`). Me's own list, apart from Life's scrapbook drawings (lib/scrapItem.ts). The third is
 * the icon it's drawn with.
 */
export const ME_MOTIFS = [
  ["game", "Games", "device-gamepad-2"],
  ["ball", "Football", "ball-football"],
  ["music", "Music", "headphones"],
  ["film", "Films and shows", "movie"],
  ["book", "Books", "book"],
  ["tea", "Tea and coffee", "mug"],
  ["food", "Food", "pizza"],
  ["night", "Nights and sleep", "moon"],
  ["mind", "Thoughts and opinions", "brain"],
  ["code", "Code and data", "code"],
  ["gym", "The gym", "barbell"],
  ["photo", "Photos", "camera"],
  ["trip", "Travel", "plane"],
  ["win", "Wins and records", "trophy"],
  ["fire", "Right now", "flame"],
  ["star", "Anything", "star"],
] as const;
export type MeMotif = (typeof ME_MOTIFS)[number][0];
export const meIcon = (motif: MeMotif) => ME_MOTIFS.find(([k]) => k === motif)?.[2] ?? "star";

const WORDS: [MeMotif, RegExp][] = [
  ["game", /\b(gam(e|es|er|ing)|ps5|playstation|xbox|pubg|valorant|minecraft|chess|quests?)\b/],
  ["ball", /\b(football|messi|argentina|barca|barcelona|world cup|goals?|jersey|team|players?|club|cricket)\b/],
  ["music", /\b(music|songs?|albums?|singers?|bands?|playlists?|guitar|listen\w*|loop)\b/],
  ["film", /\b(films?|movies?|cinema|series|shows?|seasons?|episodes?|netflix|anime|watch\w*)\b/],
  ["book", /\b(books?|novels?|read\w*|poems?|poetry|couplets?|writers?|authors?)\b/],
  ["tea", /\b(tea|cha|chai|coffee|caffeine)\b/],
  ["food", /\b(food|foods|eat\w*|kacchi|biryani|biriyani|snacks?|fuchka|pizza|burgers?|cook\w*)\b/],
  ["night", /\b(sleep\w*|nights?|insomnia|dreams?|midnight|3 ?am)\b/],
  ["gym", /\b(gym|workouts?|lift\w*|fitness)\b/],
  ["code", /\b(code|coding|data|excel|python|bugs?|laptop|computers?|tabs?)\b/],
  ["trip", /\b(travel\w*|trips?|places?|cities|flights?)\b/],
  ["win", /\b(records?|wins?|numbers?|scores?|counts?|best|proud)\b/],
  ["photo", /\b(photos?|cameras?|pictures?)\b/],
  ["mind", /\b(belie\w*|thoughts?|opinions?|advice|think\w*|mind|brain|manual|unfiltered|facts?|random|rules?|sayings?)\b/],
  ["fire", /\b(currently|obsess\w*|now|lately)\b/],
];
export function meMotifOf(it: { category: string; title?: string; subtitle?: string; tags?: string[] }): MeMotif {
  for (const text of [(it.tags ?? []).join(" "), `${it.title ?? ""} ${it.subtitle ?? ""}`, it.category]) {
    const t = text.toLowerCase();
    for (const [m, words] of WORDS) if (words.test(t)) return m;
  }
  return "star";
}
