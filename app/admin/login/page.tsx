import "../../login.css";
import "../../loginGuard.css";
import "../../pinBoxes.css";
import { redirect } from "next/navigation";
import { hasPin, isAdmin, knownDevice, PIN_TRIES, pinFits, rememberedHere } from "@/lib/auth";
import { headers } from "next/headers";
import { getSettings } from "@/lib/data";
import { ipHash, ipOf, loginBlocked } from "@/lib/opsServer";
import LoginBox from "@/components/admin/LoginBox";
import { faceArt } from "@/components/admin/loginArt";
import { toonVars } from "@/components/site/AwardToon";
import { LOOK_SCRIPT } from "@/lib/adminLook";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign in", robots: { index: false } };
// the browser's own empty page is dark too, so nothing white shows before the stage does
export const viewport = { colorScheme: "dark" as const, themeColor: "#070b0d" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ gone?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const [s, device, { gone }, mine, pin, fits, wait] = await Promise.all([getSettings(), knownDevice(), searchParams, rememberedHere(), hasPin(), pinFits(), headers().then((h) => loginBlocked(ipHash(ipOf(h))))]);
  // a remembered browser's PIN is closed after too many wrong ones, and while it's on but none is chosen yet; a finger or face there still works
  const pinOk = s.ops.pin.on && pin && !!mine && mine.tries < PIN_TRIES, finger = s.ops.finger.on && !!mine?.finger;
  const here = mine && { pin: pinOk, longer: !fits, finger, closed: s.ops.pin.on && !pinOk && !finger, username: s.adminUsername };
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
        face={s.ops.face.on ? { art: faceArt(s.mascot), vars: toonVars(s.mascot) } : null}
        tz={s.timezone || "Asia/Dhaka"}
        device={device}
        here={here}
        canRemember={s.ops.remember.on}
        guard={s.ops.guard.on ? { m: s.mascot, lines: s.ops.guard } : null}
        wait={wait}
        /* "you were signed out" is only true for a browser that has signed in before; a stranger landing on /admin sees nothing about it */
        gone={gone === "1" && !!device}
      />
      <p className="lgn-foot">single admin account · <a href="/">back to site</a></p>
    </main>
  );
}
