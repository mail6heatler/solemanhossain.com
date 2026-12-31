import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSettings, getSections, getSection, getItem, getItems } from "@/lib/data";
import { PassCard, passView, TickList, tripContext } from "@/components/site/TripFrame";
import { SiteShell } from "@/components/site/Chrome";
import Markdown, { excerpt } from "@/components/site/Markdown";
import { Mood } from "@/components/site/SectionBody";
import { EntryGallery } from "@/components/site/MediaView";
import PollCard from "@/components/site/PollCard";
import Reactions from "@/components/site/Reactions";
import { awardFacts } from "@/lib/awardItem";
import BackLink from "@/components/site/BackLink";
import { Split } from "@/components/site/Split";
import EntryFull from "@/components/site/EntryFull";
import { hasStudio } from "@/lib/settings";
import { noteLookOf } from "@/lib/cardLook";
import { pageLookOf } from "@/lib/drawnCard";
import { itemCard, previewTags } from "@/lib/preview";

type P = { params: Promise<{ slug: string; id: string }> };

// every visible entry is made when the site is built, so even the first visitor gets it at once; one added later is made
// on its first visit and kept. Dashboard changes clear them (`refresh` in actions.ts), and the old copy is served while
// the new one is made, so nobody waits for the database.
export const revalidate = 300;
export async function generateStaticParams() {
  try {
    const sections = await getSections({ visibleOnly: true });
    const lists = await Promise.all(sections.map(async (s) => (await getItems(s.id, { visibleOnly: true })).map((it) => ({ slug: s.slug, id: String(it.id) }))));
    return lists.flat();
  } catch {
    return []; // a database that can't be reached at build time just means pages are made on first visit, as before
  }
}

async function load(slug: string, id: string) {
  const section = await getSection({ slug }, true);
  const item = /^\d+$/.test(id) ? await getItem(Number(id)) : null;
  if (!section || !item || !item.visible || item.section_id !== section.id) return null;
  return { section, item };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug, id } = await params;
  const d = await load(slug, id);
  if (!d) return {};
  const s = await getSettings();
  return {
    title: d.item.title,
    description: d.item.subtitle || excerpt(d.item.body, 160),
    // private mode: a shared link shows the home page's preview, nothing from inside
    ...(s.ops.private.on ? {} : previewTags(s, itemCard(s, d.section, d.item), `/s/${d.section.slug}/${d.item.id}`)),
  };
}

export default async function EntryPage({ params }: P) {
  const { slug, id } = await params;
  const d = await load(slug, id);
  if (!d) notFound();
  const { section, item } = d;
  const [settings, sections] = await Promise.all([getSettings(), getSections({ visibleOnly: true })]);
  const line = section.layout === "study" ? item.study.line : "";
  // an entry of a Boarding passes section shows the same pass, with the same number, as its frame
  const trip = section.layout === "tickets"
    ? passView(item, { ...tripContext(settings, section), index: (await getItems(section.id, { visibleOnly: true })).findIndex((x) => x.id === item.id) })
    : null;

  // a G1 note opens as its full view: a page of parts the owner can lay out in the dashboard
  if (hasStudio(section.layout)) {
    // a collectible card keeps the number it has in the row: its place among its subsection's entries
    const factNo = section.layout === "notes" && pageLookOf(noteLookOf(item.category, item.card.look)) === "fact"
      ? (await getItems(section.id, { visibleOnly: true })).filter((x) => x.category === item.category).findIndex((x) => x.id === item.id) + 1 : 1;
    return (
      <SiteShell settings={settings} sections={sections} onHome={false}>
        <EntryFull item={item} section={section} settings={settings} factNo={Math.max(1, factNo)} index={["tickets", "study", "comic", "awards"].includes(section.layout) ? Math.max(0, (await getItems(section.id, { visibleOnly: true })).findIndex((x) => x.id === item.id)) : undefined} />
      </SiteShell>
    );
  }

  return (
    <SiteShell settings={settings} sections={sections} onHome={false}>
      <article className="entry">
        <BackLink href={`/#${section.slug}`} label={section.title} />
        <div className="meta" style={{ marginTop: 26 }}>
          {section.code && <span className="chip dark">{section.code}</span>}
          {item.category && <span className="chip">{item.category}</span>}
          {item.status && <span className="chip line">{item.status}</span>}
          {item.date_label && <span>{item.date_label}</span>}
          {item.location && <span><i className="ti ti-map-pin" /> {item.location}</span>}
          <Mood mood={item.mood} />
        </div>
        <h1 className={settings.effects.splittext ? "reveal split-host" : undefined}><Split text={item.title} on={settings.effects.splittext} /></h1>
        {item.subtitle && <p className="lead">{item.subtitle}</p>}
        {section.layout === "awards" && awardFacts(item).length > 0 && <dl className="aw-facts">{awardFacts(item).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        {line && <blockquote className="entry-line"><span>{line}</span></blockquote>}
        {trip?.frame === "ticket" && <PassCard view={trip} />}
        {trip?.frame === "bucket" && <TickList ticks={trip.ticks} />}
        <EntryGallery media={item.media} title={item.title} morphName={settings.effects.morph ? `entry-${item.id}` : undefined} />
        {item.type === "poll" ? <div style={{ maxWidth: 520, marginTop: 20 }}><PollCard id={item.id} options={item.poll_options} confetti={settings.effects.confetti} /></div> : null}
        <Markdown>{item.body}</Markdown>
        {settings.effects.reactions && <Reactions id={item.id} talk={item.talk} />}
        {item.tags.length > 0 && <div className="tags" style={{ marginTop: 26 }}>{item.tags.map((t) => <span key={t}>{t}</span>)}</div>}
        {item.links.length > 0 && (
          <div className="btn-row">
            {item.links.map((l, i) => (
              <a key={i} href={l.url} className={i === 0 ? "btn-ink" : "btn-line"} {...(l.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {l.label}{l.url.startsWith("http") && <i className="ti ti-arrow-up-right" />}
              </a>
            ))}
          </div>
        )}
      </article>
    </SiteShell>
  );
}
