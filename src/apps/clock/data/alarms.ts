import type { Alarm, AlarmTune } from '../types';

/** Ringtones an alarm cycles through when its tune row is tapped. */
export const ALARM_TUNES: readonly AlarmTune[] = [
  { id: 'twinkle', name: 'Twinkle Twinkle' },
  { id: 'lamb', name: 'Little Lamb' },
  { id: 'row', name: 'Row Your Boat' },
  { id: 'bus', name: 'Wheels on the Bus' },
];

/** Day chips, Sunday first. */
export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** The alarms a new phone starts with. */
export const DEFAULT_ALARMS: readonly Alarm[] = [
  {
    id: 1,
    h: 6,
    m: 30,
    on: true,
    days: [1, 2, 3, 4, 5],
    label: 'Wake up',
    tune: 'twinkle',
    vib: true,
  },
  { id: 2, h: 7, m: 45, on: false, days: [0, 6], label: 'Weekend', tune: 'lamb', vib: true },
  { id: 3, h: 15, m: 0, on: true, days: [], label: 'Snack time 🍎', tune: 'row', vib: false },
];

/** "+" adds an alarm this many minutes from now (random in the range, rounded down to 5 min). */
export const NEW_ALARM_MINUTES = { min: 60, max: 659 } as const;
export const NEW_ALARM_LABEL = 'Alarm';
