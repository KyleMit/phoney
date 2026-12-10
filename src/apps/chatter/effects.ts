/** Offline visuals for the full-screen balloon and paper confetti effects. */
import { pick } from '@/lib/random';
import { DIE_VALUES } from './model';
import type { EffectKind } from './data/effects';

const between = (from: number, to: number) => from + Math.random() * (to - from);
const hues = [0, 35, 140, 200, 275];
const colors = ['var(--fx-accent)', '#a33cff', '#ff7aa2', '#ffc83d', '#31a24c', '#ff8a3d'];

interface Timing {
  dur: number;
  delay: number;
}

interface Balloon extends Timing {
  kind: 'balloon';
  x: number;
  size: number;
  hue: number;
  sway: number;
}

interface Confetto extends Timing {
  kind: 'confetto';
  dx: number;
  peak: number;
  drift: number;
  tail: number;
  width: number;
  height: number;
  round: boolean;
  color: string;
  rx: number;
  ry: number;
  rz: number;
}

export type Particle = Balloon | Confetto;

export function makeParticles(kind: EffectKind): Particle[] {
  if (kind === 'balloons') {
    return Array.from({ length: 18 }, (_, i): Balloon => {
      const size = between(30, 64);
      return {
        kind: 'balloon',
        x: between(2, 86),
        size,
        hue: hues[i % hues.length]!,
        sway: between(10, 24) * (Math.random() < 0.5 ? -1 : 1),
        dur: 4800 - ((size - 30) / 34) * 1700,
        delay: between(0, 1000),
      };
    });
  }
  return Array.from({ length: 80 }, (): Confetto => {
    const angle = (between(-128, -52) * Math.PI) / 180;
    const speed = between(240, 480);
    const dx = Math.cos(angle) * speed;
    const width = between(6, 10);
    const round = Math.random() < 0.3;
    return {
      kind: 'confetto',
      dx,
      peak: Math.sin(angle) * speed,
      drift: dx * 1.3 + between(-60, 60),
      tail: between(40, 140),
      width,
      height: round ? width : between(10, 16),
      round,
      color: pick(colors),
      rx: between(360, 1080),
      ry: between(180, 720),
      rz: between(-180, 180),
      dur: between(2600, 3400),
      delay: between(0, 140),
    };
  });
}

export const EFFECT_MS = 5900;
export const STATIC_EFFECT_MS = 700;

export function standaloneEffect(text: string): EffectKind | undefined {
  if (text === '🎈') return 'balloons';
  if (text === '🎉') return 'confetti';
}

export const rollDie = () => pick(DIE_VALUES);
