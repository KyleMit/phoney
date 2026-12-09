import type { FocusSecs } from '../types';

/** The FOCUS! lengths in Settings. */
export const FOCUS_LENGTHS: readonly { secs: FocusSecs; label: string }[] = [
  { secs: 30, label: '30 seconds' },
  { secs: 60, label: '1 minute' },
  { secs: 300, label: '5 minutes' },
];

/**
 * The stats sheet's pretend week: bar heights in %. The 'today' bar
 * (Saturday) grows with every focus session.
 */
export const WEEK: readonly { day: string; h: number | 'today' }[] = [
  { day: 'M', h: 30 },
  { day: 'T', h: 50 },
  { day: 'W', h: 20 },
  { day: 'T', h: 70 },
  { day: 'F', h: 40 },
  { day: 'S', h: 'today' },
  { day: 'S', h: 10 },
];
