/**
 * Timer math (no React). Every timer is a wall-clock start time, never a tick
 * count, so it is right after the app was hidden, the screen was off or the
 * page reloaded.
 */
import type { KidId, Nursing, Side, TimeOfDay, Timers } from './types';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Whole seconds from `t0` to `now`; never negative (the clock may move back). */
export function secsSince(t0: number, now: number): number {
  return Math.max(0, Math.floor((now - t0) / 1000));
}

/** A running timer's face: "05:07" (prototype `mmss`), "1:05:07" from an hour on. */
export function fmtTimer(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor(secs / 60) % 60;
  const s = secs % 60;
  return h ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

/** A saved duration: "1h 15m" from an hour on, else "5m 3s" (prototype `dur`). */
export function fmtSpan(secs: number): string {
  const m = Math.floor(secs / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${secs % 60}s`;
}

/** A timed thing that was stopped: at least one second, as in the prototype. */
export function stoppedSpan(t0: number, now: number): string {
  return fmtSpan(Math.max(1, secsSince(t0, now)));
}

/* ---------- sleep (per child, keeps running off-screen) ---------- */

export function startSleep(t: Timers, kid: KidId, now: number): Timers {
  return { ...t, sleep: { ...t.sleep, [kid]: now } };
}

export function stopSleep(t: Timers, kid: KidId): Timers {
  if (t.sleep[kid] === undefined) return t;
  const sleep = { ...t.sleep };
  delete sleep[kid];
  return { ...t, sleep };
}

/** Forgets the nursing and bath sessions (their screens closed). */
export function dropSessions(t: Timers): Timers {
  return t.nursing === null && t.bath === null ? t : { ...t, nursing: null, bath: null };
}

/* ---------- nursing ---------- */

export const NO_NURSING: Nursing = { L: 0, R: 0, run: null };

/** Milliseconds nursed on `side`, including the running stretch. */
export function nursingMs(n: Nursing, side: Side, now: number): number {
  const running = n.run?.side === side ? Math.max(0, now - n.run.since) : 0;
  return n[side] + running;
}

/** Banks the running side's time and stops it. */
function bank(n: Nursing, now: number): Nursing {
  if (!n.run) return n;
  return { ...n, [n.run.side]: nursingMs(n, n.run.side, now), run: null };
}

/** Tapping a side: pauses it if it's running, else starts it (pausing the other side). */
export function tapSide(n: Nursing, side: Side, now: number): Nursing {
  const wasRunning = n.run?.side === side;
  const banked = bank(n, now);
  return wasRunning ? banked : { ...banked, run: { side, since: now } };
}

/**
 * Wall-clock time at which the running side's face last read a whole number
 * of seconds, so the display ticks exactly on each second. Null when paused.
 */
export function nursingOrigin(n: Nursing): number | null {
  return n.run ? n.run.since - n[n.run.side] : null;
}

/** "(L) 5m, (R) 2m": whole minutes, rounded up, per side (prototype `saveNursing`). */
export function nursingDetail(n: Nursing, now: number): string {
  const mins = (side: Side) => Math.ceil(Math.floor(nursingMs(n, side, now) / 1000) / 60);
  return `(L) ${mins('L')}m, (R) ${mins('R')}m`;
}

/* ---------- manual sleep times ---------- */

/** "7:05 AM", or "Set time" when not picked yet. */
export function fmtHM(t: TimeOfDay | null): string {
  if (!t) return 'Set time';
  return `${t.h % 12 || 12}:${pad2(t.m)} ${t.h < 12 ? 'AM' : 'PM'}`;
}

/** Minutes from start to end; an end at or before the start is the next day. */
export function spanMinutes(start: TimeOfDay, end: TimeOfDay): number {
  const m = end.h * 60 + end.m - (start.h * 60 + start.m);
  return m <= 0 ? m + 24 * 60 : m;
}

/** "1h 30m" (the manual sleep's saved detail, always with hours). */
export function fmtHoursMins(mins: number): string {
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

/** Where the picker starts: the current time, minutes rounded down to 5. */
export function pickerStart(d: Date): TimeOfDay {
  return { h: d.getHours(), m: Math.floor(d.getMinutes() / 5) * 5 };
}

export interface PickerColumn {
  name: string;
  show(t: TimeOfDay): string;
  up(t: TimeOfDay): TimeOfDay;
  down(t: TimeOfDay): TimeOfDay;
}

const flipHalf = (t: TimeOfDay): TimeOfDay => ({ ...t, h: (t.h + 12) % 24 });

/** The picker's hour, minute and AM/PM wheels. */
export const PICKER_COLUMNS: readonly PickerColumn[] = [
  {
    name: 'Hour',
    show: (t) => String(t.h % 12 || 12),
    up: (t) => ({ ...t, h: (t.h + 1) % 24 }),
    down: (t) => ({ ...t, h: (t.h + 23) % 24 }),
  },
  {
    name: 'Minute',
    show: (t) => pad2(t.m),
    up: (t) => ({ ...t, m: (t.m + 5) % 60 }),
    down: (t) => ({ ...t, m: (t.m + 55) % 60 }),
  },
  {
    name: 'AM/PM',
    show: (t) => (t.h < 12 ? 'AM' : 'PM'),
    up: flipHalf,
    down: flipHalf,
  },
];

/** The next nap's time of day, `inMinutes` from `now`. */
export function napTime(now: Date, inMinutes: number): TimeOfDay {
  const d = new Date(now.getTime() + inMinutes * 60_000);
  return { h: d.getHours(), m: d.getMinutes() };
}
