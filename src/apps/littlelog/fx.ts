/** Emoji effects (no React): the burst ring and the bath bubbles. */

export interface BurstBit {
  dx: number;
  dy: number;
}

/** `n` emoji flying out evenly in a circle of radius `r` px (prototype `doBurst`). */
export function burstBits(n = 10, r = 130): BurstBit[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r) };
  });
}

export const BURST = burstBits();

/** How long a burst stays on screen (ms), matching its animation. */
export const BURST_MS = 1000;

export interface Bubble {
  /** Left, % of the screen. */
  x: number;
  /** Font size, px. */
  size: number;
  /** Rise duration and start delay, seconds. */
  dur: string;
  delay: string;
}

/** The 🫧 that rise while the bath runs. */
export const BUBBLES: readonly Bubble[] = Array.from({ length: 8 }, (_, i) => ({
  x: 8 + i * 11,
  size: 24 + (i % 3) * 10,
  dur: (2.4 + (i % 4) * 0.5).toFixed(1),
  delay: (i * 0.35).toFixed(2),
}));
