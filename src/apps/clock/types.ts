import type { TuneId } from '@/shell/phone/types';

export const TABS = ['alarms', 'world', 'timers', 'stopwatch', 'bedtime'] as const;
export type Tab = (typeof TABS)[number];

/** What other apps (or the timer's notification) can open Clock with. */
export interface ClockIntent {
  tab?: Tab;
}

/* ---------- alarms ---------- */

export interface Alarm {
  id: number;
  /** 0–23 */
  h: number;
  /** 0–59 */
  m: number;
  on: boolean;
  /** Repeat days, ascending: 0 = Sunday … 6 = Saturday. Empty = rings once. */
  days: number[];
  label: string;
  /** One of ALARM_TUNES. */
  tune: TuneId;
  vib: boolean;
}

export interface AlarmTune {
  id: TuneId;
  name: string;
}

/* ---------- world clock ---------- */

export interface City {
  /** Stable id (what gets saved). */
  id: string;
  name: string;
  /** IANA time zone, so daylight saving is right all year. */
  tz: string;
  /** UTC offset in hours, used only if the device doesn't know `tz`. */
  off: number;
}

/* ---------- timers ---------- */

/**
 * A countdown. A running timer stores when it ends (a wall-clock timestamp),
 * never a tick count, so it stays right while the app is hidden or the
 * screen is off.
 */
export type Timer = { totalMs: number } & (
  { state: 'running'; end: number } | { state: 'paused'; left: number } | { state: 'done' }
);

/* ---------- stopwatch ---------- */

export interface Lap {
  /** Stopwatch time at this lap (ms). */
  total: number;
  /** Time since the previous lap (ms). */
  lap: number;
}

export interface Stopwatch {
  /** When the current run started (wall clock), or null while stopped. */
  start: number | null;
  /** Time banked by earlier runs (ms). */
  acc: number;
  /** Newest first. */
  laps: Lap[];
}

/* ---------- bedtime ---------- */

export interface Bedtime {
  /** Minutes after midnight. */
  bed: number;
  wake: number;
  bedMode: boolean;
  sunrise: boolean;
}

/** What Clock is playing on the shell's (shared) tune player. */
export type Playing = { kind: 'alarm'; id: number } | { kind: 'sleep' };
