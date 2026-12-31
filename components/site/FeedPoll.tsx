"use client";
import { usePoll } from "./PollCard";
import { WrestleArms } from "./feedArms";
import type { FeedPollLook } from "@/lib/feedCard";
import type { PartAttrs } from "./cardParts";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * A drawn poll of G5 (lib/feedCard.ts): people vote on its two buttons, and the votes move the drawing itself. `art` is the scene, drawn on the server; here it only
 * gets how the votes stand, as `--a` (the first option's share, kept off the ends), `--l` (-1 to 1, who leads) and `data-mine` / `data-lead`, and app/feed.css
 * does the rest with transitions on transforms, so nothing runs until someone votes. The votes are the usual poll's. `still` is the dashboard's preview.
 */
export default function FeedPoll({ id, options, look, confetti = false, still = false, art, artAttrs, voteAttrs, children }: {
  id: number; options: string[]; look: FeedPollLook; confetti?: boolean; still?: boolean; art: React.ReactNode; artAttrs?: PartAttrs; voteAttrs?: PartAttrs; children: React.ReactNode;
}) {
  const { counts, mine, busy, vote, show, total } = usePoll(id, confetti, still);
  const share = show && total ? (counts?.[0] ?? 0) / total : 0.5, lead = share * 2 - 1, pct = [Math.round(share * 100), 100 - Math.round(share * 100)];
  const size = clamp(150 / Math.max(...options.map((o) => Array.from(o).length), 1), 13, 20); // the longest option sets the lettering of both buttons
  const track = (i: number) => (
    <div key={i} className={`fd-tk t${i}`}><i style={{ transform: `scaleX(${clamp(i ? 1 - share : share, 0.1, 1).toFixed(3)})` }} /><span>{options[i]}</span>{show && <em>{pct[i]}%</em>}</div>
  );
  return (
    <div className="fd-poll" data-mine={mine ?? ""} data-lead={share === 0.5 ? "" : share > 0.5 ? "0" : "1"} style={{ "--a": clamp(share, 0.25, 0.75).toFixed(3), "--l": lead.toFixed(3) } as React.CSSProperties}>
      <div className="fd-art" {...artAttrs}>
        {art}
        {look === "wrestle" && <WrestleArms lead={lead} />}
        {look === "stand" && <b className="fd-score" aria-hidden>{show ? `${counts?.[0] ?? 0} : ${counts?.[1] ?? 0}` : "? : ?"}</b>}
        {look === "cutter" && <div className="fd-tl" aria-hidden>{track(0)}{track(1)}<b className="fd-playhead" /></div>}
      </div>
      {children}
      <div className="fd-votes" {...voteAttrs} style={{ "--vf": `${size.toFixed(1)}px`, ...voteAttrs?.style } as React.CSSProperties}>
        {[0, 1].map((i) => (
          <button key={i} type="button" className={`fd-vote v${i}${mine === i ? " mine" : ""}`} aria-pressed={mine === i} disabled={busy} tabIndex={still ? -1 : undefined} onClick={(e) => { if (!still) vote(i, e.currentTarget); }}>
            {look === "blackout" && <i className="fd-rock" aria-hidden><b /></i>}
            <span>{options[i]}</span>{show && <em>{pct[i]}%</em>}
          </button>
        ))}
      </div>
      <div className="poll-foot">{show ? `${total} vote${total === 1 ? "" : "s"} · tap the other to change yours` : "Vote to see what others think"}</div>
    </div>
  );
}
