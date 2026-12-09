import { describe, expect, it } from 'vitest';
import { matchSwipe } from './swipeMatch';

const noJitter = () => 0;
const path = (s: string) => s.split('');

describe('matchSwipe', () => {
  it('finds a word whose letters appear in order along the path', () => {
    expect(matchSwipe(path('hgfdsertyuiolkjhgfdsdfghjklo'), undefined, noJitter)[0]).toBe('hello');
  });

  it('prefers longer words that end on the last key', () => {
    const words = matchSwipe(path('dfghjklokjhg'), undefined, noJitter);
    expect(words[0]).toBe('dog');
  });

  it('handles double letters with a single pass', () => {
    // b-a-l-o-n path should still find "balloon"
    expect(matchSwipe(path('bvcxzasdfghjkloiuhbn'), ['balloon', 'bag'], noJitter)).toContain(
      'balloon',
    );
  });

  it('requires the first letter to match', () => {
    const words = matchSwipe(path('xcat'), ['cat', 'xylophone', 'xray'], noJitter);
    expect(words.every((w) => w.startsWith('x'))).toBe(true);
  });

  it('always returns words, filling from the same first letter', () => {
    const words = matchSwipe(path('zq'), undefined, noJitter);
    expect(words).toHaveLength(3);
    expect(words.every((w) => w.startsWith('z'))).toBe(true);
    expect(new Set(words).size).toBe(3);
  });

  it('falls back to friendly words when nothing starts with the letter', () => {
    expect(matchSwipe(path('qq'), ['cat'], noJitter)).toEqual(['hi', 'yay', 'love']);
    expect(matchSwipe([], undefined, noJitter)).toEqual(['hi', 'yay', 'love']);
  });
});
