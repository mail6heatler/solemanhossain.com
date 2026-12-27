// A record of someone agreeing to the Terms box, as a PDF (2026-12-27): the visitor's own copy, one from the dashboard, or all of them in one file.
// It only draws what lib/termsServer.ts kept at that moment; nothing here is worked out again from today's rules. jsPDF is downloaded when a button
// is pressed. Its built-in font only knows Latin letters, so a line with anything else (a Bangla name, an emoji) is drawn by the browser and goes in
// as a picture.
import { avSvg } from "@/lib/avatars";
import type { Agreement } from "@/lib/terms";

type Doc = import("jspdf").jsPDF;
const X = 20, W = 170, PT = 0.3528;
const straight = (t: string) => t.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/…/g, "...").replace(/[–—]/g, "-").replace(/\u00a0/g, " ");
const latin = (t: string) => /^[\x20-\x7e\xa1-\xff]*$/.test(t);
const when = (iso: string, tz: string) => {
  const f = (zone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(iso));
  try { return `${f(tz)} (${tz.split("/").pop()?.replace(/_/g, " ")} time)`; } catch { return `${f("UTC")} (UTC)`; }
};
const clock = (iso: string, tz: string) => { try { return new Date(iso).toLocaleTimeString("en-GB", { timeZone: tz }); } catch { return `${iso.slice(11, 19)} UTC`; } };

/** what the first part of the page lists; the dashboard shows the same */
export function agreementFacts({ id, d, loc }: Agreement): [string, string][] {
  const asked = d.said.some((l) => /location/i.test(l)), guess = d.place ? `. The internet address suggests ${d.place}` : "";
  return [
    ["Name used", d.name], ["Default name given", d.funny], ["Visitor code", d.code], ["Agreed on", when(d.at, d.tz)], ["Button pressed", d.button],
    ["Device", d.dev || "Not known"], ["Internet address", d.ip || "Not kept"],
    ["Location", !asked ? `Not asked for${guess}` : loc?.r === "shared" ? `Allowed in their browser at ${clock(loc.at, d.tz)}${loc.town ? `, ${loc.town}` : ""}` : loc?.r === "no" ? `Asked for, not shared${guess}` : loc?.r === "off" ? `Asked for, but their device couldn't find it${guess}` : `Asked for, no answer${guess}`],
    ["Reading the rules", `${d.read ? "Scrolled through all of them" : "Skipped to the end"}, ${d.secs} second${d.secs === 1 ? "" : "s"}`],
    ["Rules version", `${d.ver}, ${d.rules.length} rules`], ["Record number", String(id)],
  ];
}

const face = (av: string) => new Promise<string>((ok) => {
  const im = new Image();
  im.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 240; c.getContext("2d")?.drawImage(im, 0, 0, 240, 240); ok(c.toDataURL("image/png")); };
  im.onerror = () => ok("");
  im.src = `data:image/svg+xml,${encodeURIComponent(avSvg(av, 240))}`;
});

