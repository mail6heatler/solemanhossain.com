import { avUrl, isAv } from "@/lib/avUrl";

/** A visitor's avatar beside their name: comments, the chat, the Wall, and the dashboard's lists. Nothing for someone without one. */
export default function Av({ av, cls = "" }: { av?: string; cls?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return isAv(av) ? <img className={`pas-av${cls ? ` ${cls}` : ""}`} src={avUrl(av)} alt="" /> : null;
}
