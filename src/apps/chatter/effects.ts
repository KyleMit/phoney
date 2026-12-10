/** Particles for the full-screen balloon / confetti effects. Pure. */
import { pick, randInt } from '@/lib/random';
import { DIE_VALUES } from './model';
import { BALLOON_EMOJI, CONFETTI_EMOJI, type EffectKind } from './data/effects';

export interface Particle {
  /** Left position, %. */
  x: number;
  /** Font size, px. */
  s: number;
  e: string;
  /** Animation duration and delay, s. */
  dur: number;
  delay: number;
}

const secs = (min: number, spread: number) => Number((min + Math.random() * spread).toFixed(2));

/** 16 rising balloons or 34 falling bits of confetti. */
export function makeParticles(kind: EffectKind): Particle[] {
  if (kind === 'balloons') {
    return Array.from({ length: 16 }, () => ({
      x: randInt(0, 90),
      s: randInt(34, 60),
      e: pick(BALLOON_EMOJI),
      dur: secs(2.6, 1.6),
      delay: secs(0, 0.9),
    }));
  }
  return Array.from({ length: 34 }, () => ({
    x: randInt(0, 96),
    s: randInt(18, 34),
    e: pick(CONFETTI_EMOJI),
    dur: secs(2.2, 1.6),
    delay: secs(0, 0.8),
  }));
}

export const rollDie = () => pick(DIE_VALUES);
