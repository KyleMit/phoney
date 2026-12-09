import type { PuzzleDef, PuzzleId } from '../types';

/**
 * The crosswords (prototype `PUZ`). Each row is the answers for that row of
 * the grid, `#` for a black square. Clue numbers are worked out from the grid
 * (buildPuzzle), so a clue only needs the number its word starts on.
 */
export const CROSSWORDS: Readonly<Record<PuzzleId, PuzzleDef>> = {
  big: {
    title: 'The Crossword',
    rows: ['HELLO', 'O#A#V', 'NOBLE', 'E#E#N', 'YELLS'],
    clues: {
      A: {
        1: 'Friendly greeting 👋',
        4: 'Like a knight or a queen 👑',
        5: 'Shouts really loudly 📣',
      },
      D: {
        1: 'Bees make it 🍯',
        2: 'Sticker on a jar 🏷️',
        3: 'Where cookies bake 🍪',
      },
    },
  },
  mini: {
    title: 'The Mini',
    rows: ['CARD', 'AREA', 'REAR', 'DART'],
    clues: {
      A: {
        1: 'Birthday ___ 💌',
        5: 'Play ___ (a place for fun)',
        6: 'The back of the bus 🚌',
        7: 'Throw it at a target 🎯',
      },
      D: {
        1: 'Something you mail to Grandma ✉️',
        2: 'A space or zone',
        3: 'Back side',
        4: 'Little arrow you throw',
      },
    },
  },
};
