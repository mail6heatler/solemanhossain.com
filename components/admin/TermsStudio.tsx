"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveTerms } from "@/app/actions";
import { agDrop, agList, agOne, agSome } from "@/app/termsActions";
import { vlUndo } from "@/app/visitorActions";
import { avSvg } from "@/lib/avatars";
import { DEFAULT_TERMS, RULE_MAX, RULE_MOVES, TERMS_LIMITS, TERMS_MAX, termsLines, termsSig, type Agreement, type AgreementRow, type RuleMove, type TermsRule, type TermsSettings } from "@/lib/terms";
import { clockIn, dayIn } from "@/lib/visits";
import type { TermsStudioMsg } from "@/components/site/TermsBox";
import { SaveBar, SiteScreens } from "./ChromeStudio";
import { Ask, binNote, type AskFor } from "./visitors/parts";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
type Word = keyof typeof TERMS_MAX;

/* small pieces of the page, outside the editor so typing never remounts them */
const Box = ({ title, children, open = true, id }: { title: string; children: React.ReactNode; open?: boolean; id?: string }) => (
  <details className="c box" open={open} id={id}><summary><span>{title}</span><i className="ti ti-chevron-down" /></summary><div className="f">{children}</div></details>
);
const Sw = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) => (
  <label className="switch"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>
);

