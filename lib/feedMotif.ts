/**
 * What a card of Feed is about, which decides the small drawing on its template (lib/cardTemplates.ts) and which designs the shelf offers first: picked from
 * its tags, then its other words, or chosen in Colours & style (`m:<key>`). Feed's own list, as Influences' is lib/ideaMotif.ts. The third is the icon it's
 * drawn with.
 */
export const FEED_MOTIFS = [
  ["rant", "Rants", "flame"],
  ["joke", "Jokes", "mood-smile"],
  ["talk", "Overheard talk", "message-2"],
  ["ask", "Questions and choices", "help"],
  ["plan", "Plans", "calendar"],
  ["late", "Being late", "clock"],
  ["news", "News and announcements", "speakerphone"],
  ["food", "Food and cha", "cup"],
  ["ball", "Football and cricket", "ball-football"],
  ["song", "Songs", "music"],
  ["film", "Films and shows", "movie"],
  ["net", "Phones and the internet", "device-mobile"],
  ["work", "Work", "briefcase"],
  ["class", "Classes", "school"],
  ["city", "The city, the road", "map-pin"],
  ["night", "Nights and sleep", "moon"],
  ["game", "Games", "device-gamepad-2"],
  ["mind", "Thoughts", "bulb"],
  ["word", "Lines and poems", "quote"],
  ["any", "Anything", "bolt"],
] as const;
export type FeedMotif = (typeof FEED_MOTIFS)[number][0];
export const feedIcon = (motif: FeedMotif) => FEED_MOTIFS.find(([k]) => k === motif)?.[2] ?? "bolt";

const WORDS: [FeedMotif, RegExp][] = [
  ["rant", /\b(rants?|angry|annoy\w*|hate\w*|unpopular|hot takes?|complain\w*|pet peeves?|worst)\b/],
  ["joke", /\b(jokes?|funny|memes?|lol|comics?|laugh\w*|puns?|roasts?)\b/],
  ["talk", /\b(overheard|convers\w*|said|says|chats?|dialogues?|quotes? from)\b/],
  ["late", /\b(late|delay\w*|waiting|queue|traffic|jam|on time)\b/],
  ["plan", /\b(plans?|today|tomorrow|week|weekend|schedule|to[- ]?do|goals?|resolutions?|routine|day)\b/],
  ["news", /\b(news|announce\w*|notice|breaking|updates?|attention|launch\w*)\b/],
  ["food", /\b(food|cha|tea|coffee|biryani|kacchi|pitha|lunch|dinner|breakfast|eat\w*|snacks?|mango(es)?)\b/],
  ["ball", /\b(football|cricket|messi|ronaldo|argentina|brazil|match(es)?|goals?|world cup|sports?)\b/],
  ["song", /\b(songs?|music|albums?|lyrics?|on repeat|playlists?|guitar)\b/],
  ["film", /\b(films?|movies?|cinema|series|shows?|netflix|hollywood|bollywood|directors?)\b/],
  ["game", /\b(games?|gaming|fifa|gta|playstation|xbox|chess)\b/],
  ["net", /\b(phones?|apps?|wifi|internet|facebook|messenger|whatsapp|instagram|tiktok|youtube|posts?|notifications?|online|ai|chatgpt)\b/],
  ["work", /\b(work|office|boss|meetings?|jobs?|emails?|monday|deadlines?|salary)\b/],
  ["class", /\b(class(es)?|school|campus|exams?|cgpa|teachers?|assignments?|study\w*|university)\b/],
  ["city", /\b(city|dhaka|roads?|bus|rickshaws?|cng|streets?|metro|rain|weather|summer|winter)\b/],
  ["night", /\b(nights?|sleep\w*|midnight|dreams?|awake|2 ?a\.?m)\b/],
  ["word", /\b(poems?|poetry|sayings?|lines?|words?|verses?)\b/],
  ["ask", /\b(or|vs|versus|questions?|quiz|rather|choose|choices?|pick|vote|polls?|overrated|underrated|rated|quick fire)\b/],
  ["mind", /\b(thoughts?|think\w*|mind|brain|ideas?|random|dumps?|vibes?|mood|feelings?)\b/],
];
export function feedMotifOf(it: { category: string; title?: string; subtitle?: string; tags?: string[] }): FeedMotif {
  for (const text of [(it.tags ?? []).join(" "), `${it.title ?? ""} ${it.subtitle ?? ""}`, it.category]) {
    const t = text.toLowerCase();
    for (const [m, words] of WORDS) if (words.test(t)) return m;
  }
  return "any";
}
