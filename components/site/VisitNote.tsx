import type { VlogSettings } from "@/lib/visits";
import ShareLocation from "./ShareLocation";

/** the visitor log's line at the end of the page, and the button for sharing an exact location (Settings → Visitors) */
export const VisitNote = ({ v }: { v: VlogSettings }) => <div className="vl-note"><span>{v.note}</span>{v.loc && <ShareLocation label={v.locBtn} />}</div>;
