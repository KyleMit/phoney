import { describe, expect, it } from 'vitest';
import { fmtAgo, fmtK, score } from './format';

describe('fmtK', () => {
  it('formats like the prototype', () => {
    expect(fmtK(0)).toBe('0');
    expect(fmtK(999)).toBe('999');
    expect(fmtK(1000)).toBe('1k');
    expect(fmtK(1203)).toBe('1.2k');
    expect(fmtK(2890)).toBe('2.9k');
    expect(fmtK(12500)).toBe('13k');
  });
});

describe('score', () => {
  it('adds my vote and never goes below zero', () => {
    expect(score(214, 1)).toBe('215');
    expect(score(1203, -1)).toBe('1.2k');
    expect(score(0, -1)).toBe('0');
  });
});

describe('fmtAgo', () => {
  it('matches the seed labels', () => {
    expect(fmtAgo(-5000)).toBe('now');
    expect(fmtAgo(59_000)).toBe('now');
    expect(fmtAgo(16 * 60_000)).toBe('16m');
    expect(fmtAgo(2 * 3_600_000 + 5)).toBe('2h');
    expect(fmtAgo(3 * 86_400_000)).toBe('3d');
  });
});
