import { describe, expect, it } from 'vitest';
import { MATCH_SET, PAIRS } from './data/match';
import { allMatched, deal, flip, openPairMatches, settle, shuffle, type MatchState } from './match';

/** A seeded generator, so deals are repeatable. */
function seeded(seed = 1) {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 2147483646;
  };
}

/** Indexes of the two cards showing `e`. */
const pairOf = (s: MatchState, e: string) =>
  s.cards.flatMap((c, i) => (c.e === e ? [i] : [])) as [number, number];

describe('shuffle', () => {
  it('returns a permutation and leaves the input alone', () => {
    const list = [1, 2, 3, 4, 5, 6];
    const out = shuffle(list, seeded(7));
    expect(out).not.toBe(list);
    expect([...out].sort()).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('deal', () => {
  it('deals two of each of six animals, face down', () => {
    const s = deal(MATCH_SET, PAIRS, seeded(3));
    expect(s.cards).toHaveLength(12);
    expect(s.cards.map((c) => c.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const counts = new Map<string, number>();
    for (const c of s.cards) counts.set(c.e, (counts.get(c.e) ?? 0) + 1);
    expect(counts.size).toBe(6);
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect([...counts.keys()].every((e) => MATCH_SET.includes(e))).toBe(true);
    expect(s).toMatchObject({ open: [], moves: 0, bump: null });
    expect(s.cards.some((c) => c.up || c.done)).toBe(false);
  });
});

describe('playing', () => {
  const start = deal(MATCH_SET, PAIRS, seeded(5));
  const e0 = start.cards[0]!.e;
  const [a, b] = pairOf(start, e0);
  const miss = start.cards.findIndex((c) => c.e !== e0);

  it('flips up to two cards, never the same one twice', () => {
    const one = flip(start, a)!;
    expect(one.cards[a]!.up).toBe(true);
    expect(one.open).toEqual([a]);
    expect(flip(one, a)).toBeNull();
    const two = flip(one, miss)!;
    expect(two.open).toEqual([a, miss]);
    expect(flip(two, b)).toBeNull();
    expect(flip(start, 99)).toBeNull();
  });

  it('a pair stays up and bumps; one move', () => {
    const two = flip(flip(start, a)!, b)!;
    expect(openPairMatches(two)).toBe(true);
    const s = settle(two);
    expect(s.cards[a]).toMatchObject({ up: true, done: true });
    expect(s.cards[b]).toMatchObject({ done: true });
    expect(s).toMatchObject({ open: [], moves: 1, bump: e0 });
    expect(flip(s, a)).toBeNull();
  });

  it('a miss turns both back over', () => {
    const two = flip(flip(start, a)!, miss)!;
    expect(openPairMatches(two)).toBe(false);
    const s = settle(two);
    expect(s.cards[a]!.up).toBe(false);
    expect(s.cards[miss]!.up).toBe(false);
    expect(s).toMatchObject({ open: [], moves: 1, bump: null });
    expect(settle(s)).toBe(s);
  });

  it('is won when every pair is matched', () => {
    let s = start;
    for (const e of new Set(start.cards.map((c) => c.e))) {
      expect(allMatched(s)).toBe(false);
      const [x, y] = pairOf(s, e);
      s = settle(flip(flip(s, x)!, y)!);
    }
    expect(allMatched(s)).toBe(true);
    expect(s.moves).toBe(6);
  });
});
