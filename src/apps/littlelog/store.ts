/** Little Log's saved state. Sheets, pickers and the open tab are not saved. */
import { createStore } from '@/lib/storage';
import { KIDS, type KidId } from './data/kids';
import { DEFAULT_MILESTONES } from './data/logs';
import { isFlags, isIdList, isIdLists, isKidId, isLogBook, isTimers } from './validate';
import type { Alarms, LogBook, MilestoneBook, Settings, Timers } from './types';

const perKid = <T>(make: (id: KidId) => T) =>
  Object.fromEntries(KIDS.map((k) => [k.id, make(k.id)])) as Record<KidId, T>;

export const kidStore = createStore<KidId>('littlelog.kid', {
  version: 1,
  defaults: 'baby',
  validate: isKidId,
});

export const logStore = createStore<LogBook>('littlelog.logs', {
  version: 1,
  defaults: perKid(() => []),
  validate: isLogBook,
});

export const timerStore = createStore<Timers>('littlelog.timers', {
  version: 1,
  defaults: { sleep: {}, nursing: null, bath: null },
  validate: isTimers,
});

export const alarmStore = createStore<Alarms>('littlelog.alarms', {
  version: 1,
  defaults: {},
  validate: isFlags,
});

export const milestoneStore = createStore<MilestoneBook>('littlelog.milestones', {
  version: 1,
  defaults: perKid((id) => [...DEFAULT_MILESTONES[id]]),
  validate: isIdLists,
});

/** Checked bedtime-routine steps (Sleep Plans). */
export const routineStore = createStore<string[]>('littlelog.routine', {
  version: 1,
  defaults: [],
  validate: isIdList,
});

export const settingsStore = createStore<Settings>('littlelog.settings', {
  version: 1,
  defaults: { sounds: true, reminders: true, metric: false },
  validate: isFlags,
});
