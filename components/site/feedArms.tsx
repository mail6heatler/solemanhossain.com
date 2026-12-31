const R = 74, E1 = 136, E2 = 164, EY = 152;
/** where the clasped hands are when one side leads: -1 the man has won, 0 locked in the middle, 1 the robot has */
function wrestleAt(lead: number) {
  const a = (Math.max(-1, Math.min(1, lead)) * 54 * Math.PI) / 180, hx = 150 + R * Math.sin(a), hy = EY - R * Math.cos(a);
  const arm = (ex: number) => { const dx = hx - ex, dy = EY - hy; return `translate(${ex}px,${EY}px) rotate(${((Math.atan2(dx, dy) * 180) / Math.PI).toFixed(2)}deg) scale(1,${(Math.hypot(dx, dy) / R).toFixed(3)})`; };
  return { one: arm(E1), two: arm(E2), hand: `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px) rotate(${((a * 180) / Math.PI).toFixed(1)}deg)` };
}
/** the two arms and the clasped hands, over the scene of feedArt.tsx (its box of 300 by 170); every vote moves them. On its own, because it's drawn in the browser */
export const WrestleArms = ({ lead }: { lead: number }) => {
  const at = wrestleAt(lead);
  return (
    <svg className="mz-svg fd-scene fd-arms" viewBox="0 0 300 170" preserveAspectRatio="xMidYMax meet" aria-hidden focusable={false}>
      <path d={`M96 124L${E1} ${EY}`} stroke="#17110d" strokeWidth="25" strokeLinecap="round" /><path d={`M96 124L${E1} ${EY}`} stroke="#5d7088" strokeWidth="19" strokeLinecap="round" />
      <path d={`M214 112L${E2} ${EY}`} stroke="#24160f" strokeWidth="27" strokeLinecap="round" /><path d={`M214 112L${E2} ${EY}`} stroke="var(--mz-shirt)" strokeWidth="21" strokeLinecap="round" />
      <g className="fd-lim" style={{ transform: at.one }}><path className="fd-o" fill="#c6d2df" d={`M-11 6Q-14 -16 -9 ${-R + 8}H8Q12 -16 11 6Q0 13 -11 6Z`} /><path d="M-9 -18H9M-10 -34H9M-9 -50H8" stroke="#5d7088" strokeWidth="3" /><circle className="fd-o" r="9" fill="#5d7088" /></g>
      <g className="fd-lim" style={{ transform: at.two }}><path className="zo zsk" d={`M-11 4Q-14 -22 -8 ${-R + 8}H8Q15 -22 11 4Q0 12 -11 4Z`} /><path className="zo" fill="var(--mz-shirt)" d="M-14 8Q-16 -8 -13 -24Q0 -30 13 -24Q16 -8 14 8Q0 15 -14 8Z" /></g>
      <g className="fd-lim" style={{ transform: at.hand }}>
        <path className="fd-o" fill="#c6d2df" d="M-19 -8Q-21 -21 -8 -21H4V13H-9Q-19 12 -19 2Z" /><path className="zo zsk" d="M-3 -19Q-3 -24 4 -24H11Q21 -23 20 -11L19 4Q17 14 6 14H0Q-6 13 -6 6Q-5 -8 -3 -19Z" />
        <path d="M2 -13H17M2 -5H18M1 3H16" stroke="rgba(90,35,15,.55)" strokeWidth="2" strokeLinecap="round" /><path className="fd-o" fill="#9fb0c3" d="M-15 -13H-2V-6H-15ZM-16 -4H-3V3H-16Z" />
      </g>
    </svg>
  );
};
