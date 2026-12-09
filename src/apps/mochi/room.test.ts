import { describe, expect, it } from 'vitest';
import { RAIN_EMOJI } from './data/themes';
import { fitScale, makeRain, makeSparkles } from './room';

/** A repeatable "random" sequence. */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

describe('fitScale', () => {
  it('fits the 360×430 room into the space, between 0.5 and 1.15', () => {
    expect(fitScale(370, 436)).toBe(1);
    expect(fitScale(190, 1000)).toBe(0.5);
    expect(fitScale(1000, 1000)).toBe(1.15);
    expect(fitScale(1000, 221)).toBeCloseTo(0.5);
    expect(fitScale(280, 600)).toBeCloseTo(270 / 360);
  });
});

describe('effects', () => {
  it('makes 14 sparkles over the room, staggered by 0.06s', () => {
    const lo = makeSparkles(() => 0);
    const hi = makeSparkles(() => 0.9999);
    expect(lo).toHaveLength(14);
    expect(lo[0]).toEqual({ x: 20, y: 120, size: 18, delay: 0 });
    expect(hi[13]).toEqual({ x: 320, y: 390, size: 38, delay: 0.78 });
  });

  it('makes 24 drops of socks and stars across the screen', () => {
    const drops = makeRain(seq(0.5));
    expect(drops).toHaveLength(24);
    expect(drops[0]).toEqual({ x: 47, size: 33, dur: 3, delay: 0.4, emoji: '⭐' });
    for (const d of makeRain()) {
      expect(d.x).toBeGreaterThanOrEqual(0);
      expect(d.x).toBeLessThanOrEqual(94);
      expect(d.dur).toBeGreaterThanOrEqual(2.2);
      expect(d.dur).toBeLessThanOrEqual(3.8);
      expect(RAIN_EMOJI).toContain(d.emoji);
    }
  });
});
