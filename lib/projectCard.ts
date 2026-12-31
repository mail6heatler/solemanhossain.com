/**
 * G2's project cards (2026-12-30, the owner kept all eight of a working preview): each project is the thing it is, a spacecraft panel, its own app on a
 * phone, a scan viewer, a thinking ladder, an arcade, this website inside itself, a leaf under a lens, a chat that looks things up. They are window looks
 * like any other (lib/cardLook.ts), chosen under Looks like. What a card says beyond the title, subtitle, pictures and buttons is its Card details
 * (`items.card.more`), a short text per box, listed here once so the card, the dashboard's editor and the full view agree.
 * Drawn by components/site/ProjectCard.tsx, styled in app/projects.css, moved by components/site/projectsEngine.ts.
 */
export const PROJECT_LOOKS = [
  ["cabin", "Spacecraft panel"],
  ["mobile", "App on a phone"],
  ["scanner", "Scan viewer"],
  ["ladder", "Thinking ladder"],
  ["arcade", "Arcade you can play"],
  ["mirror", "Website inside itself"],
  ["leafy", "Leaf under a lens"],
  ["lookup", "Chat that looks it up"],
] as const;
export type ProjectLook = (typeof PROJECT_LOOKS)[number][0];
export const isProjectLook = (look: string): look is ProjectLook => PROJECT_LOOKS.some(([k]) => k === look);

export const PROJECT_HINTS: Record<ProjectLook, string> = {
  cabin: "A spacecraft's fire panel: a flame behind a round window that a switch turns from an Earth flame into a round space flame, a glowing counter, and up to three colour-coded words.",
  mobile: "A phone showing its pictures as screens; a tap shows the next one. Add tall screenshots under Pictures. The app's logo is its title.",
  scanner: "A scan viewer: the first picture is the scan and the second its heatmap, uncovered by a beam that follows the mouse. The scores under it are dots on a line, the best one bigger.",
  ladder: "A ladder of thinking that climbs until the answer is good enough, with three questions to press.",
  arcade: "A games console with a small Flappy Bird on it that visitors can really play.",
  mirror: "A small copy of the site inside itself, again and again. A tap goes one deeper, and the dots change its theme.",
  leafy: "A leaf on a cutting mat under a magnifying lens that follows the mouse, with the result typed beside it and a stamp.",
  lookup: "A chat: the question, the document it searches, then the answer as numbered steps.",
};

export type ProjectField = { k: MoreKey; label: string; ph: string; max: number; area?: boolean; hint?: string };
const NOTE = (ph: string): ProjectField => ({ k: "note", label: "Small note beside the button", ph, max: 70 });
/** The Card details boxes of each look, in the order the editor shows them. */
export const PROJECT_FIELDS: Record<ProjectLook, ProjectField[]> = {
  cabin: [
    { k: "num", label: "Big number", ph: "847", max: 6 },
    { k: "label", label: "What it counts", ph: "NASA fire tests, cleaned up", max: 50 },
    { k: "key", label: "Colour-coded words", ph: "Supported, Extrapolated, No data", max: 60, hint: "Up to three, with commas between them: green, yellow and grey." },
  ],
  mobile: [
    { k: "points", label: "Short points", ph: "Works offline\nUpdates itself", max: 120, area: true, hint: "One per line, up to four." },
    { k: "notice", label: "Message that pops up on the phone", ph: "Update ready: version 1.0.7", max: 40, hint: "Left empty, nothing pops up." },
  ],
  scanner: [
    { k: "result", label: "What it found", ph: "Diabetic retinopathy", max: 34 },
    { k: "sure", label: "How sure", ph: "92% sure", max: 14 },
    { k: "scores", label: "Scores of every model, in percent", ph: "75.07, 80.86, 91.68", max: 100, hint: "With commas between them. Each is a dot on the line, and the highest is yours." },
    { k: "best", label: "Name of the highest", ph: "Ours", max: 16 },
    NOTE("Student research, not a medical tool"),
  ],
  ladder: [
    { k: "q1", label: "First question", ph: "Easy", max: 10 }, { k: "a1", label: "What it says then (stops at 1K)", ph: "Good enough at 1K. Stop.", max: 44 },
    { k: "q2", label: "Second question", ph: "Harder", max: 10 }, { k: "a2", label: "What it says then (stops at 4K)", ph: "Good enough at 4K. Stop.", max: 44 },
    { k: "q3", label: "Third question", ph: "Too hard", max: 10 }, { k: "a3", label: "What it says then (goes to 16K)", ph: "Still not sure at 16K, so it says so.", max: 44 },
    NOTE("Research in progress. The ladder is an illustration."),
  ],
  arcade: [{ k: "press", label: "Word on the big button", ph: "Flap", max: 8 }],
  mirror: [
    { k: "address", label: "Address in the bar", ph: "yoursite.com", max: 40 },
    { k: "name", label: "Name on the small site", ph: "Shourobh", max: 14 },
    { k: "head", label: "Its headline", ph: "Curious by Nature.", max: 26 },
    { k: "hello", label: "Its button", ph: "Say hello", max: 12 },
  ],
  leafy: [
    { k: "result", label: "What it found", ph: "Blueberry leaf", max: 26 },
    { k: "sure", label: "How sure", ph: "93.7% sure", max: 14 },
    { k: "stamp", label: "Stamp", ph: "Healthy", max: 10 },
    NOTE("Neural network and desktop app, in Python"),
  ],
  lookup: [
    { k: "question", label: "The question", ph: "What is the account opening process?", max: 70 },
    { k: "source", label: "Document it looks in", ph: "bank.pdf", max: 26 },
    { k: "steps", label: "The answer", ph: "Fill in the form\nAn officer checks it", max: 200, area: true, hint: "One step per line, up to six." },
    NOTE("Runs on your own computer"),
  ],
};

