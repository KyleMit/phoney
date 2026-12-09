/** Time-of-day helpers shared by Clock's tabs (no React). */

export const two = (n: number): string => String(n).padStart(2, '0');

/** 12-hour time, split for display: `{ time: '6:30', ampm: 'AM' }`. */
export function fmt12(h: number, m: number): { time: string; ampm: 'AM' | 'PM' } {
  return { time: `${h % 12 || 12}:${two(m)}`, ampm: h < 12 ? 'AM' : 'PM' };
}

/** "6:30 AM" */
export function fmtHm(h: number, m: number): string {
  const t = fmt12(h, m);
  return `${t.time} ${t.ampm}`;
}

/** "9:00 PM" from minutes after midnight. */
export function fmtMinutes(mins: number): string {
  return fmtHm(Math.floor(mins / 60) % 24, mins % 60);
}

/** Minutes from `now` until h:m next comes round (1–1440; the same minute counts as tomorrow). */
export function minutesUntil(h: number, m: number, now: Date): number {
  const diff = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
  return diff <= 0 ? diff + 1440 : diff;
}

/**
 * Delay from `now` until just after the next multiple of `period` counted
 * from `phase`. Ticking on these boundaries makes a seconds display change
 * exactly on time instead of up to a whole period late.
 */
export function nextTickDelay(now: number, period: number, phase = 0): number {
  const into = (((now - phase) % period) + period) % period;
  return period - into + 1;
}
