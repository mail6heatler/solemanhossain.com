/**
 * G6's drawn cards (2027-01-01, the owner: "build all of them existing and new 6… let me see if there any better way for this section"): the achievement wall's
 * things as things that answer when someone presses them. A paper hands out its citation, a certificate gets its seal pressed and a glass to read it with, a front
 * page comes off the press again with the next photo, a certificate stands under the stars its team is named after, a staff card taps in, a student card turns over
 * to a brain scan, old pages are matched by the computer, a race is run again, a hundred squares take a submission, and a retired card gets its colours back.
 * They hang on the same wall as the older ones (lib/awardItem.ts, `items.award.look`), only ever chosen by hand under Looks like. Who, where and when are still the
 * entry's Details; what a design says on top of that is its Card details, kept with the other drawn cards' in `items.card.more` (lib/projectCard.ts). Drawn by
 * components/site/GrowthCard.tsx and growthArt.tsx, styled in app/growth.css, moved by components/site/growthEngine.ts.
 */
import type { MoreKey, ProjectField, ProjectMore } from "./projectCard";
import { linesOf } from "./projectCard";

export const GROWTH_LOOKS = [
  ["journal", "Paper you can cite"],
  ["framed", "Framed certificate and a seal press"],
  ["pressrun", "Front page, hot off the press"],
  ["polaris", "Certificate under the stars"],
  ["tapin", "Staff card that taps in"],
  ["brainscan", "Student card with a brain scan"],
  ["matcher", "Old pages to match"],
  ["racebib", "Race number and a run"],
  ["hundred", "Solved squares and a Submit"],
  ["oldbadge", "Staff card, retired"],
] as const;
export type GrowthLook = (typeof GROWTH_LOOKS)[number][0];
export const isGrowthLook = (look: string): look is GrowthLook => GROWTH_LOOKS.some(([k]) => k === look);

export const GROWTH_HINTS: Record<GrowthLook, string> = {
  journal: "The first page of a paper, with its whole title and every author. One press slides its library card out and copies the citation, as plain words or BibTeX. The first picture is its figure; without one, four small drawings show how it works.",
  framed: "A certificate behind glass in a wooden frame. A magnifying glass follows the mouse or a finger, so the small print can be read, and a press stamps the gold seal with that visitor's name and today's date.",
  pressrun: "A newspaper's front page hanging out of its press, the title as the headline. Each press prints the next edition with the next picture.",
  polaris: "A certificate under a real piece of the northern sky. One press follows the two front stars of the Dipper to the North Star; every star says its name when it's pressed.",
  tapin: "A staff card on its lanyard over a door reader. One press taps it in: the light goes green, he salutes, the messy bars on the reader's screen fall into order, and the reader says something that goes with the time in Dhaka. The next press is the visitor's own try.",
  brainscan: "A student card that turns over to a scan of its owner's brain, drawn from the numbers in Card details.",
  matcher: "A damaged old page, and six it could be. The visitor guesses, then the computer really compares them, on their own device, and says how alike each one is. The pictures stand beside the title.",
  racebib: "A race number with its pins, over a road that Mini Shourobh runs again, a stretch with every press and a picture at every stop, until the medal at the finish.",
  hundred: "A square for everything solved, by how hard it was. Visitors can press Submit and see how often it says no: the chance is worked out from your own numbers.",
  oldbadge: "The staff card of a job that's over, faded and punched. A press brings its colours back for a moment.",
};

