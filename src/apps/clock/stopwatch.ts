/**
 * Stopwatch logic (no React). Like the timer, it keeps wall-clock
 * timestamps rather than counting ticks, so it stays right in the background.
 */
import { two } from './time';
import type { Stopwatch } from './types';

export const IDLE_STOPWATCH: Stopwatch = { start: null, acc: 0, laps: [] };

export const HOUR_MS = 3_600_000;

/** Milliseconds on the stopwatch at `now` (never negative, even if the clock was set back). */
export function elapsed(sw: Stopwatch, now: number): number {
  return Math.max(0, sw.acc + (sw.start === null ? 0 : now - sw.start));
}

export function isRunning(sw: Stopwatch): boolean {
  return sw.start !== null;
}

/** Never started (or reset): shows the big Start button. */
export function isIdle(sw: Stopwatch): boolean {
  return sw.start === null && sw.acc === 0;
}

export function startStopwatch(sw: Stopwatch, now: number): Stopwatch {
  return sw.start === null ? { ...sw, start: now } : sw;
}

export function stopStopwatch(sw: Stopwatch, now: number): Stopwatch {
  return sw.start === null ? sw : { ...sw, acc: elapsed(sw, now), start: null };
}

/** Records a lap (newest first): the time so far and the time since the last lap. */
export function addLap(sw: Stopwatch, now: number): Stopwatch {
  const total = elapsed(sw, now);
  const prev = sw.laps[0]?.total ?? 0;
  return { ...sw, laps: [{ total, lap: total - prev }, ...sw.laps] };
}

/** "01:02.34", "1:02:03.45" (hundredths). */
export function fmtStopwatch(ms: number): string {
  const cs = Math.floor(ms / 10) % 100;
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60_000) % 60;
  const h = Math.floor(ms / HOUR_MS);
  return `${h ? `${h}:${two(m)}` : two(m)}:${two(s)}.${two(cs)}`;
}

/** The display shrinks once the hours show. */
export function stopwatchFontSize(ms: number): number {
  return ms >= HOUR_MS ? 64 : 84;
}
