import { describe, expect, it } from 'vitest';
import { BALLOON_EMOJI, CONFETTI_EMOJI } from './data/effects';
import { makeParticles, rollDie } from './effects';

describe('makeParticles', () => {
  it('releases 16 balloons from the bottom', () => {
    const b = makeParticles('balloons');
    expect(b).toHaveLength(16);
    for (const p of b) {
      expect(BALLOON_EMOJI).toContain(p.e);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(90);
      expect(p.s).toBeGreaterThanOrEqual(34);
      expect(p.s).toBeLessThanOrEqual(60);
      expect(p.dur).toBeGreaterThanOrEqual(2.6);
      expect(p.dur).toBeLessThanOrEqual(4.2);
      expect(p.delay).toBeLessThanOrEqual(0.9);
    }
  });

  it('drops 34 bits of confetti', () => {
    const c = makeParticles('confetti');
    expect(c).toHaveLength(34);
    for (const p of c) {
      expect(CONFETTI_EMOJI).toContain(p.e);
      expect(p.s).toBeGreaterThanOrEqual(18);
      expect(p.s).toBeLessThanOrEqual(34);
      expect(p.dur).toBeLessThanOrEqual(3.8);
    }
  });
});

describe('rollDie', () => {
  it('rolls 1 to 6', () => {
    const rolls = new Set(Array.from({ length: 300 }, rollDie));
    expect([...rolls].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
