/** Match Up rules (no React): dealing, flipping, settling a pair. */

export interface MatchCard {
  id: number;
  e: string;
  /** Face up (flipped, waiting to be settled). */
  up: boolean;
  /** Matched: stays face up, green. */
  done: boolean;
}

export interface MatchState {
  cards: readonly MatchCard[];
  /** Indexes of the face-up cards not yet settled (at most two). */
  open: readonly number[];
  moves: number;
  /** The emoji of the pair just matched (it bumps). */
  bump: string | null;
}

/** Fisher–Yates shuffle into a new array. */
export function shuffle<T>(list: readonly T[], rand: () => number = Math.random): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A new game: `pairs` animals picked from `set`, two of each, face down in random order. */
export function deal(
  set: readonly string[],
  pairs: number,
  rand: () => number = Math.random,
): MatchState {
  const picked = shuffle(set, rand).slice(0, pairs);
  const cards = shuffle([...picked, ...picked], rand).map((e, id) => ({
    id,
    e,
    up: false,
    done: false,
  }));
  return { cards, open: [], moves: 0, bump: null };
}

/** Turns card `i` face up, or returns null when it can't be flipped right now. */
export function flip(s: MatchState, i: number): MatchState | null {
  const c = s.cards[i];
  if (!c || c.up || c.done || s.open.length >= 2) return null;
  return {
    ...s,
    cards: s.cards.map((x, j) => (j === i ? { ...x, up: true } : x)),
    open: [...s.open, i],
  };
}

/** The two open cards show the same animal. */
export function openPairMatches(s: MatchState): boolean {
  const [a, b] = s.open;
  if (a === undefined || b === undefined) return false;
  return s.cards[a]?.e === s.cards[b]?.e;
}

/** Settles the two open cards: a match stays up (and bumps), a miss turns back over. One move. */
export function settle(s: MatchState): MatchState {
  if (s.open.length < 2) return s;
  const same = openPairMatches(s);
  const cards = s.cards.map((x, j) =>
    s.open.includes(j) ? (same ? { ...x, done: true } : { ...x, up: false }) : x,
  );
  const first = s.cards[s.open[0]!]!;
  return { cards, open: [], moves: s.moves + 1, bump: same ? first.e : null };
}

export const allMatched = (s: MatchState) => s.cards.every((c) => c.done);
