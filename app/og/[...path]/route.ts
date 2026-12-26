import { excerpt } from "@/components/site/Markdown";
import { getItem, getItems, getSection, getSections, getSettings } from "@/lib/data";
import { homeMark, itemMark, ownPicture, picturesOf, sectionMark, sectionPictures, siteHost } from "@/lib/preview";
import { drawHome, drawItem, drawOwn, drawSection } from "@/lib/previewArt";
import { isConnectLayout } from "@/lib/settings";

// The picture under a shared link: /og/home.jpg, /og/s/<section>.jpg, /og/e/<entry>.jpg (lib/preview.ts makes the addresses).
export const maxDuration = 30;

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = (await ctx.params).path.join("/").replace(/\.jpg$/, "");
  const s = await getSettings(), host = siteHost(), v = new URL(req.url).searchParams.get("v");
  const home = async (auto = false) => {
    const own = !auto && ownPicture(s) ? await drawOwn(ownPicture(s)) : null;
    if (own) return own;
    const secs = await getSections({ visibleOnly: true });
    return drawHome(s, host, secs.map((x) => x.nav_emoji).filter(Boolean));
  };
  try {
    let body: Buffer, mark: string;
    const sec = /^s\/([a-z0-9-]+)$/.exec(path), ent = /^e\/(\d{1,9})$/.exec(path);
    if (path === "auto") { body = await home(true); mark = ""; } // the dashboard's look at the drawn one
    else if (path === "home" || s.ops.private.on) { body = await home(); mark = homeMark(s); } // private mode: nothing from inside
    else if (sec) {
      const section = await getSection({ slug: sec[1] }, true);
      if (!section) return new Response("Not found", { status: 404 });
      const items = await getItems(section.id, { visibleOnly: true });
      body = await drawSection(s, host, { ...section, chat: isConnectLayout(section.layout) }, sectionPictures(items));
      mark = sectionMark(s, section, items);
    } else if (ent) {
      const it = await getItem(Number(ent[1])), section = it && it.visible ? await getSection({ id: it.section_id }, true) : null;
      if (!it || !section) return new Response("Not found", { status: 404 });
      body = await drawItem(s, host, section, { title: it.title || section.title, subtitle: it.subtitle, text: excerpt(it.body, 170), options: it.type === "poll" ? it.poll_options : [] }, picturesOf(it));
      mark = itemMark(s, section, it);
    } else return new Response("Not found", { status: 404 });
    // the address changes with what's on it, so a right one can be kept for good; an old one only for a little while
    return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg", "Content-Length": String(body.length), "Cache-Control": v === mark ? "public, max-age=86400, s-maxage=31536000" : "public, max-age=300, s-maxage=600" } });
  } catch (e) {
    console.error("link preview", path, e);
    // better the plain photo than no picture at all
    return s.avatarUrl ? new Response(null, { status: 302, headers: { Location: s.avatarUrl, "Cache-Control": "no-store" } }) : new Response("Not available", { status: 503 });
  }
}
