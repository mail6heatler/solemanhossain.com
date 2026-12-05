"use client";
import { useState } from "react";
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

/** How fast every section's row of cards slides by itself: seconds to pass one card. A section can set its own (Section settings, Sliding speed). */
export function RowSpeed({ initial }: { initial: number }) {
  const [v, setV] = useState(initial);
  const word = v <= 4.5 ? "Fast" : v <= 7 ? "Lively" : v <= 10 ? "Easy" : v <= 14 ? "Slow" : "Very slow";
  return (
    <div className="fl rib-size">
      <div className="look-slider">
        <div className="look-slider-top">
          <label htmlFor="rowSpeed">Sliding speed for every section</label>
          <span><b>{word} · {v} s per card</b>{v !== 8 && <button type="button" onClick={() => setV(8)}>reset</button>}</span>
        </div>
        <input id="rowSpeed" type="range" name="rowSpeed" min={ROW_SPEED[0]} max={ROW_SPEED[1]} step={0.5} value={v} onChange={(e) => setV(Number(e.target.value))} />
      </div>
      <div className="hint">Fewer seconds is faster. A section can have its own speed under its Section settings; this one is for the rest. Rows still wait while someone points at them or touches them.</div>
    </div>
  );
}
