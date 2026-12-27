import { avSvg, cleanAv } from "@/lib/avatars";

/** /av/Tiger-4.svg: one of the visitors' avatars (lib/avatars.ts), drawn once and kept by browsers for good. Its address is made by lib/avUrl.ts. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const av = cleanAv((await params).name.replace(/\.svg$/, "").replace("-", ":"));
  if (!av) return new Response("Not found", { status: 404 });
  return new Response(avSvg(av), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
