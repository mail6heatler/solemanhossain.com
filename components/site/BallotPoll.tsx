"use client";
import { useEffect, useRef } from "react";
import { usePoll } from "./PollCard";
import type { PartAttrs } from "./cardParts";

/** a small picture and a colour for each choice; on purpose nothing any party has on a real ballot */
const SIGNS = ["pizza", "ghost", "headphones", "robot", "dice-5", "guitar-pick", "planet", "cookie"];
const INKS = ["#ff5a46", "#2fa8e6", "#ffc21f", "#34b36b", "#9a6be0", "#ff8f2e", "#17a2a2", "#8b94a1"];
const MOST = 40; // slips that fit in the box; the number on it is always the real one
/** 0 to 1, always the same for the same slip */
const jig = (i: number, n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };

/** which choice each slip in the box is for, well mixed, in the share they really have */
function mixed(counts: number[], most: number): number[] {
  const all = counts.reduce((a, b) => a + b, 0), n = Math.min(all, most), given = counts.map(() => 0);
  return Array.from({ length: n }, (_, i) => { let best = 0; counts.forEach((c, j) => { if ((c * (i + 1)) / all - given[j] > (counts[best] * (i + 1)) / all - given[best]) best = j; }); given[best]++; return best; });
}

/**
 * The ballot box of Feed's templates (lib/cardTemplates.ts, tplFeed.tsx): a paper with the poll's choices, and a see-through box with a slip for every vote. A press
 * stamps the choice and that visitor's slip goes through the slot. Until they've voted the slips are plain, so nobody sees who leads. The votes are the usual poll's
 * (PollCard.tsx), so one can be changed. `still` is the dashboard's preview; what the card's own button does is in tplEngine.ts.
 */
