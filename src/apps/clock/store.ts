/** Clock's saved state: alarms, world clock cities and the bedtime schedule. Timers and the stopwatch aren't saved. */
import { createStore } from '@/lib/storage';
import { isAlarmList } from './alarms';
import { isBedtime } from './bedtime';
import { isCityList } from './worldTime';
import { DEFAULT_ALARMS } from './data/alarms';
import { DEFAULT_BEDTIME } from './data/bedtime';
import { DEFAULT_CITIES } from './data/cities';
import type { Alarm, Bedtime } from './types';

export const alarmsStore = createStore<Alarm[]>('clock.alarms', {
  version: 1,
  defaults: [...DEFAULT_ALARMS],
  validate: isAlarmList,
});

/** City ids, in the order they were added. */
export const citiesStore = createStore<string[]>('clock.cities', {
  version: 1,
  defaults: [...DEFAULT_CITIES],
  validate: isCityList,
});

export const bedtimeStore = createStore<Bedtime>('clock.bedtime', {
  version: 1,
  defaults: DEFAULT_BEDTIME,
  validate: isBedtime,
});
