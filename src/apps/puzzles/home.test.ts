import { describe, expect, it } from 'vitest';
import { burst } from './confetti';
import { CONFETTI } from './data/confetti';
import { cardDate, greeting, gridThumb, longDate, stats, weekBars } from './home';

describe('greeting', () => {
  it('changes at noon and 5 pm', () => {
    expect(greeting(0).greet).toBe('Good morning.');
    expect(greeting(11)).toEqual({ greet: 'Good morning.', sub: 'Start your day with a solve' });
    expect(greeting(12)).toEqual({ greet: 'Good afternoon.', sub: 'Take a puzzle break' });
    expect(greeting(17)).toEqual({ greet: 'Good evening.', sub: 'Unwind with a puzzle' });
  });
});

describe('dates', () => {
  it('formats the card and info dates', () => {
    const d = new Date(2026, 11, 9);
    expect(cardDate(d)).toBe(
      d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }),
    );
    expect(longDate(d)).toContain('2026');
  });
});

describe('Me tab', () => {
  it('stats grow with each solve', () => {
    expect(stats(0)).toEqual([
      { v: '42', l: 'Played' },
      { v: '97', l: 'Win %' },
      { v: '5', l: 'Streak' },
      { v: '12', l: 'Max' },
    ]);
    expect(stats(10).map((s) => s.v)).toEqual(['52', '97', '15', '15']);
  });

  it("today's bar grows 10% a solve, up to 100%", () => {
    const bars = weekBars(0);
    expect(bars.map((b) => b.label).join('')).toBe('MTWTFSS');
    expect(bars.map((b) => b.h)).toEqual([40, 65, 30, 85, 55, 20, 70]);
    expect(bars.filter((b) => b.today)).toEqual([expect.objectContaining({ label: 'S', h: 20 })]);
    expect(bars.map((b) => b.delay)).toEqual([0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36]);
    expect(weekBars(3)[5]!.h).toBe(50);
    expect(weekBars(30)[5]!.h).toBe(100);
  });
});

describe('gridThumb', () => {
  it('marks the black squares', () => {
    expect(gridThumb(['AB', '#C'])).toEqual([false, false, true, false]);
  });
});

describe('burst', () => {
  it('makes confetti within the prototype ranges', () => {
    const pieces = burst(50);
    expect(pieces).toHaveLength(50);
    for (const f of pieces) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThanOrEqual(96);
      expect(f.s).toBeGreaterThanOrEqual(18);
      expect(f.s).toBeLessThanOrEqual(36);
      expect(Number(f.d)).toBeGreaterThanOrEqual(2);
      expect(Number(f.d)).toBeLessThanOrEqual(4);
      expect(Number(f.dl)).toBeLessThanOrEqual(0.8);
      expect(CONFETTI).toContain(f.e);
    }
    expect(burst(1, () => 0)).toEqual([{ x: 0, s: 18, d: '2.00', dl: '0.00', e: '🎉' }]);
  });
});
