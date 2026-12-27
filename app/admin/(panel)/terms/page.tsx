import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { listAgreements } from "@/lib/termsServer";
import TermsStudio from "@/components/admin/TermsStudio";

/** The Terms box's dashboard page: live screens, every rule and word, and the agreements kept (components/admin/TermsStudio.tsx). */
export default async function TermsPage() {
  await requireAdmin(); // pages render in parallel with the layout, so each page must check too
  const [s, list] = await Promise.all([getSettings(), listAgreements(10)]);
  return (
    <div className="adm-page hst-page">
      <TermsStudio first={s.terms} nick={s.nickname || s.fullName} log={{ on: s.ops.vlog.on, loc: s.ops.vlog.loc }} kept={list} tz={s.timezone || "Asia/Dhaka"} bin={s.ops.bin.on ? s.ops.bin.days : 0} />
    </div>
  );
}