async function draw(d: Doc, a: Agreement) {
  const r = a.d, c = document.createElement("canvas"), g = c.getContext("2d")!;
  let y = 24;
  type O = { s?: number; b?: boolean; x?: number; w?: number; ink?: number; gap?: number; red?: boolean };
  /** words that fit the width, drawn as text, or as a picture when the font has no such letters */
  const put = (text: string, { s = 10.5, b = false, x = X, w = W, ink = 20, gap = 2, red = false }: O = {}) => {
    const t = straight(text), h = s * 0.46, plain = latin(t), font = `${b ? 700 : 400} ${s * 4}px "Space Grotesk", "Noto Sans Bengali", "Nirmala UI", system-ui, sans-serif`, mm = PT / 4;
    d.setFont("helvetica", b ? "bold" : "normal").setFontSize(s);
    let lines: string[];
    if (plain) lines = d.splitTextToSize(t, w) as string[];
    else {
      g.font = font; lines = [""];
      for (const word of t.split(" ")) { const now = lines[lines.length - 1], next = now ? `${now} ${word}` : word; if (now && g.measureText(next).width * mm > w) lines.push(word); else lines[lines.length - 1] = next; }
    }
    for (const l of lines) {
      if (y > 276) { d.addPage(); y = 22; }
      if (plain) { if (red) d.setTextColor(180, 20, 20); else d.setTextColor(ink); d.text(l, x, y); }
      else if (l) {
        g.font = font;
        c.width = Math.ceil(g.measureText(l).width) + 8; c.height = Math.ceil(s * 4 * 1.7);
        g.font = font; g.fillStyle = red ? "#b41414" : `rgb(${ink},${ink},${ink})`; g.textBaseline = "alphabetic"; g.fillText(l, 0, s * 4 * 1.2);
        d.addImage(c.toDataURL("image/png"), "PNG", x, y - s * 1.2 * PT, Math.min(w, c.width * mm), c.height * mm, undefined, "FAST");
      }
      y += h;
    }
    y += gap;
  };
  const im = await face(r.av);
  if (im) { d.addImage(im, "PNG", 168, 14, 22, 22, undefined, "FAST"); d.setDrawColor(20).setLineWidth(0.5).rect(168, 14, 22, 22); }
  put("Record of agreement", { s: 21, b: true, w: 140, gap: 1 });
  put(`Between this visitor and ${r.owner}, owner of ${r.site}`, { ink: 90, w: 140, gap: 4 });
  y = Math.max(y, 42); d.setDrawColor(20).setLineWidth(0.4).line(X, y - 2, X + W, y - 2); y += 5;
  if (!a.intact) put("Warning: this record has been changed since it was kept. It no longer matches its fingerprint.", { b: true, red: true, gap: 4 });
  for (const [k, v] of agreementFacts(a)) { const at = y; put(k, { ink: 90, w: 45, gap: 0 }); const end = y; if (y >= at) y = at; put(v, { x: 68, w: 122, gap: 1.6 }); y = Math.max(y, end); }
  y += 4; put("What they agreed to", { s: 13, b: true });
  for (const [n, real, title, text] of r.rules) {
    if (!real) continue;
    if (y > 262) { d.addPage(); y = 22; }
    const at = y; put(String(n), { ink: 90, w: 8, gap: 0 }); y = at;
    if (title) put(title, { x: 29, w: 161, b: true, gap: 0 });
    if (text) put(text, { x: 29, w: 161, gap: 2.2 });
  }
  const jokes = r.rules.filter((x) => !x[1]);
  if (jokes.length) {
    if (y > 256) { d.addPage(); y = 22; }
    y += 3; put("Also in the box, as jokes", { s: 13, b: true }); put(`${jokes.map((x) => `${x[0]}. ${x[2] || x[3].slice(0, 60)}`).join("; ")}. These are not part of the agreement.`);
  }
  if (y > 236) { d.addPage(); y = 22; }
  y += 3; put("What this proves", { s: 13, b: true });
  put(`Shown above the buttons: "${r.said.join(" ")}"`);
  put(`This records that someone using the browser above pressed "${r.button}" on ${r.site} at the time shown. It does not prove who that person was.`);
  put(`Fingerprint (SHA-256): ${a.hash.slice(0, 32)} ${a.hash.slice(32)}. It was made when the record was kept. If anyone edits the record, the two no longer match.`, { ink: 90, s: 9 });
}

/** makes the file and saves it. `list` is one record, or many, each starting on its own page. */
export async function agreementPdf(list: Agreement[], file?: string) {
  if (!list.length) return;
  const [{ jsPDF }] = await Promise.all([import("jspdf"), document.fonts?.load('500 40px "Space Grotesk"').catch(() => null)]);
  const d = new jsPDF({ unit: "mm", format: "a4", compress: true });
  for (const [i, a] of list.entries()) {
    if (i) d.addPage();
    const from = d.getNumberOfPages();
    await draw(d, a);
    const to = d.getNumberOfPages();
    for (let p = from; p <= to; p++) { d.setPage(p); d.setFont("helvetica", "normal").setFontSize(9).setTextColor(120); d.text(`Record ${a.id}, visitor ${a.d.code}. Page ${p - from + 1} of ${to - from + 1}`, X, 289); }
    d.setPage(to);
  }
  const one = list[0].d, name = one.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "").trim().replace(/\s+/g, "-") || "visitor";
  d.setProperties({ title: list.length > 1 ? `Records of agreement, ${one.site}` : `Record of agreement, ${one.site}` });
  d.save(file ?? `agreement-${name}-${one.code.replace("#", "")}.pdf`);
}
