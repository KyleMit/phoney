/** Home screen helpers (no React): greeting, dates, the Me tab's stats and week chart. */
import { BASE_STATS, TODAY, WEEK_DAYS, WEEK_HEIGHTS } from './data/me';

export function greeting(hour: number): { greet: string; sub: string } {
  if (hour < 12) return { greet: 'Good morning.', sub: 'Start your day with a solve' };
  if (hour < 17) return { greet: 'Good afternoon.', sub: 'Take a puzzle break' };
  return { greet: 'Good evening.', sub: 'Unwind with a puzzle' };
}

/** "Tuesday, Dec 9" (game cards). */
export const cardDate = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

/** "Tuesday, December 9, 2026" (crossword info). */
export const longDate = (d: Date) =>
  d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

/** The four stat tiles; each solve this session adds to Played and the streaks. */
export function stats(solved: number): { v: string; l: string }[] {
  return [
    { v: String(BASE_STATS.played + solved), l: 'Played' },
    { v: String(BASE_STATS.winPct), l: 'Win %' },
    { v: String(BASE_STATS.streak + solved), l: 'Streak' },
    { v: String(Math.max(BASE_STATS.maxStreak, BASE_STATS.streak + solved)), l: 'Max' },
  ];
}

export interface WeekBar {
  label: string;
  /** Height in %. */
  h: number;
  today: boolean;
  /** Grow-in delay, seconds. */
  delay: number;
}

/** "Your week": today's bar starts at its usual height and grows 10% per solve (max 100). */
export function weekBars(solved: number): WeekBar[] {
  return WEEK_DAYS.map((label, i) => ({
    label,
    h: i === TODAY ? Math.min(100, (WEEK_HEIGHTS[i] ?? 0) + solved * 10) : (WEEK_HEIGHTS[i] ?? 0),
    today: i === TODAY,
    delay: Math.round(i * 6) / 100,
  }));
}

/** A crossword's thumbnail: one entry per square, true = black. */
export const gridThumb = (rows: readonly string[]) =>
  rows
    .join('')
    .split('')
    .map((ch) => ch === '#');
