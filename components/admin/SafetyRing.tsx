/** The safety score's ring (lib/safety.ts), on the Overview's Safety card and at the top of Login & security; styles: .sfs- in app/studio.css */
export default function SafetyRing({ score, level }: { score: number; level: "ok" | "warn" | "bad" }) {
  return (
    <div className={`sfs-ring ${level}`}>
      <svg viewBox="0 0 36 36" role="img" aria-label={`Safety score ${score} out of 100`}><circle cx="18" cy="18" r="15.5" className="t" pathLength={100} /><circle cx="18" cy="18" r="15.5" className="v" pathLength={100} style={{ strokeDasharray: `${score} 100` }} /></svg>
      <b>{score}</b>
    </div>
  );
}
