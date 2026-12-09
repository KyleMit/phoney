/** Room presentation helpers (no React): fitting the room on screen, sparkles and rain. */
import { RAIN_EMOJI } from './data/themes';
import type { Drop, Sparkle } from './types';

/** The isometric room's design size in px. */
export const ROOM_W = 360;
export const ROOM_H = 430;

/** Scale that fits the room in a w×h area, between 0.5 and 1.15. */
export function fitScale(w: number, h: number): number {
  return Math.max(0.5, Math.min(1.15, (h - 6) / ROOM_H, (w - 10) / ROOM_W));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The 🧹 burst: 14 sparkles over the room, popping one after another. */
export function makeSparkles(rand: () => number = Math.random): Sparkle[] {
  return Array.from({ length: 14 }, (_, i) => ({
    x: 20 + Math.round(rand() * 300),
    y: 120 + Math.round(rand() * 270),
    size: 18 + Math.round(rand() * 20),
    delay: round2(i * 0.06),
  }));
}

/** The reward shower: 24 socks and stars falling across the screen. */
export function makeRain(rand: () => number = Math.random): Drop[] {
  return Array.from({ length: 24 }, () => ({
    x: Math.round(rand() * 94),
    size: 26 + Math.round(rand() * 14),
    dur: round2(2.2 + rand() * 1.6),
    delay: round2(rand() * 0.8),
    emoji: RAIN_EMOJI[Math.floor(rand() * RAIN_EMOJI.length)]!,
  }));
}
