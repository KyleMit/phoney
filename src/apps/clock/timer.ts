/**
 * Countdown timer logic (no React). Everything is computed from wall-clock
 * timestamps passed in as `now`, so a timer stays right while the app is
 * hidden or the phone sleeps.
 */
import { two } from './time';
import type { Timer } from './types';

/** HHMMSS: the setup screen holds at most six typed digits. */
export const MAX_DIGITS = 6;

/** Types `digits` (one key, or "00") onto the buffer: no leading zeros, at most six digits. */
export function typeDigits(buf: string, digits: string): string {
  return (buf + digits).replace(/^0+/, '').slice(0, MAX_DIGITS);
}

/** The buffer as [HH, MM, SS] strings, each `on` once a digit has reached it. */
export function bufFields(buf: string): { value: string; on: boolean }[] {
  const b = buf.padStart(MAX_DIGITS, '0');
  const n = buf.length;
  return [
    { value: b.slice(0, 2), on: n > 4 },
    { value: b.slice(2, 4), on: n > 2 },
    { value: b.slice(4, 6), on: n > 0 },
  ];
}

/** Seconds the buffer asks for. Fields aren't normalised: "90" seconds is 90 seconds. */
export function bufSeconds(buf: string): number {
  const b = buf.padStart(MAX_DIGITS, '0');
  return (
    parseInt(b.slice(0, 2), 10) * 3600 + parseInt(b.slice(2, 4), 10) * 60 + parseInt(b.slice(4), 10)
  );
}

export function startTimer(totalMs: number, now: number): Timer {
  return { totalMs, state: 'running', end: now + totalMs };
}

/** Milliseconds left (never negative). */
export function remainingMs(t: Timer, now: number): number {
  if (t.state === 'running') return Math.max(0, t.end - now);
  return t.state === 'paused' ? t.left : 0;
}

/** How much of the ring is still full, 0–100. */
export function progressPct(t: Timer, now: number): number {
  return Math.max(0, Math.min(100, (remainingMs(t, now) / t.totalMs) * 100));
}

export function isDue(t: Timer, now: number): boolean {
  return t.state === 'running' && t.end <= now;
}

export function finishTimer(t: Timer): Timer {
  return { totalMs: t.totalMs, state: 'done' };
}

/** Pause a running timer or resume a paused one (a finished timer is left alone). */
export function togglePause(t: Timer, now: number): Timer {
  switch (t.state) {
    case 'running':
      return { totalMs: t.totalMs, state: 'paused', left: remainingMs(t, now) };
    case 'paused':
      return { totalMs: t.totalMs, state: 'running', end: now + t.left };
    default:
      return t;
  }
}

/** +1:00 — adds a minute to what's left and (like the prototype) sets it running. */
export function addMinute(t: Timer, now: number): Timer {
  return { totalMs: t.totalMs + 60_000, state: 'running', end: now + remainingMs(t, now) + 60_000 };
}

/** Starts over from the full time. */
export function restartTimer(t: Timer, now: number): Timer {
  return startTimer(t.totalMs, now);
}

/** "4:05", "1:02:03" (whole seconds, rounded up so it reads 0:00 only at the end). */
export function fmtRemain(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const x = s % 60;
  return h ? `${h}:${two(m)}:${two(x)}` : `${m}:${two(x)}`;
}
