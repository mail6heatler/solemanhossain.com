/**
 * What a card of Influences is about, which decides the small drawing on its template (lib/cardTemplates.ts) and which designs the shelf offers first: picked
 * from its tags, then its other words, or chosen in Colours & style (`m:<key>`). Influences' own list, as Made's is lib/madeMotif.ts. The third is the icon
 * it's drawn with.
 */
export const IDEA_MOTIFS = [
  ["book", "Books", "book"],
  ["person", "People", "user"],
  ["teacher", "Teachers", "school"],
  ["film", "Films and shows", "movie"],
  ["talk", "Talks and podcasts", "microphone"],
  ["music", "Music", "music"],
  ["tech", "Technology and AI", "robot"],
  ["science", "Science", "atom"],
  ["space", "Space", "rocket"],
  ["mind", "How minds work", "brain"],
  ["secret", "Secrets and puzzles", "puzzle"],
  ["past", "History", "history"],
  ["news", "News and hot takes", "news"],
  ["web", "The internet", "world"],
  ["money", "Money and work", "briefcase"],
  ["sport", "Sport", "ball-football"],
  ["faith", "Faith", "moon"],
  ["home", "Family", "home"],
  ["trip", "Places", "compass"],
  ["word", "Words and quotes", "quote"],
  ["idea", "Ideas", "bulb"],
  ["any", "Anything", "star"],
] as const;
export type IdeaMotif = (typeof IDEA_MOTIFS)[number][0];
export const ideaIcon = (motif: IdeaMotif) => IDEA_MOTIFS.find(([k]) => k === motif)?.[2] ?? "star";

const WORDS: [IdeaMotif, RegExp][] = [
  ["talk", /\b(podcasts?|episodes?|interviews?|talks?|ted|speech(es)?|debates?|radio)\b/],
  ["music", /\b(music|songs?|albums?|lyrics?|singers?|bands?|concerts?|guitar)\b/],
  ["film", /\b(films?|movies?|cinema|series|documentar(y|ies)|shows?|anime|directors?|netflix|tv)\b/],
  ["teacher", /\b(teachers?|professors?|mentors?|sir|school|class(es)?|lectures?|courses?)\b/],
  ["book", /\b(books?|novels?|reading|writers?|authors?|librar(y|ies)|stories|essays?|poets?|poems?)\b/],
  ["space", /\b(space|nasa|rockets?|planets?|moon|mars|stars?|galax(y|ies)|astronauts?|universe)\b/],
  ["secret", /\b(secrets?|puzzles?|riddles?|codes? breaking|spy|spies|surveillance|privacy|palantir|myster(y|ies)|conspirac(y|ies)|hidden|backwards)\b/],
  ["science", /\b(scien\w*|physics|chemistry|biolog\w*|electric\w*|energy|tesla|einstein|inventors?|inventions?|experiments?|lab)\b/],
  ["tech", /\b(ai|artificial intelligence|chatgpt|gpt|llms?|robots?|machines?|comput\w*|tech\w*|algorithms?|software|coding|programming|data)\b/],
  ["money", /\b(money|business|startups?|ceos?|econom\w*|rich|work|office|careers?|investing|companies|company)\b/],
  ["past", /\b(histor\w*|ancient|war|wars|empire|leonardo|da vinci|renaissance|1971|century|liberation)\b/],
  ["news", /\b(news|headlines?|politic\w*|hot takes?|opinions?|journalis\w*)\b/],
  ["web", /\b(internet|web|online|youtube|reddit|twitter|facebook|memes?|threads?|posts?|sites?|links?)\b/],
  ["sport", /\b(football|cricket|messi|ronaldo|sports?|match(es)?|boxing|gym|athletes?)\b/],
  ["faith", /\b(faith|islam\w*|quran|qur'an|allah|prayers?|religio\w*|prophets?|ramadan)\b/],
  ["home", /\b(famil(y|ies)|father|mother|abbu|ammu|brothers?|sisters?|parents?|home|childhood)\b/],
  ["trip", /\b(travel\w*|places?|cit(y|ies)|countr(y|ies)|journeys?|mountains?)\b/],
  ["mind", /\b(mind|minds|brains?|psycholog\w*|think\w*|habits?|philosoph\w*|stoic\w*|focus|attention|sleep)\b/],
  ["word", /\b(quotes?|words?|sayings?|lines?|advice)\b/],
  ["person", /\b(people|person|hero(es)?|leaders?|legends?|genius|man|woman|men|women|influences?)\b/],
  ["idea", /\b(ideas?|concepts?|theor(y|ies)|lessons?|questions?|notes?)\b/],
];
export function ideaMotifOf(it: { category: string; title?: string; subtitle?: string; tags?: string[] }): IdeaMotif {
  for (const text of [(it.tags ?? []).join(" "), `${it.title ?? ""} ${it.subtitle ?? ""}`, it.category]) {
    const t = text.toLowerCase();
    for (const [m, words] of WORDS) if (words.test(t)) return m;
  }
  return "any";
}
