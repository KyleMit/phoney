/** Display formats (no React). */
import type { Vote } from './types';

/** 950 -> "950", 1203 -> "1.2k", 1000 -> "1k", 12500 -> "13k" (prototype `fmtK`). */
export function fmtK(n: number): string {
  if (n < 1000) return String(n);
  return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.0', '') + 'k';
}

/** A post's or comment's score with my vote on it, never below zero. */
export function score(votes: number, vote: Vote): string {
  return fmtK(Math.max(0, votes + vote));
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Age label like the seed content's: "now", "16m", "2h", "3d". */
export function fmtAgo(ms: number): string {
  if (ms < MIN) return 'now';
  if (ms < HOUR) return `${Math.floor(ms / MIN)}m`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h`;
  return `${Math.floor(ms / DAY)}d`;
}
