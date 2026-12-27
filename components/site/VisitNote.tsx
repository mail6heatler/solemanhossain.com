import type { SiteSettings } from "@/lib/settings";
import MyAgreement from "./MyAgreement";
import MyPass from "./MyPass";
import ShareLocation from "./ShareLocation";

/** The end of the page: the visitor log's line, the button for sharing an exact location (Settings → Visitors), and a visitor's own pass and copy of their agreement (Terms box). `data-pass` is how the pencils beside a name know My pass is here. */
export function VisitNote({ s }: { s: Pick<SiteSettings, "ops" | "terms"> }) {
  const v = s.ops.vlog;
  if (!v.on && !s.terms.on) return null;
  const pass = s.ops.passes.edit;
  return <div className="vl-note" data-pass={pass ? "1" : undefined}>{v.on && <span>{v.note}</span>}{v.on && v.loc && <ShareLocation label={v.locBtn} />}{pass && <MyPass />}{s.terms.on && <MyAgreement />}</div>;
}
