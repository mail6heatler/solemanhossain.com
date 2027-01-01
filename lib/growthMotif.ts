/**
 * What a card of Growth is about, which decides the small drawing on its template (lib/cardTemplates.ts) and which designs the shelf offers first: picked from
 * its tags, then its other words, or chosen in Colours & style (`m:<key>`). Growth's own list, as Feed's is lib/feedMotif.ts. The third is the icon it's
 * drawn with.
 */
export const GROWTH_MOTIFS = [
  ["win", "Wins and prizes", "trophy"],
  ["job", "Jobs", "briefcase"],
  ["class", "School and university", "school"],
  ["cert", "Certificates and courses", "certificate"],
  ["paper", "Research", "file-text"],
  ["code", "Coding", "code"],
  ["ai", "AI and data", "brain"],
  ["tool", "Tools and skills", "tool"],
  ["race", "Running and races", "run"],
  ["gym", "Training and the gym", "barbell"],
  ["ball", "Football and cricket", "ball-football"],
  ["team", "Teams and clubs", "users"],
  ["talk", "Talks and speeches", "microphone"],
  ["lang", "Languages", "language"],
  ["count", "Numbers and records", "chart-bar"],
  ["goal", "Goals", "flag"],
  ["year", "Year by year", "calendar"],
  ["book", "Reading", "book"],
  ["star", "Anything", "star"],
] as const;
export type GrowthMotif = (typeof GROWTH_MOTIFS)[number][0];
export const growthIcon = (motif: GrowthMotif) => GROWTH_MOTIFS.find(([k]) => k === motif)?.[2] ?? "star";

const WORDS: [GrowthMotif, RegExp][] = [
  ["race", /\b(marathons?|half[- ]marathon|runs?|running|races?|5k|10k|21k|triathlon|cycling|swim\w*)\b/],
  ["gym", /\b(gym|training|workouts?|push[- ]?ups?|bench|deadlift|squats?|fitness|kg)\b/],
  ["ball", /\b(football|cricket|futsal|badminton|tournaments?|matches|world cup|sports?)\b/],
  ["paper", /\b(papers?|research\w*|publications?|published|journals?|conferences?|thes[ie]s|ieee|authors?)\b/],
  ["win", /\b(won|wins?|winners?|champions?|prizes?|awards?|medals?|trophy|trophies|runners?[- ]up|contests?|competitions?|hackathons?|olympiads?|1st|2nd|3rd|hall of fame)\b/],
  ["lang", /\b(languages?|ielts|toefl|english|bangla|arabic|hindi|japanese|german|spanish|french|vocabulary)\b/],
  ["talk", /\b(talks?|speech\w*|speakers?|debates?|present\w*|stage|hosted|seminars?|webinars?)\b/],
  ["count", /\b(streaks?|records?|solved|leetcode|codeforces|problems?|hours|days in a row|score|points|[1-9]\d{2,})\b/],
  ["ai", /\b(ai|machine learning|deep learning|ml|data|neural|analytics|models?|vision|nlp|gemini|chatgpt)\b/],
  ["code", /\b(cod(e|ing)|program\w*|python|javascript|java|c\+\+|software|github|commits?|developers?|web)\b/],
  ["cert", /\b(certif\w*|courses?|diplomas?|licen[cs]es?|coursera|udemy|bootcamps?|workshops?)\b/],
  ["class", /\b(universit\w*|school|college|campus|degree|bsc|msc|hsc|ssc|cgpa|gpa|exams?|semester|students?|class(es)?)\b/],
  ["job", /\b(jobs?|careers?|work\w*|office|officer|intern\w*|promot\w*|company|salary|assistant|manager|hired)\b/],
  ["team", /\b(teams?|clubs?|volunteer\w*|members?|committee|captain|leader\w*|community)\b/],
  ["goal", /\b(goals?|targets?|dreams?|someday|summit|climb\w*|road to|journey|challenge)\b/],
  ["year", /\b(years?|timeline|growing up|age|milestones?|since|20[0-3]\d)\b/],
  ["book", /\b(books?|read(ing)?|pages|library)\b/],
  ["tool", /\b(skills?|tools?|excel|sql|photoshop|figma|design|drive|driving|cook\w*|learn\w*)\b/],
];
export function growthMotifOf(it: { category: string; title?: string; subtitle?: string; tags?: string[] }): GrowthMotif {
  for (const text of [(it.tags ?? []).join(" "), `${it.title ?? ""} ${it.subtitle ?? ""}`, it.category]) {
    const t = text.toLowerCase();
    for (const [m, words] of WORDS) if (words.test(t)) return m;
  }
  return "star";
}
