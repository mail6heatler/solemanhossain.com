/** What the templates' drawings (tplLife.tsx) and their movement (tplEngine.ts) agree on, apart from both so neither downloads the other. */

/** how many of a list's things a tiffin carrier and a carrom board show at once; the engine writes the next ones on the same tiers and pieces */
export const TIERS = 5, PIECES = 8;
/** what's written on a carrom piece: the initials */
export const initials = (name: string) => {
  const w = name.trim().split(/\s+/).filter(Boolean);
  return (w.length > 1 ? [...w[0]][0] + [...w[w.length - 1]][0] : [...(w[0] ?? "")].slice(0, 1).join("")).toUpperCase();
};