const KEY_PRESS = (ph: string): ProjectField => ({ k: "press", label: "Word on the button", ph, max: 20 });
const STORY: ProjectField = { k: "q2", label: "Button that turns the card over", ph: "Story", max: 10 };
const CAPS: ProjectField = { k: "caps", label: "A line for each picture", ph: "On the stage\nThe team and the trophy", max: 1600, area: true, hint: "One per line, in the pictures' order. Leave a line empty to skip a picture." };
export const GROWTH_FIELDS: Record<GrowthLook, ProjectField[]> = {
  journal: [
    { k: "steps", label: "How it works, in four steps", ph: "Eye scans\n3D-CNN\nVision Transformer\nWhich disease", max: 120, area: true, hint: "One per line, under the four small drawings. A picture takes their place." },
    KEY_PRESS("Cite it"), { k: "say", label: "What it says once it's copied", ph: "Copied. Now write something around it.", max: 60 }, STORY,
  ],
  framed: [KEY_PRESS("Press the seal"), STORY],
  pressrun: [{ k: "head", label: "Name of the newspaper", ph: "The Shourobh Times", max: 30, hint: "Left empty, it's named after you." }, CAPS, KEY_PRESS("Next edition"), STORY],
  polaris: [{ k: "say", label: "What it says when the star is found", ph: "Follow the Dipper's two front stars, five steps on.", max: 80 }, KEY_PRESS("Find Polaris"), STORY],
  tapin: [
    { k: "says", label: "What the reader says to you", ph: "Access granted. Spreadsheets, hide.", max: 300, area: true, hint: "One per line; each tap is the next. Left empty, it says something that goes with the time in Dhaka." },
    { k: "hello", label: "What it says to a visitor", ph: "Nice try. Visitors sign in at the front desk.", max: 60 }, KEY_PRESS("Tap in"), STORY,
  ],
  brainscan: [
    { k: "scores", label: "What the brain is made of", ph: "Python 70\nJava/C 20\nWhy won't this model converge?! 10", max: 140, area: true, hint: "One per line, up to four, each ending with its percentage." },
    { k: "note", label: "Small print under the scan", ph: "Taken before an exam", max: 50 }, KEY_PRESS("Scan the brain"), STORY,
  ],
  matcher: [{ k: "question", label: "What it asks", ph: "Which page is this piece from?", max: 44 }, KEY_PRESS("Another piece"), STORY],
  racebib: [{ k: "num", label: "Number on the bib", ph: "7090", max: 6 }, { k: "label", label: "Distance", ph: "21.1 km", max: 10, hint: "Left empty, it's worked out from the title: a half marathon is 21.1 km." }, CAPS, KEY_PRESS("Run it"), STORY],
  hundred: [
    { k: "scores", label: "How many, by how hard", ph: "37 easy, 56 medium, 7 hard", max: 70, hint: "With commas between them. There's a square for each, up to 200." },
    { k: "num", label: "Times you pressed Submit", ph: "391", max: 6, hint: "A visitor's chance is what you solved out of these." },
    { k: "says", label: "What it says when it's wrong", ph: "Wrong answer\nTime limit exceeded\nOff by one. Again.", max: 200, area: true, hint: "One per line." }, KEY_PRESS("Submit"), STORY,
  ],
  oldbadge: [{ k: "say", label: "What the reader says", ph: "Badge retired. Well done.", max: 44 }, { k: "note", label: "Small line under the card", ph: "Opens no doors now. Still counts.", max: 60 }, KEY_PRESS("Tap it anyway"), STORY],
};

/** Words of the design itself, used when their box is empty. Nothing here claims anything about the owner or the achievement. */
const WORDS: Record<GrowthLook, ProjectMore> = {
  journal: { steps: "Data in\nA close look\nA second look\nThe answer", press: "Cite it", say: "Copied. Now write something around it." },
  framed: { press: "Press the seal" },
  pressrun: { press: "Next edition" },
  polaris: { say: "Follow the Dipper's two front stars, five steps on.", press: "Find Polaris" },
  tapin: { hello: "Nice try. Visitors sign in at the front desk.", press: "Tap in" },
  brainscan: { scores: "Exams 45\nDeadlines 35\nCha 20", press: "Scan the brain" },
  matcher: { question: "Which page is this piece from?", press: "Another piece" },
  racebib: { press: "Run it" },
  hundred: { says: "Wrong answer\nTime limit exceeded\nRuntime error\nOff by one. Again.\nWrong answer on test 57", press: "Submit" },
  oldbadge: { say: "Badge retired. Well done.", note: "Opens no doors now. Still counts.", press: "Tap it anyway" },
};
export const growthOf = (look: GrowthLook, more: ProjectMore | undefined, k: MoreKey) => more?.[k]?.trim() || WORDS[look][k] || (k === "q2" ? "Story" : "");

/** The older card an entry's own page is drawn as, and whose Details it asks for: the page keeps the look it had before the card on the wall became one of these. */
export const GROWTH_PAGE: Record<GrowthLook, "cert" | "paper" | "id" | "plate" | "student" | "medal"> = {
  journal: "paper", framed: "cert", pressrun: "medal", polaris: "cert", tapin: "id", brainscan: "student", matcher: "paper", racebib: "medal", hundred: "cert", oldbadge: "plate",
};

