/** Letter Hive rules (no React): scoring, ranks and what a guess gets. */
import type { SoundName } from '@/shell/phone/types';
import { POINTS_PER_RANK, RANKS } from './data/hive';

/** A 3-letter word scores 1; longer words score one point per letter. */
export const wordScore = (w: string) => (w.length === 3 ? 1 : w.length);

export const scoreOf = (found: readonly string[]) => found.reduce((s, w) => s + wordScore(w), 0);

/** Index into RANKS for a score. */
export const rankIndex = (score: number) =>
  Math.min(RANKS.length - 1, Math.floor(score / POINTS_PER_RANK));

export function foundLabel(count: number): string {
  if (!count) return 'Your words will show up here';
  return `You have found ${count} word${count > 1 ? 's' : ''}`;
}

export interface Verdict {
  sound: SoundName;
  msg: string;
  /** The word row shakes (a mistake). */
  shake: boolean;
  /** The typed letters are cleared. */
  clear: boolean;
  /** A new word to add to the found list. */
  add?: string;
}

/** What pressing Enter on `word` does. Every guess of 3+ letters gets encouragement. */
export function judgeGuess(
  word: string,
  found: readonly string[],
  valid: ReadonlySet<string>,
): Verdict {
  if (word.length < 3) return { sound: 'error', msg: 'Too short', shake: true, clear: false };
  if (found.includes(word))
    return { sound: 'error', msg: 'Already found', shake: true, clear: true };
  if (valid.has(word)) {
    const n = word.length;
    return {
      sound: n >= 5 ? 'success' : 'coin',
      msg: n >= 6 ? `Amazing! +${n}` : n >= 4 ? `Nice! +${n}` : 'Good! +1',
      shake: false,
      clear: true,
      add: word,
    };
  }
  return { sound: 'pop', msg: 'Good try! 🌟', shake: false, clear: true };
}
