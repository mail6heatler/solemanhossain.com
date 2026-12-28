import "../../login.css";
import { redirect } from "next/navigation";
import { isAdmin, knownDevice } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import LoginBox from "@/components/admin/LoginBox";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ gone?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const [s, device, { gone }] = await Promise.all([getSettings(), knownDevice(), searchParams]);
  const nick = (s.nickname || s.fullName).split(" ")[0];
  return (
    <main className="lgn">
      <div className="lgn-sky" aria-hidden><i /><i /><i /></div>
      <div className="lgn-grid" aria-hidden />
      <LoginBox
        nick={nick}
        site={s.fullName}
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
