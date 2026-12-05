"use client";
import { useRef, useState } from "react";
import { saveRowSpeed } from "@/app/actions";
import { RIBBON_SIZE, ROW_SPEED } from "@/lib/settings";

/** The size of the sliding belts between sections, with a live one to judge it by. It keeps following the screen: this is a multiplier. */
export default function RibbonSize({ initial, sample }: { initial: number; sample: string }) {
  const [v, setV] = useState(initial);
  return (
    <div className="fl rib-size">
      <div className="look-slider">
        <div className="look-slider-top">
          <label htmlFor="ribbonSize">Belt size</label>
          <span><b>{v === 100 ? "Default" : `${v}%`}</b>{v !== 100 && <button type="button" onClick={() => setV(100)}>reset</button>}</span>
        </div>
        <input id="ribbonSize" type="range" name="ribbonSize" min={RIBBON_SIZE[0]} max={RIBBON_SIZE[1]} step={5} value={v} onChange={(e) => setV(Number(e.target.value))} />
      </div>
      <div className="rib-preview" aria-hidden>
        <div className="site">
          <div className="ribbon" style={{ "--rib": v / 100 } as React.CSSProperties}>
            <div className="ribbon-track">{Array.from({ length: 20 }, (_, k) => <span key={k}>{sample}</span>)}</div>
          </div>
        </div>
      </div>
      <div className="hint">This is how thick the belt is at the size of this window. Phones and big monitors scale along with it.</div>
    </div>
  );
}

/** A small row of cards gliding at a speed: one card every `seconds`, as the site's rows do (the dashboard's speed sliders show it). */
export function SpeedDemo({ seconds }: { seconds: number }) {
  return (
    <div className="spd-demo" aria-hidden style={{ "--spd": `${seconds * 5}s` } as React.CSSProperties}>
      <div key={seconds} className="spd-track">{Array.from({ length: 12 }, (_, k) => <i key={k}>{k + 1}</i>)}</div>
    </div>
  );
}

export const speedWord = (v: number) => (v <= 4.5 ? "Fast" : v <= 7 ? "Lively" : v <= 10 ? "Easy" : v <= 14 ? "Slow" : "Very slow");

/**
 * How fast every section's row of cards slides by itself: seconds to pass one card. A section can set its own (Section settings, Sliding speed).
 * It saves by itself a moment after the slider stops (2026-12-05: the owner moved it and the site didn't change, because it waited for Save).
 */
export function RowSpeed({ initial }: { initial: number }) {
  const [v, setV] = useState(initial);
  const [state, setState] = useState<"" | "saving" | "saved" | "bad">("");
  const timer = useRef(0);
  const put = (n: number) => {
    setV(n);
    setState("saving");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { saveRowSpeed(n).then(() => setState("saved"), () => setState("bad")); }, 600);
  };
  return (
    <div className="fl rib-size">
      <div className="look-slider">
        <div className="look-slider-top">
          <label htmlFor="rowSpeed">Sliding speed for every section</label>
          <span><b>{speedWord(v)} · {v} s per card</b>{v !== 8 && <button type="button" onClick={() => put(8)}>reset</button>}</span>
        </div>
        <input id="rowSpeed" type="range" min={ROW_SPEED[0]} max={ROW_SPEED[1]} step={0.5} value={v} onChange={(e) => put(Number(e.target.value))} />
      </div>
      <SpeedDemo seconds={v} />
      <div className="hint">
        <span className={`spd-state ${state}`}>{state === "saving" ? "Saving…" : state === "saved" ? "Saved ✓ It's live on your site." : state === "bad" ? "That didn't save. Check your connection and try again." : "Saves by itself."}</span>{" "}
        Fewer seconds is faster. A section with its own speed (its Section settings) keeps that one; this is for the rest. Rows still wait while someone points at them or touches them.
      </div>
    </div>
  );
}