/** "Python 70" or "70 Python": the words and the number, whichever comes first. */
export function sharesOf(text: string, most: number): [string, number][] {
  return linesOf(text, most).map((x) => {
    const m = /^(\d{1,4})\s*%?\s+(.+)$/.exec(x) ?? /^(.+?)[\s:>-]+(\d{1,4})\s*%?$/.exec(x);
    return !m ? ([x, 0] as [string, number]) : /^\d/.test(m[1]) ? [m[2].trim(), Number(m[1])] : [m[1].trim(), Number(m[2])];
  });
}
/** the squares: how many of each kind, never more than 200 in all */
export function squaresOf(text: string): [string, number][] {
  let left = 200;
  return sharesOf(text.split(",").join("\n"), 4).map(([w, n]) => { const k = Math.min(left, n); left -= k; return [w, k] as [string, number]; }).filter(([, n]) => n > 0);
}

/** The squares of a card, from its box, else from numbers its own words already say ("37 easy · 56 medium"), else from the number in its title. */
export function solvedOf(more: ProjectMore | undefined, subtitle: string, title: string): [string, number][] {
  const typed = squaresOf(more?.scores ?? ""), said = typed.length ? typed : squaresOf(subtitle.replace(/[·|;]/g, ","));
  const n = Number(/\b(\d{1,3})\b/.exec(title)?.[1] ?? 0);
  return said.length ? said : [["done", Math.min(200, n || 30)]];
}

/** How far a race is, in km: what the owner typed, a number of km in the words, or what a marathon is. */
export function kmOf(typed: string, words: string): number {
  const said = /(\d+(?:\.\d+)?)/.exec(typed)?.[1];
  if (said) return Math.min(1000, Number(said));
  const s = words.toLowerCase(), km = /(\d+(?:\.\d+)?)\s*k(?:m|ms|ilomet\w*)?\b/.exec(s)?.[1];
  return km ? Math.min(1000, Number(km)) : /half[\s-]*marathon/.test(s) ? 21.1 : /marathon/.test(s) ? 42.2 : 5;
}

/** The citation of a paper, from what the card already says: a line to paste, and BibTeX. Nothing is guessed: an empty box is left out. */
export function citeOf(p: { title: string; authors: string; venue: string; when: string; url: string; doi: string }): { plain: string; bib: string } {
  const names = p.authors.split(/\s*,\s*|\s+and\s+/).filter(Boolean), last = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] ?? "";
  const year = /\b(19|20)\d\d\b/.exec(p.when)?.[0] ?? /\b(19|20)\d\d\b/.exec(p.venue)?.[0] ?? "", at = p.doi ? `https://doi.org/${p.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "")}` : p.url;
  const plain = [last, `“${p.title}”`, p.venue, p.when].filter(Boolean).join(", ") + (at ? `. ${at}` : ".");
  const key = `${(names[0] ?? "paper").split(/\s+/).pop()!.toLowerCase().replace(/[^a-z]/g, "") || "paper"}${year}${(p.title.toLowerCase().match(/[a-z]{4,}/) ?? [""])[0]}`;
  const row = (k: string, v: string) => (v ? `  ${k} = {${v}},\n` : "");
  return { plain, bib: `@inproceedings{${key},\n${row("author", names.join(" and "))}${row("title", p.title)}${row("booktitle", p.venue)}${row("year", year)}${row(p.doi ? "doi" : "url", p.doi || p.url)}}` };
}

/** What the entry's own page says of its Card details. */
export function growthFacts(look: string, more: ProjectMore | undefined): [string, string][] {
  if (!isGrowthLook(look)) return [];
  const v = (k: MoreKey) => more?.[k]?.trim() ?? "", out: [string, string][] = [];
  if (look === "racebib") { if (v("num")) out.push(["Race number", v("num")]); if (v("label")) out.push(["Distance", v("label")]); }
  if (look === "hundred") { if (v("scores")) out.push(["Solved", v("scores")]); if (v("num")) out.push(["Submissions", v("num")]); }
  return out;
}