export default function BallotPoll({ id, options, confetti = false, still = false, badge, label, pic, sheet, list }: {
  id: number; options: string[]; confetti?: boolean; still?: boolean; badge: React.ReactNode; label: React.ReactNode; /** the card's picture, over the box */ pic: React.ReactNode; sheet?: PartAttrs; list?: PartAttrs;
}) {
  const { counts, mine, busy, vote, show, total } = usePoll(id, confetti, still), room = useRef<HTMLDivElement>(null), cast = useRef(false);

  useEffect(() => {
    const el = room.current;
    if (!cast.current || mine === null || !el) return;
    cast.current = false;
    if (document.documentElement.classList.contains("lite") || matchMedia("(prefers-reduced-motion: reduce)").matches || el.closest("[data-still]")) return;
    const pace = Number(el.closest<HTMLElement>(".pj")?.dataset.pace) || 1; // the owner's Speed
    const row = el.querySelectorAll<HTMLElement>(".bal-row")[mine], slip = el.querySelector<HTMLElement>(".bal-slip.mine"), box = el.querySelector<HTMLElement>(".bal-box");
    row?.querySelector(".bal-mark")?.animate([{ transform: "scale(2.6) rotate(20deg)", opacity: 0 }, { transform: "scale(.86) rotate(-6deg)", opacity: 1, offset: 0.62 }, { transform: "none", opacity: 1 }], { duration: 280 / pace, easing: "ease-in" });
    if (!row || !slip || !box) return;
    const s = slip.getBoundingClientRect(), r = row.getBoundingClientRect(), b = box.getBoundingClientRect(), z = b.width / box.offsetWidth || 1;
    const cx = s.left + s.width / 2, cy = s.top + s.height / 2, from = `translate(${(r.left + r.width / 2 - cx) / z}px, ${(r.top + r.height / 2 - cy) / z}px)`, x = (b.left + b.width / 2 - cx) / z, y = (b.top - cy) / z;
    slip.animate([
      { transform: `${from} scale(1.9)`, opacity: 0 }, { transform: `${from} scale(1.7)`, opacity: 1, offset: 0.12, easing: "cubic-bezier(.4,0,.3,1)" },
      { transform: `translate(${x}px, ${y - 30}px) scale(1.15)`, offset: 0.52, easing: "ease-in" }, { transform: `translate(${x}px, ${y + 8}px)`, offset: 0.66, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: "none", offset: 0.88, easing: "ease-out" }, { transform: "translateY(-4px)", offset: 0.94, easing: "ease-in" }, { transform: "none", opacity: 1 },
    ], { duration: 1150 / pace, delay: 180 / pace, fill: "backwards" });
  }, [mine, counts]);

  // the dashboard's preview asks for no votes, so a few plain slips stand for them
  const others = counts ? counts.map((c, i) => (i === mine ? Math.max(0, c - 1) : c)) : still ? [9] : [], slips = mixed(others, show ? MOST - 1 : MOST), most = Math.max(...options.map((o) => [...o].length)), word = Math.max(...options.flatMap((o) => o.split(/\s+/).map((w) => [...w].length)));
  const slip = (n: number, c: number | null, own = false) => {
    const step = 8.6 + jig(n, 5), at = Math.floor(n / 4);
    return <i key={own ? "mine" : n} className={`bal-slip${own ? " mine" : ""}`} data-lf="slip" style={{ left: `${((n % 4) * 23.5 + (at % 2) * 5 + jig(n, 1) * 5).toFixed(1)}%`, bottom: `${(at * step + jig(n, 2) * 3).toFixed(1)}%`, rotate: `${(jig(n, 3) * 44 - 22).toFixed(0)}deg`, ...(c === null ? {} : { "--c": INKS[c % 8] }) } as React.CSSProperties} />;
  };
  return (
    <div ref={room} className={`bal${options.length > 5 ? " many" : ""}${pic ? " has" : ""}${show ? " open" : ""}`}>
      <div className="bal-paper tpc-o" {...sheet}>
        {(badge || label) && <span className="bal-head">{badge}{label}</span>}
        <div className="bal-list" {...list} style={{ "--on": Math.max(4, most), "--ow": Math.max(4, word), ...list?.style } as React.CSSProperties}>
          {options.map((o, i) => {
            const share = show && total ? (counts?.[i] ?? 0) / total : 0;
            return (
              <button key={i} type="button" className={`bal-row pj-hot${mine === i ? " mine" : ""}`} aria-pressed={mine === i} disabled={busy} tabIndex={still ? -1 : undefined} style={{ "--c": INKS[i % 8] } as React.CSSProperties}
                onClick={(e) => { if (still || busy) return; cast.current = true; vote(i, e.currentTarget).catch(() => { cast.current = false; }); }}>
                <i className="bal-bar" aria-hidden style={{ transform: `scaleX(${share.toFixed(3)})` }} />
                <span className="bal-sign" aria-hidden><i className={`ti ti-${SIGNS[i % 8]}`} />{mine === i && <b className="bal-mark"><i className="ti ti-check" /></b>}</span>
                <span className="bal-name">{o}</span>{show ? <em>{Math.round(share * 100)}%</em> : <i className="bal-sq" aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>
      {pic && <div className="bal-pic">{pic}</div>}
      <div className="bal-box" data-lf="box">
        <div className="bal-heap" aria-hidden>{slips.map((c, n) => slip(n, show ? c : null))}{show && mine !== null && slip(slips.length, mine, true)}</div>
        <i className="bal-lid" aria-hidden /><i className="bal-shine" aria-hidden />
        <span className="bal-no" aria-hidden><b>{counts ? total : ""}</b><small>{counts ? (total === 1 ? "vote" : "votes") : ""}</small></span>
      </div>
      <p className="bal-foot" role="status">{show ? `${total} vote${total === 1 ? "" : "s"}. Tap another choice to change yours.` : counts && !total ? "No votes yet. Yours would be the first." : "A secret ballot: vote to open the count."}</p>
    </div>
  );
}
