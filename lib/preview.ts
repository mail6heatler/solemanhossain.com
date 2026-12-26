import { createHash } from "crypto";
import type { Metadata } from "next";
import type { Item, Section } from "./data";
import { excerpt } from "@/components/site/Markdown";
import type { SiteSettings } from "./settings";

// What an app shows under a shared link (WhatsApp, Facebook, Messenger, LinkedIn, X…): title, words and a 1200 × 630 picture.
// The home page, every section and every card have their own (2026-12-26); lib/previewArt.tsx draws the picture and
// app/og/[...path]/route.ts serves it. It must stay out of /api, which robots.txt closes to the apps' own readers.
// The address carries a mark of what's on the picture (`v`), because apps remember a picture by its address: change the photo
// or the words and it gets a new one.

/** Raise it when the drawing itself changes, so apps fetch the pictures again. */
const DESIGN = 2;
export const PREVIEW = { w: 1200, h: 630 } as const;

export const siteHost = () => process.env.VERCEL_PROJECT_PRODUCTION_URL || `localhost:${process.env.PORT || 3000}`;
export const siteOrigin = () => `${process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https" : "http"}://${siteHost()}`;

const mark = (...parts: unknown[]) => createHash("sha1").update(JSON.stringify([DESIGN, ...parts])).digest("hex").slice(0, 10);
const look = (s: SiteSettings) => [s.defaultTheme, s.mood];

/** The pictures an entry can show: photos, a PDF's first page, a video's still. */
export const picturesOf = (it: Item) => it.media.map((m) => (m.type === "image" ? m.url : m.thumb || "")).filter(Boolean);
/** The owner's own picture, if they chose one under Settings → Link preview. */
export const ownPicture = (s: SiteSettings) => (s.ops.share.on ? s.ops.share.image : "");

export const homeMark = (s: SiteSettings) => mark("home", ownPicture(s) || [look(s), s.avatarUrl, s.fullName, s.nickname, s.siteTitle, s.headline1, s.headline2]);
export const sectionMark = (s: SiteSettings, sec: Section, items: Item[]) =>
  mark("section", look(s), sec.title, sec.subtitle, sec.nav_label, sec.nav_emoji, sec.layout, sectionPictures(items));
export const itemMark = (s: SiteSettings, sec: Section, it: Item) =>
  mark("item", look(s), sec.nav_label, sec.nav_emoji, it.title, it.subtitle, it.type, it.poll_options, picturesOf(it)[0] ?? excerpt(it.body, 170));

export const sectionPictures = (items: Item[]) => items.map((it) => picturesOf(it)[0]).filter(Boolean).slice(0, 3);

export const homePicture = (s: SiteSettings) => `/og/home.jpg?v=${homeMark(s)}`;
/** The drawn one, whatever the owner chose: the dashboard shows it beside their own. */
export const autoPicture = (s: SiteSettings) => `/og/auto.jpg?v=${mark("auto", look(s), s.avatarUrl, s.fullName, s.nickname, s.siteTitle, s.headline1, s.headline2)}`;
export const sectionPicture = (s: SiteSettings, sec: Section, items: Item[]) => `/og/s/${sec.slug}.jpg?v=${sectionMark(s, sec, items)}`;
export const itemPicture = (s: SiteSettings, sec: Section, it: Item) => `/og/e/${it.id}.jpg?v=${itemMark(s, sec, it)}`;

type Card = { title: string; text: string; image: string };
export const homeCard = (s: SiteSettings): Card => ({
  title: (s.ops.share.on && s.ops.share.title) || s.siteTitle, text: (s.ops.share.on && s.ops.share.text) || s.siteDescription, image: homePicture(s),
});
export const sectionCard = (s: SiteSettings, sec: Section, items: Item[]): Card => ({ title: `${sec.title} · ${s.nickname || s.fullName}`, text: sec.subtitle || s.siteDescription, image: sectionPicture(s, sec, items) });
export const itemCard = (s: SiteSettings, sec: Section, it: Item): Card => ({
  title: it.title || sec.title,
  text: [it.subtitle, excerpt(it.body, 150)].filter(Boolean).join(" · ") || sec.subtitle || s.siteDescription,
  image: itemPicture(s, sec, it),
});

/** The tags an app reads. `path` is the page's own address; the layout leaves it out, as every page inherits its tags. */
export function previewTags(s: SiteSettings, c: Card, path?: string): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { type: "website", siteName: s.siteTitle, title: c.title, description: c.text, ...(path ? { url: path } : {}),
      images: [{ url: c.image, width: PREVIEW.w, height: PREVIEW.h, type: "image/jpeg", alt: c.title }] },
    twitter: { card: "summary_large_image", title: c.title, description: c.text, images: [{ url: c.image, alt: c.title }] },
  };
}
