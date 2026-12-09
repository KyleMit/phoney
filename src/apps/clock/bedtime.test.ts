import { describe, expect, it } from 'vitest';
import { DEFAULT_BEDTIME } from './data/bedtime';
import { bump, isBedtime, sleepLength } from './bedtime';

describe('bedtime', () => {
  it('moves a time 15 minutes later, past midnight too', () => {
    expect(bump(0)).toBe(15);
    expect(bump(23 * 60 + 50)).toBe(5);
  });

  it('measures sleep across midnight, leaving out zero minutes', () => {
    expect(sleepLength(21 * 60, 6 * 60 + 30)).toBe('9h 30m');
    expect(sleepLength(22 * 60, 6 * 60)).toBe('8h');
    expect(sleepLength(0, 30)).toBe('0h 30m');
    expect(sleepLength(600, 600)).toBe('24h');
  });

  it('validates a saved schedule', () => {
    expect(isBedtime(DEFAULT_BEDTIME)).toBe(true);
    expect(isBedtime({ ...DEFAULT_BEDTIME, bed: 1440 })).toBe(false);
    expect(isBedtime({ ...DEFAULT_BEDTIME, wake: '6:30' })).toBe(false);
    expect(isBedtime({ ...DEFAULT_BEDTIME, sunrise: 1 })).toBe(false);
    expect(isBedtime(null)).toBe(false);
  });
});
