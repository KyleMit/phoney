import type { Game } from '../types';

/** A card on the Games tab. Crossword cards draw their grid; Match Up draws two pairs. */
export interface GameCard {
  game: Exclude<Game, 'hive'>;
  title: string;
  sub: string;
  by: string;
  bg: string;
  badge?: string;
}

export const GAME_CARDS: readonly GameCard[] = [
  {
    game: 'big',
    title: 'The Crossword',
    sub: 'Crack the clues in today’s puzzle.',
    by: 'BY A. PUZZLER',
    bg: '#78a0ea',
  },
  {
    game: 'mini',
    title: 'The Mini',
    sub: '“Card Party”',
    by: 'BY R. GRIDLEY',
    bg: '#a8c4f5',
    badge: 'NEW',
  },
  {
    game: 'match',
    title: 'Match Up',
    sub: 'Flip the cards and find all the pairs.',
    by: '6 PAIRS',
    bg: '#f4b1c8',
  },
];

/** The Letter Hive card's little hive: letter, position (px) and whether it's the centre. */
export const HIVE_CARD_HEXES: readonly { ch: string; x: number; y: number; center?: boolean }[] = [
  { ch: 'A', x: 30, y: 52, center: true },
  { ch: 'P', x: 30, y: 2 },
  { ch: 'L', x: 74, y: 27 },
  { ch: 'Y', x: 74, y: 77 },
  { ch: 'T', x: 30, y: 102 },
];

/** The header logo: a 3×3 grid, true = black square. */
export const LOGO: readonly boolean[] = [
  false,
  false,
  true,
  false,
  false,
  false,
  true,
  false,
  false,
];
