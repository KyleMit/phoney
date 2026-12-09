/** Bedtime logic (no React): schedule edits, sleep length, validation. */
import { BUMP_MINUTES } from './data/bedtime';
import type { Bedtime } from './types';

const DAY = 1440;

/** Moves a time of day 15 minutes later, wrapping past midnight. */
export function bump(mins: number): number {
  return (mins + BUMP_MINUTES) % DAY;
}

/** Sleep from `bed` to `wake`: "9h 30m", "8h" (the same time both ends counts as 24h). */
export function sleepLength(bed: number, wake: number): string {
  let len = wake - bed;
  if (len <= 0) len += DAY;
  const h = Math.floor(len / 60);
  const m = len % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const isMinuteOfDay = (v: unknown) =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < DAY;

export function isBedtime(v: unknown): v is Bedtime {
  if (typeof v !== 'object' || v === null) return false;
  const b = v as Record<string, unknown>;
  return (
    isMinuteOfDay(b.bed) &&
    isMinuteOfDay(b.wake) &&
    typeof b.bedMode === 'boolean' &&
    typeof b.sunrise === 'boolean'
  );
}
