/** Win confetti (no React). */
import { CONFETTI } from './data/confetti';
import type { ConfettiPiece } from './types';

/** `n` pieces at random spots, sizes, speeds and delays. */
export function burst(n: number, rand: () => number = Math.random): ConfettiPiece[] {
  return Array.from({ length: n }, () => ({
    x: Math.round(rand() * 96),
    s: 18 + Math.round(rand() * 18),
    d: (2 + rand() * 2).toFixed(2),
    dl: (rand() * 0.8).toFixed(2),
    e: CONFETTI[Math.floor(rand() * CONFETTI.length)] ?? CONFETTI[0]!,
  }));
}
