import type { Report } from '../types';

/** Reports: a pretend week per segment (prototype `repData`). */
export const REPORTS: readonly Report[] = [
  {
    id: 'sleep',
    label: 'Sleep',
    title: 'Avg. sleep',
    value: '13h 20m',
    color: '#36cfe6',
    bars: [60, 72, 55, 80, 68, 90, 75],
  },
  {
    id: 'feed',
    label: 'Feeding',
    title: 'Avg. feedings',
    value: '7 a day',
    color: '#ff7a45',
    bars: [70, 65, 80, 60, 75, 70, 85],
  },
  {
    id: 'diaper',
    label: 'Diapers',
    title: 'Avg. diapers',
    value: '6 a day',
    color: '#f5c93a',
    bars: [50, 60, 45, 70, 55, 65, 60],
  },
];

export const WEEKDAYS: readonly string[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Seconds between one bar starting to grow and the next. */
export const BAR_STAGGER = 0.05;
