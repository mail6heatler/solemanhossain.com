import type { SiteSettings } from "@/lib/settings";
import MyAgreement from "./MyAgreement";
import ShareLocation from "./ShareLocation";

/** The end of the page: the visitor log's line, the button for sharing an exact location (Settings → Visitors), and a visitor's own copy of their agreement (Terms box) */
export function VisitNote({ s }: { s: Pick<SiteSettings, "ops" | "terms"> }) {
  const v = s.ops.vlog;
  if (!v.on && !s.terms.on) return null;
  return <div className="vl-note">{v.on && <span>{v.note}</span>}{v.on && v.loc && <ShareLocation label={v.locBtn} />}{s.terms.on && <MyAgreement />}</div>;
}
