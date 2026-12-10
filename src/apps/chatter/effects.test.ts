import { describe, expect, it } from 'vitest';
import { EFFECT_MS, makeParticles, rollDie, standaloneEffect } from './effects';

describe('makeParticles', () => {
  it('rises in five hues, with the larger balloons moving faster', () => {
    const balloons = makeParticles('balloons').filter((p) => p.kind === 'balloon');
    expect(balloons).toHaveLength(18);
    expect(new Set(balloons.map((p) => p.hue))).toEqual(new Set([0, 35, 140, 200, 275]));
    const sizes = [...balloons].sort((a, b) => a.size - b.size);
    expect(sizes[0]!.dur).toBeGreaterThan(sizes.at(-1)!.dur);
    for (const p of balloons) {
      expect(Math.abs(p.sway)).toBeGreaterThanOrEqual(10);
      expect(p.dur + p.delay).toBeLessThan(EFFECT_MS);
    }
  });

  it('launches eighty pieces above the origin before falling off the bottom', () => {
    const confetti = makeParticles('confetti').filter((p) => p.kind === 'confetto');
    expect(confetti).toHaveLength(80);
    for (const p of confetti) {
      expect(p.peak).toBeLessThan(-180);
      expect(p.tail).toBeGreaterThan(0);
      expect(p.rx).toBeGreaterThanOrEqual(360);
      expect(p.dur + p.delay).toBeLessThan(EFFECT_MS);
    }
  });
});

describe('standalone effects', () => {
  it('recognizes only the two standalone celebration emoji', () => {
    expect(standaloneEffect('🎈')).toBe('balloons');
    expect(standaloneEffect('🎉')).toBe('confetti');
    expect(standaloneEffect('🎈🎈')).toBeUndefined();
    expect(standaloneEffect('Happy birthday 🎉')).toBeUndefined();
  });
});

describe('rollDie', () => {
  it('rolls 1 to 6', () => {
    const rolls = new Set(Array.from({ length: 300 }, rollDie));
    expect([...rolls].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
