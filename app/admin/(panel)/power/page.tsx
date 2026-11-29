import { requireAdmin } from "@/lib/auth";
import { getSections } from "@/lib/data";
import { powerLive } from "@/lib/powerServer";
import PowerStudio from "@/components/admin/PowerStudio";

/** The Power Station: load-shedding mode's switchboard, gauges, grid map, schedule, light tray and log book (components/admin/PowerStudio.tsx). */
export default async function PowerPage() {
  await requireAdmin(); // pages render in parallel with the layout, so each page must check too
  const [live, sections] = await Promise.all([powerLive(), getSections()]);
  return (
    <div className="adm-page hst-page">
      <PowerStudio first={live} sections={[{ slug: "hero", name: "Hero" }, ...sections.map((s) => ({ slug: s.slug, name: s.nav_label || s.title }))]} />
    </div>
  );
}