/** one rule: its number, title and whether it's real, opening to its words */
function Rule({ r, i, n, open, onOpen, put, move, drop }: { r: TermsRule; i: number; n: number; open: boolean; onOpen: () => void; put: (p: Partial<TermsRule>) => void; move: (by: number) => void; drop: () => void }) {
  return (
    <li className={`tst-rule${r.real ? " real" : ""}`}>
      <div className="tst-line">
        <b>{i + 1}</b>
        <button type="button" className="tst-t" aria-expanded={open} onClick={onOpen}>{r.emoji && <span className="tst-e">{r.emoji}</span>}{r.title || r.text || "New rule"}</button>
        <button type="button" className={`tst-kind${r.real ? " on" : ""}`} title={r.real ? "Part of the agreement. Press to make it a joke" : "A joke, not part of the agreement. Press to make it real"} onClick={() => put({ real: !r.real })}>{r.real ? "Real" : "Joke"}</button>
        <button type="button" className="tst-i" aria-label={`Move rule ${i + 1} up`} disabled={i === 0} onClick={() => move(-1)}><i className="ti ti-arrow-up" /></button>
        <button type="button" className="tst-i" aria-label={`Move rule ${i + 1} down`} disabled={i === n - 1} onClick={() => move(1)}><i className="ti ti-arrow-down" /></button>
        <button type="button" className="tst-i" aria-label={`Remove rule ${i + 1}`} disabled={n === 1} onClick={drop}><i className="ti ti-trash" /></button>
      </div>
      {open && <div className="tst-in"><input className="inp" aria-label="Title" placeholder="Title" maxLength={RULE_MAX.title} value={r.title} onChange={(e) => put({ title: e.target.value })} /><textarea className="inp" aria-label="The rule" placeholder="The rule itself" rows={3} maxLength={RULE_MAX.text} value={r.text} onChange={(e) => put({ text: e.target.value })} />
        <div className="tst-fun"><label>Emoji<input className="inp" maxLength={24} value={r.emoji} placeholder="None" onChange={(e) => put({ emoji: e.target.value })} /></label><label>As it scrolls in<select className="inp" value={r.move} onChange={(e) => put({ move: e.target.value as RuleMove })}>{Object.entries(RULE_MOVES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label></div></div>}
    </li>
  );
}

/** every agreement kept: one PDF each, or all of them in one file */
function Kept({ first, tz, bin, say }: { first: { rows: AgreementRow[]; total: number; no: number }; tz: string; bin: number; say: (t: string, bad?: boolean, bin?: number | null) => void }) {
  const [d, setD] = useState(first), [n, setN] = useState(10), [busy, setBusy] = useState(""), [ask, setAsk] = useState<AskFor | null>(null);
  useEffect(() => setD(first), [first]);
  const load = (k = n) => agList(k).then(setD).catch(() => say("The list couldn't be loaded. Try again.", true));
  const pdf = async (id: number) => {
    setBusy(String(id));
    try { const a = await agOne(id); if (a) await (await import("../agreementPdf")).agreementPdf([a]); else { say("That one isn't kept any more.", true); void load(); } } catch { say("The PDF couldn't be made. Try again.", true); }
    setBusy("");
  };
  const all = async () => {
    setBusy("all");
    try {
      const list: Agreement[] = [];
      for (let part = await agSome(0); part.length; part = part.length < 100 ? [] : await agSome(part[part.length - 1].id)) list.push(...part);
      await (await import("../agreementPdf")).agreementPdf(list, "agreements.pdf");
      say(`${list.length} agreement${list.length === 1 ? "" : "s"} in one PDF`);
    } catch { say("The PDF couldn't be made. Try again.", true); }
    setBusy("");
  };
  return (<>
    <div className="hint">Written the moment someone agrees and never changed after. Each has a fingerprint that shows if it was. {d.no > 0 ? `${d.no} ${d.no === 1 ? "person" : "people"} pressed Reject. Only the number is kept.` : "Nobody has pressed Reject yet."}</div>
    {d.rows.length ? (
      <ul className="ops-list">{d.rows.map((a) => (
        <li key={a.id}>
          <span className="tst-av" dangerouslySetInnerHTML={{ __html: avSvg(a.av) }} />
          <span className="grow"><b>{a.name}</b><small suppressHydrationWarning>{a.name !== a.funny ? `was ${a.funny} · ` : ""}{dayIn(a.at, tz)}, {clockIn(a.at, tz)} · {a.read ? "read it all" : "skipped"} · {a.loc === "shared" ? "shared location" : a.loc === "no" ? "didn't share location" : a.loc === "off" ? "location not found" : "no location"}</small></span>
          <button type="button" className="b-out b-sm" disabled={!!busy} onClick={() => pdf(a.id)}><i className="ti ti-file-download" />{busy === String(a.id) ? "Making…" : "PDF"}</button>
          <button type="button" className="b-danger b-sm" aria-label={`Delete ${a.name}'s agreement`} onClick={() => setAsk({ h: `Delete ${a.name}'s agreement?`, p: `This is your proof that they agreed. They go through the rules again on their next visit.${binNote(bin)}`, yes: "Yes, delete", run: async () => { const r = await agDrop(a.id).catch(() => null); say(r ? "Agreement deleted" : "That didn't work. Try again.", !r, r?.bin); void load(); } })}><i className="ti ti-trash" /></button>
        </li>
      ))}</ul>
    ) : <div className="hint">No agreements yet. The first visitor who presses Agree shows up here.</div>}
    {d.total > 0 && <div className="btns"><button type="button" className="b-mint b-sm" disabled={!!busy} onClick={all}><i className="ti ti-file-download" />{busy === "all" ? "Making the PDF…" : `Download all ${d.total} in one PDF`}</button>{d.total > d.rows.length && <button type="button" className="b-out b-sm" onClick={() => { setN(n + 30); void load(n + 30); }}>Show more ({d.total - d.rows.length} left)</button>}</div>}
    <div className="hint">They aren&apos;t in your backups, because those are easy to pass around. Download them now and then to keep a copy of your own.</div>
    {ask && <Ask a={ask} done={() => setAsk(null)} />}
  </>);
}

/**
 * The Terms box's dashboard page (/admin/terms): your real homepage on a computer and a phone screen (`/?terms=studio`, components/site/TermsBox.tsx)
 * with the box over it, using this page's unsaved words, and everything about it beside them. One Save writes settings.terms (saveTerms), which asks
 * everyone again when a real rule changed.
 */
export default function TermsStudio({ first, nick, log, kept, tz, bin }: { first: TermsSettings; nick: string; log: { on: boolean; loc: boolean }; kept: { rows: AgreementRow[]; total: number; no: number }; tz: string; bin: number }) {
  const router = useRouter();
  const [saved, setSaved] = useState(first), [d, setD] = useState(first), [again, setAgain] = useState(false), [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ t: string; bad?: boolean; bin?: number | null } | null>(null);
  const [play, setPlay] = useState(1), [at, setAt] = useState<TermsStudioMsg["at"]>("box"), [open, setOpen] = useState("");
  const dirty = !same(d, saved) || again, asks = again || termsSig(d) !== termsSig(saved);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), note.bin ? 8000 : 4000); return () => clearTimeout(t); }, [note]);

  const set = (p: Partial<TermsSettings>) => setD((x) => ({ ...x, ...p }));
  const rules = (fn: (l: TermsRule[]) => TermsRule[]) => setD((x) => ({ ...x, rules: fn(x.rules) }));
  const show = (w: TermsStudioMsg["at"]) => { setAt(w); setPlay((n) => n + 1); };
  const add = () => { const id = `n${Date.now().toString(36)}`; rules((l) => [...l, { id, real: false, title: "", text: "", emoji: "😄", move: "pop" }]); setOpen(id); };
  const lines = termsLines(d, log), draft: TermsStudioMsg = { type: "lc-terms-draft", t: d, lines, nick, play, at };
  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    const t = { ...d, rules: d.rules.filter((r) => r.title.trim() || r.text.trim()) };
    const r = await saveTerms(t, again).catch(() => null);
    setSaving(false);
    if (!r || !r.ok) { setNote({ t: r && !r.ok ? r.error : "That didn't save. Check your connection and try again.", bad: true }); return; }
    const now = { ...t, ver: r.ver };
    setNote({ t: r.ver !== saved.ver ? "Saved. Everyone is asked again on their next visit." : "Saved. It's live on your site." });
    setD(now); setSaved(now); setAgain(false); router.refresh();
  };
  const txt = (k: Word, label: string, hint?: string) => <div className="fl" key={k}><label htmlFor={`tm-${k}`}>{label}</label><input id={`tm-${k}`} className="inp" maxLength={TERMS_MAX[k]} value={d[k]} placeholder={DEFAULT_TERMS[k]} onChange={(e) => set({ [k]: e.target.value })} />{hint && <div className="hint">{hint}</div>}</div>;
  const area = (k: Word, label: string, rows: number, hint: string) => <div className="fl" key={k}><label htmlFor={`tm-${k}`}>{label}</label><textarea id={`tm-${k}`} className="inp" rows={rows} maxLength={TERMS_MAX[k]} value={d[k]} onChange={(e) => set({ [k]: e.target.value })} /><div className="hint">{hint}</div></div>;
  const count = (s: string) => new Set(s.split(/[\s,]+/).filter(Boolean)).size, real = d.rules.filter((r) => r.real).length;

  return (
    <div className="stu cs">
      <header className="stu-top">
        <div className="stu-name"><h1 className="adm-h">Terms box</h1><p className="adm-sub">{d.on ? "On: visitors agree once before they come in" : "Off: visitors go straight in, and their visits are recorded as before (the preview still shows it, so you can edit)"}{dirty ? " · changes not saved" : ""}</p></div>
        <div className="btns stu-topbtns">
          <label className="switch cs-show"><input type="checkbox" checked={d.on} onChange={(e) => set({ on: e.target.checked })} />{d.on ? "On" : "Off"}</label>
          <a href="/?terms=show" target="_blank" className="b-out b-sm"><i className="ti ti-eye" />View on site</a>
        </div>
      </header>

      <div className="cs-work">
        <SiteScreens src="/?terms=studio" draft={draft} ready="lc-terms-ready" hint="Your real homepage with the box over it, using your changes before saving. Everything in it works, and nothing here is counted or kept" />

        <div className="cs-grid">
          <div className="cs-panel">
            <div className="mzs-bench">
              <div className="mzs-bench-top"><b>Show</b><span className="hint">On both screens, with your unsaved changes.</span></div>
              <div className="hst-chips">{([["box", "id", "The box"], ["end", "check", "The buttons at the end"], ["reject", "door", "What happens on Reject"]] as const).map(([k, icon, l]) => <button key={k} type="button" className={`hst-chip${at === k ? " on" : ""}`} onClick={() => show(k)}><i className={`ti ti-${icon}`} /> {l}</button>)}</div>
            </div>

            <Box title={`The rules (${d.rules.length}, ${real} real)`}>
              <div className="hint">Real rules are what people agree to: they get a pin and go into the PDF word for word. Jokes are listed there separately, as not part of it. Change a real rule and everyone is asked again.</div>
              <ol className="tst-rules">{d.rules.map((r, i) => (
                <Rule key={r.id} r={r} i={i} n={d.rules.length} open={open === r.id} onOpen={() => setOpen(open === r.id ? "" : r.id)}
                  put={(p) => rules((l) => l.map((x) => (x.id === r.id ? { ...x, ...p } : x)))} drop={() => rules((l) => l.filter((x) => x.id !== r.id))}
                  move={(by) => rules((l) => { const n = [...l], [x] = n.splice(i, 1); n.splice(i + by, 0, x); return n; })} />
              ))}</ol>
              <div className="btns"><button type="button" className="b-out b-sm" disabled={d.rules.length >= RULE_MAX.n} onClick={add}><i className="ti ti-plus" />Add a rule</button></div>
              {asks && saved.on && <div className="hint tst-again"><i className="ti ti-refresh" /> When you save, everyone is asked again.</div>}
              <Sw checked={again} onChange={setAgain}>Ask everyone again, even without a changed rule</Sw>
            </Box>

            <Box title="Look and fun">
              <div className="fl"><label htmlFor="tm-size">Size of the box <b>{d.size}%</b></label><input id="tm-size" type="range" min={TERMS_LIMITS.size[0]} max={TERMS_LIMITS.size[1]} step={5} value={d.size} onChange={(e) => set({ size: Number(e.target.value) })} /><div className="hint">It fits every screen by itself. This makes it bigger or smaller on all of them, never past the edges.</div></div>
              <div className="fl"><label htmlFor="tm-blur">Blur over your site behind it <b>{d.blur === 0 ? "none" : d.blur}</b></label><input id="tm-blur" type="range" min={TERMS_LIMITS.blur[0]} max={TERMS_LIMITS.blur[1]} value={d.blur} onChange={(e) => set({ blur: Number(e.target.value) })} /><div className="hint">A phone too slow for blur gets a dark cover instead.</div></div>
              <Sw checked={d.emojis} onChange={(emojis) => set({ emojis })}>Moving emojis beside the rules</Sw>
              <Sw checked={d.peek} onChange={(peek) => set({ peek })}>Mini Shourobh peeks over the box, and claps for whoever reads it all</Sw>
              <Sw checked={d.ride} onChange={(ride) => set({ ride })}>A rickshaw drives along as they read</Sw>
              <div className="hint">Agree and Reject stay still and plain on purpose. A button that runs away would make the agreements worth nothing. None of this asks anyone again.</div>
            </Box>

            <Box title="Agreements kept" id="kept"><Kept first={kept} tz={tz} bin={bin} say={(t, bad, b) => setNote({ t, bad, bin: b })} /></Box>

            <Box title="Location">
              <Sw checked={d.loc} onChange={(loc) => set({ loc })}>After Agree, their browser asks for their exact location</Sw>
              <div className="hint">They can press Block and still come in. Your visitor list then says “Didn&apos;t share location”.{!(log.on && log.loc) && " Right now nothing is asked, because the visitor log or its Exact location is off."} {!(log.on && log.loc) && <a href="/admin/settings?tab=visitors">Turn it on in Settings</a>}</div>
              <span className="lab">Always above the buttons</span>
              <ul className="tst-fixed">{lines.map((l) => <li key={l[0]}><i className={`ti ti-${l[0]}`} /><span>{l[1]}<b>{l[2]}</b>{l[3]}</span></li>)}</ul>
              <div className="hint">These follow your switches and can&apos;t be edited. They&apos;re what makes an agreement worth something, so they show even to people who skip.</div>
            </Box>

            <Box title="Names" open={false}>
              {area("wordsA", "First words", 4, "A funny name is one word from here, one from below and a number, like PinkBunny10.")}
              {area("wordsB", "Second words", 4, `That's ${(count(d.wordsA) * count(d.wordsB) * 99).toLocaleString("en-US")} names. Nobody gets one that was already taken.`)}
              {txt("boss", "Names nobody may use", "Yours. Anything containing these is refused, also with numbers for letters.")}
              {txt("bossSay", "What someone who tries it reads")}
            </Box>

            <Box title="Words on the box" open={false}>
              <div className="f2">{txt("title", "Title")}{txt("pass", "Top of the pass")}</div>
              <div className="f2">{txt("skip", "The skip button")}{txt("end", "Above the buttons")}</div>
              <div className="f3">{txt("yes", "Agree")}{txt("no", "Reject")}{txt("stamp", "The stamp")}</div>
              {area("cheers", "What it says while they scroll", 6, "One per line, spread over the way down. The last one shows at the end.")}
              {txt("hello", "Welcome, when they shared their location", "{name} becomes their name.")}
              {txt("helloNo", "Welcome, when they didn't")}
            </Box>

            <Box title="When they press Reject" open={false}>
              <div className="btns"><button type="button" className="hst-chip on" onClick={() => show("reject")}>▶ Play</button></div>
              {txt("sign", "The shop's sign", `{nick} becomes ${nick}.`)}
              <div className="f2">{txt("say1", "First he says")}{txt("say2", "Then")}</div>
              <div className="f2">{txt("say3", "Then, with a tear")}{txt("say4", "And, as the lights go out")}</div>
              <div className="f2">{txt("note", "On the shutter")}{txt("noteSmall", "Under it")}</div>
              <div className="f2">{txt("back", "The button to come back")}{txt("backSay", "When they come back")}</div>
            </Box>

            <div className="btns"><button type="button" className="b-out b-sm" onClick={() => setD({ ...DEFAULT_TERMS, on: d.on, ver: d.ver })}>Back to the starting rules and words</button></div>
          </div>
        </div>
      </div>
      {note && <div className={`adm-toast stu-toast${note.bad ? " bad" : ""}`} role="status">{note.t}{note.bin && <button type="button" className="tst-undo" onClick={async () => { const b = note.bin!; const r = await vlUndo(b).catch(() => null); setNote({ t: r?.ok ? "Put back" : "That didn't work. It's in Settings, Backups, Recycle bin.", bad: !r?.ok }); router.refresh(); }}>Undo</button>}</div>}
      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={() => { setD(saved); setAgain(false); }} />
    </div>
  );
}
