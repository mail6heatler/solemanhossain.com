import "../../login.css";
import { redirect } from "next/navigation";
import { isAdmin, knownDevice } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import LoginBox from "@/components/admin/LoginBox";
import { LOOK_SCRIPT } from "@/lib/adminLook";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign in", robots: { index: false } };
// the browser's own empty page is dark too, so nothing white shows before the stage does
export const viewport = { colorScheme: "dark" as const, themeColor: "#070b0d" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ gone?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const [s, device, { gone }] = await Promise.all([getSettings(), knownDevice(), searchParams]);
  const nick = (s.nickname || s.fullName).split(" ")[0];
  return (
    <main className="lgn">
      {/* the two fonts come with the page, or its words change shape as they arrive. Real links, which React puts in <head>: its preload() only names them at the page's end */}
      {["space-grotesk-latin-1", "syne-latin-1"].map((f) => <link key={f} rel="preload" href={`/fonts/${f}.woff2`} as="font" type="font/woff2" crossOrigin="" />)}
      {/* the dashboard's theme, ready for the moment signing in leads there: no page loads then, so its own script can't run */}
      <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      <div className="lgn-sky" aria-hidden><i /><i /><i /></div>
      <div className="lgn-grid" aria-hidden />
      <LoginBox
        nick={nick}
        initial={(s.nickname || s.fullName).slice(0, 1).toUpperCase()}
        tz={s.timezone || "Asia/Dhaka"}
        device={device}
        /* "you were signed out" is only true for a browser that has signed in before; a stranger landing on /admin sees nothing about it */
        gone={gone === "1" && !!device}
      />
      <p className="lgn-foot">single admin account · <a href="/">back to site</a></p>
    </main>
  );
}
