/** Alarm logic (no React): labels, edits, the "+" alarm, validation. */
import type { TuneId } from '@/shell/phone/types';
import { ALARM_TUNES, DAY_NAMES, NEW_ALARM_LABEL } from './data/alarms';
import type { Alarm } from './types';

/** "Mon – Fri", "Every day", "Sun, Sat"; a one-off alarm says "Today" (or "Not scheduled" when off). */
export function daysLabel(a: Pick<Alarm, 'days' | 'on'>): string {
  const d = a.days;
  if (!d.length) return a.on ? 'Today' : 'Not scheduled';
  if (d.length === 7) return 'Every day';
  if (d.length === 5 && !d.includes(0) && !d.includes(6)) return 'Mon – Fri';
  return d.map((i) => DAY_NAMES[i]).join(', ');
}

/** Adds or removes a repeat day, keeping the list ascending. */
export function toggleDay(days: readonly number[], day: number): number[] {
  return days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b);
}

/** The ringtone after `tune` (wrapping round). */
export function nextTune(tune: TuneId): TuneId {
  const i = ALARM_TUNES.findIndex((t) => t.id === tune);
  return ALARM_TUNES[(i + 1) % ALARM_TUNES.length]!.id;
}

export function tuneName(tune: TuneId): string {
  return ALARM_TUNES.find((t) => t.id === tune)?.name ?? '';
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "Alarm set for 2 hours and 5 minutes from now" (zero parts left out). */
export function alarmSetToast(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const parts = [h && plural(h, 'hour'), m && plural(m, 'minute')].filter(Boolean);
  return `Alarm set for ${parts.join(' and ')} from now`;
}

/** The alarm "+" adds: ringing at `at` (rounded down to 5 minutes), switched on, opened. */
export function newAlarm(id: number, at: Date): Alarm {
  return {
    id,
    h: at.getHours(),
    m: Math.floor(at.getMinutes() / 5) * 5,
    on: true,
    days: [],
    label: NEW_ALARM_LABEL,
    tune: ALARM_TUNES[0]!.id,
    vib: true,
  };
}

/** A fresh id: the current time, bumped past any id already in use. */
export function nextAlarmId(alarms: readonly Alarm[], now: number): number {
  return alarms.reduce((id, a) => Math.max(id, a.id + 1), now);
}

const isInt = (v: unknown, min: number, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

export function isAlarm(v: unknown): v is Alarm {
  if (typeof v !== 'object' || v === null) return false;
  const a = v as Record<string, unknown>;
  return (
    typeof a.id === 'number' &&
    Number.isFinite(a.id) &&
    isInt(a.h, 0, 23) &&
    isInt(a.m, 0, 59) &&
    typeof a.on === 'boolean' &&
    typeof a.vib === 'boolean' &&
    typeof a.label === 'string' &&
    Array.isArray(a.days) &&
    a.days.every((d, i, all) => isInt(d, 0, 6) && (i === 0 || d > (all[i - 1] as number))) &&
    ALARM_TUNES.some((t) => t.id === a.tune)
  );
}

/** A saved alarm list: every alarm well-formed, ids unique. */
export function isAlarmList(v: unknown): v is Alarm[] {
  return (
    Array.isArray(v) && v.every(isAlarm) && new Set(v.map((a: Alarm) => a.id)).size === v.length
  );
}
