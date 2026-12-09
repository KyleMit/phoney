import { describe, expect, it } from 'vitest';
import { fmt12, fmtHm, fmtMinutes, minutesUntil, nextTickDelay } from './time';

describe('12-hour formatting', () => {
  it('splits time and AM/PM, with 12 for noon and midnight', () => {
    expect(fmt12(0, 5)).toEqual({ time: '12:05', ampm: 'AM' });
    expect(fmt12(12, 0)).toEqual({ time: '12:00', ampm: 'PM' });
    expect(fmt12(15, 7)).toEqual({ time: '3:07', ampm: 'PM' });
    expect(fmtHm(6, 30)).toBe('6:30 AM');
  });

  it('formats minutes after midnight', () => {
    expect(fmtMinutes(21 * 60)).toBe('9:00 PM');
    expect(fmtMinutes(6 * 60 + 30)).toBe('6:30 AM');
    expect(fmtMinutes(0)).toBe('12:00 AM');
    expect(fmtMinutes(23 * 60 + 45)).toBe('11:45 PM');
  });
});

describe('minutesUntil', () => {
  const ten = new Date(2026, 0, 15, 10, 0, 40);
  it('counts forward to the next time that h:m comes round', () => {
    expect(minutesUntil(10, 30, ten)).toBe(30);
    expect(minutesUntil(9, 0, ten)).toBe(23 * 60);
  });
  it('treats the current minute as tomorrow', () => {
    expect(minutesUntil(10, 0, ten)).toBe(1440);
  });
});

describe('nextTickDelay', () => {
  it('lands just after the next whole period', () => {
    expect(nextTickDelay(5000, 1000)).toBe(1001);
    expect(nextTickDelay(5400, 1000)).toBe(601);
    expect(nextTickDelay(5999, 1000)).toBe(2);
  });
  it('counts periods from the phase (e.g. a timer’s end time)', () => {
    expect(nextTickDelay(10_000, 250, 10_100)).toBe(101);
    expect(nextTickDelay(10_000, 250, 9_990)).toBe(241);
  });
});
