/** Only one thing plays on the page at a time: what starts hands over how to stop it, and whatever played before is stopped. */
let playing: (() => void) | null = null;
export const claim = (stop: () => void) => { const was = playing; playing = stop; if (was && was !== stop) was(); };
export const release = (stop: () => void) => { if (playing === stop) playing = null; };