export const MORE_KEYS = ["num", "label", "key", "points", "notice", "result", "sure", "scores", "best", "note", "q1", "a1", "q2", "a2", "q3", "a3", "press", "address", "name", "head", "hello", "stamp", "question", "source", "steps",
  // G1's drawn cards (lib/meCard.ts)
  "kick", "says", "say", "good", "bad", "eye", "inside", "by", "now", "verses", "shelf",
  // G4's drawn cards (lib/ideaCard.ts)
  "secret", "try",
  // G7's drawn cards (lib/lifeCard.ts)
  "caps"] as const;
export type MoreKey = (typeof MORE_KEYS)[number];
export type ProjectMore = Partial<Record<MoreKey, string>>;
const LONG: Partial<Record<MoreKey, number>> = { verses: 1400, says: 480, shelf: 300, caps: 1600 };

/** Words of the design itself, used when their box is empty. A fact about a project has none: an empty box leaves it off the card. */
const DESIGN_WORDS: ProjectMore = {
  best: "Ours", q1: "Easy", a1: "Good enough at 1K. Stop.", q2: "Harder", a2: "Good enough at 4K. Stop.", q3: "Too hard", a3: "Still not sure at 16K, so it says so.",
  press: "Flap", hello: "Say hello",
};
export const moreOf = (more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || DESIGN_WORDS[k] || "";
export const linesOf = (text: string, most: number) => text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, most);
export const wordsOf = (text: string, most: number) => text.split(",").map((x) => x.trim()).filter(Boolean).slice(0, most);
/** The scanner's scores as numbers, lowest first. */
export const scoresOf = (text: string) => wordsOf(text, 12).map((x) => parseFloat(x)).filter((n) => Number.isFinite(n) && n >= 0 && n <= 100).sort((a, b) => a - b);

export function cleanMore(raw: unknown): ProjectMore {
  const out: ProjectMore = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const k of MORE_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === "string" && v.trim()) out[k] = (k === "caps" ? v.replace(/\r/g, "").trimEnd() : v.replace(/\r/g, "").trim()).slice(0, LONG[k] ?? 240); // an empty first line of `caps` means the first picture has none
  }
  return out;
}

/** What the project's own page says of its Card details, so a result never stands there without its note. */
export function projectFacts(look: string, more: ProjectMore | undefined): [string, string][] {
  if (!isProjectLook(look)) return [];
  const v = (k: MoreKey) => more?.[k]?.trim() ?? "";
  const found = [v("result"), v("sure")].filter(Boolean).join(", "), scores = scoresOf(v("scores")), out: [string, string][] = [];
  if (look === "cabin" && v("num")) out.push([v("label") || "Count", v("num")]);
  if (look === "mobile" && v("points")) out.push(["In short", linesOf(v("points"), 4).join(" · ")]);
  if (look === "scanner" && found) out.push(["This scan", found]);
  if (look === "scanner" && scores.length) out.push([scores.length > 1 ? `Best of ${scores.length} models` : "Score", `${scores[scores.length - 1]}%`]);
  if (look === "leafy" && found) out.push(["This leaf", found]);
  if (look === "lookup" && v("source")) out.push(["Looks in", v("source")]);
  if (look === "mirror" && v("address")) out.push(["Address", v("address")]);
  if (PROJECT_FIELDS[look].some((f) => f.k === "note") && v("note")) out.push(["Note", v("note")]);
  return out;
}
