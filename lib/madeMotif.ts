/**
 * What a card of Made is about, which decides the small drawing on its template (lib/cardTemplates.ts) and which designs the shelf offers first: picked from its
 * tags, then its other words, or chosen in Colours & style (`m:<key>`). Made's own list, as Me's is lib/meMotif.ts and Life's lib/scrapItem.ts. The third is
 * the icon it's drawn with.
 */
export const MADE_MOTIFS = [
  ["web", "Websites", "world"],
  ["app", "Apps", "device-mobile"],
  ["data", "Data and reports", "chart-bar"],
  ["auto", "Automation", "settings"],
  ["code", "Code", "code"],
  ["ai", "AI and models", "brain"],
  ["bot", "Robots", "robot"],
  ["chip", "Electronics", "cpu"],
  ["game", "Games", "device-gamepad-2"],
  ["design", "Design", "palette"],
  ["video", "Videos", "video"],
  ["shop", "Shops and clients", "package"],
  ["lab", "Research", "microscope"],
  ["health", "Health", "activity"],
  ["plant", "Plants", "leaf"],
  ["class", "University work", "school"],
  ["team", "Teams and contests", "trophy"],
  ["build", "Still being built", "tool"],
  ["idea", "Ideas", "bulb"],
  ["thing", "Anything", "star"],
] as const;
export type MadeMotif = (typeof MADE_MOTIFS)[number][0];
export const madeIcon = (motif: MadeMotif) => MADE_MOTIFS.find(([k]) => k === motif)?.[2] ?? "star";

const WORDS: [MadeMotif, RegExp][] = [
  ["bot", /\b(robot\w*|drones?|bots?|line follower)\b/],
  ["chip", /\b(arduino|esp ?\d*|raspberry|circuits?|sensors?|iot|electronics?|hardware|gadgets?|solder\w*|pcb)\b/],
  ["game", /\b(gam(e|es|ing)|pygame|unity|godot|flappy|quests?)\b/],
  ["health", /\b(health|medical|patients?|hospital|doctors?|eyes?|retina\w*|disease|fitness|gym)\b/],
  ["plant", /\b(plants?|leaf|leaves|farm\w*|crops?|garden\w*|paddy)\b/],
  ["ai", /\b(ai|ml|machine learning|deep learning|neural|models?|llm|gpt|chatbot|pytorch|tensorflow|vision)\b/],
  ["auto", /\b(automat\w*|pipelines?|scrap(e|er|ing)|macros?|vba|workflows?|cron|etl)\b/],
  ["shop", /\b(shops?|stores?|e-?commerce|clients?|business|orders?|inventory|sales|bank\w*)\b/],
  ["data", /\b(data\w*|excel|sheets?|power ?bi|tableau|sql|dashboards?|charts?|reports?|analy\w*|pandas|statistic\w*)\b/],
  ["web", /\b(web\w*|sites?|next\.?js|react|html|css|landing|portfolio|blog)\b/],
  ["app", /\b(apps?|android|ios|flutter|kotlin|mobile|apk|desktop)\b/],
  ["video", /\b(videos?|youtube|film\w*|edit(s|ing)?|vlogs?|animation)\b/],
  ["design", /\b(design\w*|figma|logos?|posters?|photoshop|ui|ux|brand\w*)\b/],
  ["lab", /\b(research|papers?|thesis|experiments?|study|nasa|science|physics)\b/],
  ["team", /\b(hackathons?|contests?|teams?|competitions?|won|winners?)\b/],
  ["class", /\b(class|course\w*|university|nsu|semester|assignments?|lab reports?|cse ?\d*)\b/],
  ["code", /\b(code|coding|python|java|c\+\+|javascript|scripts?|algorithms?|leetcode|problems?|programs?)\b/],
  ["build", /\b(building|in progress|wip|soon|beta|version|v\d+)\b/],
  ["idea", /\b(ideas?|brain|dumps?|plans?|sketch\w*|drafts?|concepts?|notes?)\b/],
];
export function madeMotifOf(it: { category: string; title?: string; subtitle?: string; tags?: string[] }): MadeMotif {
  for (const text of [(it.tags ?? []).join(" "), `${it.title ?? ""} ${it.subtitle ?? ""}`, it.category]) {
    const t = text.toLowerCase();
    for (const [m, words] of WORDS) if (words.test(t)) return m;
  }
  return "thing";
}
