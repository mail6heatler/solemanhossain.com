"use client";
import { useState } from "react";
import { RIBBON_SIZE, ROW_LEVELS, ROW_LEVEL_WORDS, rowLevelOf, rowSecsOf } from "@/lib/settings";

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

const secsWord = (s: number) => `${s} second${s === 1 ? "" : "s"}`;

/**
 * Speed 1 to 10, right for faster: the owner's pick from a preview (2026-12-05). It's stored as seconds per card (ROW_LEVELS).
 * `site`: a section's slider, where no speed of its own (`seconds` undefined) follows the site's.
 */
export function SpeedSlider({ id, label, seconds, site, onChange, onClear }: { id: string; label: string; seconds: number | undefined; site?: number; onChange: (secs: number) => void; onClear?: () => void }) {
  const shown = seconds ?? site ?? 8;
  const level = rowLevelOf(shown);
  const own = seconds !== undefined;
  return (
    <div className="look-slider spd-pick">
      <div className="look-slider-top">
        <label htmlFor={id}>{label}</label>
        <span><b>Speed {level} · {ROW_LEVEL_WORDS[level - 1]}</b>{!own && site !== undefined && " (the site's)"}{own && onClear && <button type="button" onClick={onClear}>{site !== undefined ? "use the site's" : "reset"}</button>}</span>
      </div>
      <input id={id} type="range" min={1} max={ROW_LEVELS.length} step={1} value={level} onChange={(e) => onChange(rowSecsOf(Number(e.target.value)))} />
      <div className="spd-ticks" aria-hidden>{ROW_LEVELS.map((_, i) => <span key={i} className={i + 1 === level ? "on" : ""}>{i + 1}</span>)}</div>
      <div className="spd-ends" aria-hidden><span>Slower</span><span>One card every {secsWord(rowSecsOf(level))}</span><span>Faster</span></div>
      <SpeedDemo seconds={rowSecsOf(level)} />
    </div>
  );
}

/** The Sliding speed field of the older section page's form: the slider, and the seconds it sends as `row_speed` (empty follows the site). */
export function SpeedField({ initial, site }: { initial: number; site: number }) {
  const [v, setV] = useState<number | undefined>(initial > 0 ? initial : undefined);
  return (
    <>
      <input type="hidden" name="row_speed" value={v ?? ""} />
      <SpeedSlider id="row_speed" label="Sliding speed" seconds={v} site={site} onChange={setV} onClear={() => setV(undefined)} />
    </>
  );
}

/**
 * One speed for every section's row of cards (the All sections page; the owner asked for one control for all of them, 2026-12-05). It sends
 * `rowSpeed`, and `every` when the sections with a speed of their own should follow it too (ticked to start with). Saved with its Save.
 */
export function AllSpeed({ initial, own }: { initial: number; own: { title: string; secs: number }[] }) {
  const [v, setV] = useState(initial);
  const [every, setEvery] = useState(true);
  return (
    <div className="fl rib-size">
      <input type="hidden" name="rowSpeed" value={v} />
      <SpeedSlider id="rowSpeed" label="Sliding speed for every section" seconds={v} onChange={setV} onClear={v !== 8 ? () => setV(8) : undefined} />
      {own.length > 0 && (
        <label className="switch"><input type="checkbox" name="every" checked={every} onChange={(e) => setEvery(e.target.checked)} />
          Also the {own.length === 1 ? "section" : `${own.length} sections`} with a speed of {own.length === 1 ? "its" : "their"} own ({own.map((o) => `${o.title}: Speed ${rowLevelOf(o.secs)}`).join(", ")})</label>
      )}
      <div className="hint">
        Slide right for faster, then Save. {own.length > 0 ? (every ? "Every section then slides at this speed. " : "Sections with their own speed keep it. ") : ""}One section can still get its own speed afterwards, in its settings. At each end the cards swing straight back without stopping, and they stop on the spot under the mouse or a finger.
      </div>
    </div>
  );
}
