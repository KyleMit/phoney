import { describe, expect, it } from 'vitest';
import type { KeyAction } from '@/shell/phone/types';
import {
  PUZZLES,
  advance,
  applyEdit,
  buildPuzzle,
  checkPuzzle,
  clearFill,
  completion,
  currentWord,
  editForKey,
  erase,
  flipDir,
  isFull,
  isSolved,
  isWrong,
  nextTarget,
  reveal,
  sanitizeFill,
  selectWord,
  startSession,
  stepClue,
  tapCell,
  typeLetter,
  wordAt,
  type CwSession,
} from './crossword';
import { CROSSWORDS } from './data/crosswords';
import type { Fill, Puzzle } from './types';

const big = PUZZLES.big; // HELLO / O#A#V / NOBLE / E#E#N / YELLS
const mini = PUZZLES.mini; // CARD / AREA / REAR / DART

const at = (r: number, c: number) => ({ r, c });
const words = (p: Puzzle) => p.words.map((w) => `${w.num}${w.dir}`);
const answer = (p: Puzzle, cells: readonly { r: number; c: number }[]) =>
  cells.map((x) => p.rows[x.r]![x.c]).join('');

/** A fill from the answers, for every square except `skip` ("r,c" keys). */
function solvedFill(p: Puzzle, skip: string[] = []): Fill {
  const fill: Record<string, { ch: string }> = {};
  for (const { r, c } of p.cells) {
    if (!skip.includes(`${r},${c}`)) fill[`${r},${c}`] = { ch: p.rows[r]![c]! };
  }
  return fill;
}

/** Letters by key, e.g. { '0,0': 'H' }. */
const fillOf = (letters: Record<string, string>): Fill =>
  Object.fromEntries(Object.entries(letters).map(([k, ch]) => [k, { ch }]));

const session = (over: Partial<CwSession> = {}): CwSession => ({
  fill: {},
  sel: at(0, 0),
  dir: 'A',
  pencil: false,
  checked: false,
  fresh: null,
  ...over,
});

describe('buildPuzzle', () => {
  it('numbers The Crossword and lists Across then Down', () => {
    expect(big.n).toBe(5);
    expect(big.nums).toEqual({ '0,0': 1, '0,2': 2, '0,4': 3, '2,0': 4, '4,0': 5 });
    expect(words(big)).toEqual(['1A', '4A', '5A', '1D', '2D', '3D']);
    expect(big.words.map((w) => answer(big, w.cells))).toEqual([
      'HELLO',
      'NOBLE',
      'YELLS',
      'HONEY',
      'LABEL',
      'OVENS',
    ]);
    expect(big.words[0]!.clue).toBe('Friendly greeting 👋');
    expect(big.cells).toHaveLength(21); // 25 squares, 4 black
  });

  it('numbers The Mini: every square in the top row and left column starts a word', () => {
    expect(mini.nums).toEqual({
      '0,0': 1,
      '0,1': 2,
      '0,2': 3,
      '0,3': 4,
      '1,0': 5,
      '2,0': 6,
      '3,0': 7,
    });
    expect(words(mini)).toEqual(['1A', '5A', '6A', '7A', '1D', '2D', '3D', '4D']);
    expect(mini.words.map((w) => answer(mini, w.cells))).toEqual([
      'CARD',
      'AREA',
      'REAR',
      'DART',
      'CARD',
      'AREA',
      'REAR',
      'DART',
    ]);
  });

  it('numbers any grid, and leaves a missing clue blank', () => {
    const p = buildPuzzle('big', {
      title: 'T',
      rows: ['AB#', 'CDE', '#FG'],
      clues: { A: {}, D: {} },
    });
    expect(p.nums).toEqual({ '0,0': 1, '0,1': 2, '1,0': 3, '1,2': 4, '2,1': 5 });
    expect(words(p)).toEqual(['1A', '3A', '5A', '1D', '2D', '4D']);
    expect(p.words.map((w) => answer(p, w.cells))).toEqual(['AB', 'CDE', 'FG', 'AC', 'BDF', 'EG']);
    expect(p.words.every((w) => w.clue === '')).toBe(true);
  });

  it('every crossword in data is square, upper case, and has a clue for every word', () => {
    for (const [id, def] of Object.entries(CROSSWORDS)) {
      for (const row of def.rows) expect(row).toMatch(new RegExp(`^[A-Z#]{${def.rows.length}}$`));
      const p = PUZZLES[id as keyof typeof PUZZLES];
      for (const w of p.words) expect(w.clue, `${id} ${w.num}${w.dir}`).not.toBe('');
      const numbered = Object.values(def.clues).flatMap((c) => Object.keys(c)).length;
      expect(numbered, `${id} has no extra clues`).toBe(p.words.length);
    }
  });
});

describe('word lookup', () => {
  it('finds the word through a square in each direction', () => {
    expect(wordAt(big, at(0, 2), 'A')?.num).toBe(1);
    expect(wordAt(big, at(0, 2), 'D')?.num).toBe(2);
    expect(wordAt(big, at(0, 1), 'D')).toBeUndefined();
    expect(wordAt(big, at(1, 1), 'A')).toBeUndefined();
  });

  it('the current word falls back to the other direction', () => {
    expect(currentWord(big, { sel: at(1, 0), dir: 'A' })).toMatchObject({ num: 1, dir: 'D' });
    expect(currentWord(big, { sel: at(0, 1), dir: 'D' })).toMatchObject({ num: 1, dir: 'A' });
  });
});

describe('startSession', () => {
  it('starts on 1-Across, or on the first empty square', () => {
    expect(startSession(big, {})).toMatchObject({ sel: at(0, 0), dir: 'A', pencil: false });
    expect(startSession(big, fillOf({ '0,0': 'H', '0,1': 'E' })).sel).toEqual(at(0, 2));
    // With every Across word filled, the first gap is in 1-Down.
    const across = solvedFill(big, ['1,0', '3,0', '1,2', '3,2', '1,4', '3,4']);
    expect(startSession(big, across)).toMatchObject({ sel: at(1, 0), dir: 'D' });
    expect(startSession(big, solvedFill(big))).toMatchObject({ sel: at(0, 0), dir: 'A' });
  });
});

describe('moving the cursor', () => {
  it('nextTarget skips filled squares only when asked', () => {
    const w = big.words[0]!;
    const fill = fillOf({ '0,1': 'E' });
    expect(nextTarget(w, 1, fill, true)).toEqual(at(0, 2));
    expect(nextTarget(w, 1, fill, false)).toEqual(at(0, 1));
    // Nothing after: any empty square in the word, else none.
    expect(nextTarget(w, 5, fill, true)).toEqual(at(0, 0));
    expect(nextTarget(w, 5, solvedFill(big), true)).toBeNull();
  });

  it('advance goes along the word, then on to the next word with a gap', () => {
    expect(advance(big, session(), true).sel).toEqual(at(0, 1));
    // At the end of 1-Across (even with gaps left in it) it moves on to 4-Across.
    const s = session({ sel: at(0, 4), fill: fillOf({ '0,4': 'O' }) });
    expect(advance(big, s, true)).toMatchObject({ sel: at(2, 0), dir: 'A' });
    // From the end of 5-Across to 1-Down's first gap.
    const fill = solvedFill(big, ['1,0', '3,0']);
    expect(advance(big, session({ sel: at(4, 4), fill }), true)).toMatchObject({
      sel: at(1, 0),
      dir: 'D',
    });
  });

  it('advance wraps around to the first word, and stays put on a full grid', () => {
    const fill = solvedFill(big, ['0,1']);
    const s = session({ sel: at(4, 4), dir: 'D', fill });
    expect(advance(big, s, true)).toMatchObject({ sel: at(0, 1), dir: 'A' });
    const full = session({ sel: at(2, 2), fill: solvedFill(big) });
    expect(advance(big, full, true)).toBe(full);
  });

  it('tapping a square selects it; tapping it again turns', () => {
    const s = session();
    expect(tapCell(big, s, at(0, 0))).toMatchObject({ sel: at(0, 0), dir: 'D' });
    expect(tapCell(big, s, at(2, 2))).toMatchObject({ sel: at(2, 2), dir: 'A' });
    // A square with no Across word turns the cursor Down, and back.
    expect(tapCell(big, s, at(1, 0))).toMatchObject({ dir: 'D' });
    expect(tapCell(big, session({ dir: 'D' }), at(0, 1))).toMatchObject({ dir: 'A' });
    // Re-tapping a square that only runs one way keeps the direction.
    expect(tapCell(big, session({ sel: at(0, 1) }), at(0, 1))).toMatchObject({ dir: 'A' });
    expect(tapCell(big, s, at(1, 1))).toBe(s);
  });

  it('flipDir turns only where a word runs the other way', () => {
    expect(flipDir(big, session()).dir).toBe('D');
    const s = session({ sel: at(0, 1) });
    expect(flipDir(big, s)).toBe(s);
  });

  it('stepClue goes to the next / previous clue, wrapping, at its first gap', () => {
    expect(stepClue(big, session(), 1, true)).toMatchObject({ sel: at(2, 0), dir: 'A' });
    expect(stepClue(big, session(), -1, true)).toMatchObject({ sel: at(0, 4), dir: 'D' });
    const s = session({ sel: at(0, 4), dir: 'D' });
    expect(stepClue(big, s, 1, true)).toMatchObject({ sel: at(0, 0), dir: 'A' });
    const fill = fillOf({ '2,0': 'N' });
    expect(stepClue(big, session({ fill }), 1, true).sel).toEqual(at(2, 1));
    expect(stepClue(big, session({ fill }), 1, false).sel).toEqual(at(2, 0));
  });

  it('selectWord jumps to the first square of a clue', () => {
    const down2 = big.words.find((w) => w.num === 2)!;
    expect(selectWord(session(), down2)).toMatchObject({ sel: at(0, 2), dir: 'D' });
  });
});

describe('typing', () => {
  it('types upper case, pops the square, clears check marks and advances', () => {
    const s = typeLetter(big, session({ checked: true }), 'h', true);
    expect(s.fill['0,0']).toEqual({ ch: 'H' });
    expect(s.fresh).toEqual({ key: '0,0', n: 1 });
    expect(s.checked).toBe(false);
    expect(s.sel).toEqual(at(0, 1));
    expect(typeLetter(big, s, 'e', true).fresh).toEqual({ key: '0,1', n: 2 });
  });

  it('pencil letters are marked; non-letters are ignored', () => {
    const s = typeLetter(big, session({ pencil: true }), 'x', true);
    expect(s.fill['0,0']).toEqual({ ch: 'X', pencil: true });
    const same = session();
    expect(typeLetter(big, same, '7', true)).toBe(same);
  });

  it('types down a column', () => {
    const s = typeLetter(big, session({ dir: 'D' }), 'H', true);
    expect(s).toMatchObject({ sel: at(1, 0), dir: 'D' });
  });

  it('backspace clears the square, or steps back and clears the one before', () => {
    const fill = fillOf({ '0,0': 'H', '0,1': 'E' });
    expect(erase(big, session({ sel: at(0, 1), fill })).fill).toEqual(fillOf({ '0,0': 'H' }));
    const back = erase(big, session({ sel: at(0, 2), fill }));
    expect(back.sel).toEqual(at(0, 1));
    expect(back.fill).toEqual(fillOf({ '0,0': 'H' }));
    const start = session();
    expect(erase(big, start)).toBe(start);
  });

  it('reveal fills the square or the word with the answer, then advances', () => {
    const sq = reveal(big, session(), 'square', true);
    expect(sq.fill['0,0']).toEqual({ ch: 'H', revealed: true });
    expect(sq.sel).toEqual(at(0, 1));
    const word = reveal(big, session({ sel: at(2, 2), dir: 'D' }), 'word', true);
    expect(answer(big, big.words[4]!.cells)).toBe('LABEL');
    expect(['0,2', '1,2', '2,2', '3,2', '4,2'].map((k) => word.fill[k]?.ch).join('')).toBe('LABEL');
    expect(word.fresh?.key).toBe('0,2');
    expect(word.sel).toEqual(at(0, 4)); // on to 3-Down
  });

  it('check marks wrong letters; clear empties the grid but keeps the cursor', () => {
    const fill = fillOf({ '0,0': 'H', '0,1': 'X' });
    expect(isWrong(big, fill, at(0, 0))).toBe(false);
    expect(isWrong(big, fill, at(0, 1))).toBe(true);
    expect(isWrong(big, fill, at(0, 2))).toBe(false);
    expect(checkPuzzle(session()).checked).toBe(true);
    const cleared = clearFill(session({ fill, sel: at(0, 2), checked: true }));
    expect(cleared).toMatchObject({ fill: {}, sel: at(0, 2), checked: false, fresh: null });
  });
});

describe('completion', () => {
  const wrong = { ...solvedFill(big), '0,0': { ch: 'X' } };
  it('is full / solved', () => {
    expect(isFull(big, solvedFill(big, ['2,2']))).toBe(false);
    expect(isFull(big, wrong)).toBe(true);
    expect(isSolved(big, wrong)).toBe(false);
    expect(isSolved(big, solvedFill(big))).toBe(true);
  });

  it('celebrates filling the last square, right or wrong, but not typing over a full grid', () => {
    const almost = solvedFill(big, ['0,0']);
    expect(completion(big, almost, solvedFill(big))).toBe('solved');
    expect(completion(big, almost, wrong)).toBe('filled');
    expect(completion(big, wrong, { ...wrong, '0,0': { ch: 'Y' } })).toBeNull();
    expect(completion(big, wrong, solvedFill(big))).toBe('solved');
    expect(completion(big, solvedFill(big), solvedFill(big))).toBeNull();
    expect(completion(big, {}, fillOf({ '0,0': 'H' }))).toBeNull();
  });
});

describe('keyboard', () => {
  it('maps crossword keyboard actions to edits', () => {
    const cases: [KeyAction, ReturnType<typeof editForKey>][] = [
      [
        { type: 'char', ch: 'Q' },
        { type: 'letters', letters: 'Q' },
      ],
      [
        { type: 'word', word: 'hello' },
        { type: 'letters', letters: 'hello' },
      ],
      [{ type: 'backspace' }, { type: 'erase' }],
      [{ type: 'deleteWord', word: 'hello' }, { type: 'erase' }],
      [{ type: 'more' }, { type: 'reveal', what: 'square' }],
      [{ type: 'enter' }, null],
      [{ type: 'text', text: ' ' }, null],
      [{ type: 'replaceWord', from: 'a', to: 'b' }, null],
      [{ type: 'theme', bg: '#fff' }, null],
      [{ type: 'gif', emoji: '🎉' }, null],
    ];
    for (const [a, want] of cases) expect(editForKey(a)).toEqual(want);
  });

  it('a swiped word types its letters in order', () => {
    const s = applyEdit(big, session(), { type: 'letters', letters: "he'llo" }, true);
    expect(answer(big, big.words[0]!.cells)).toBe('HELLO');
    expect(['0,0', '0,1', '0,2', '0,3', '0,4'].map((k) => s.fill[k]?.ch).join('')).toBe('HELLO');
    expect(s.sel).toEqual(at(2, 0));
  });

  it('stops typing once the grid is full', () => {
    const s = session({ sel: at(2, 2), fill: solvedFill(big, ['2,2']) });
    const next = applyEdit(big, s, { type: 'letters', letters: 'bxyz' }, true);
    expect(isSolved(big, next.fill)).toBe(true);
    expect(next.fresh).toEqual({ key: '2,2', n: 1 });
  });

  it('a solved puzzle is locked', () => {
    const s = session({ fill: solvedFill(big) });
    expect(applyEdit(big, s, { type: 'letters', letters: 'Z' }, true)).toBe(s);
    expect(applyEdit(big, s, { type: 'erase' }, true)).toBe(s);
    expect(applyEdit(big, s, { type: 'reveal', what: 'word' }, true)).toBe(s);
  });

  it('erase and reveal go through applyEdit', () => {
    const s = session({ fill: fillOf({ '0,0': 'H' }) });
    expect(applyEdit(big, s, { type: 'erase' }, true).fill).toEqual({});
    expect(applyEdit(big, s, { type: 'reveal', what: 'square' }, true).fill['0,0']).toEqual({
      ch: 'H',
      revealed: true,
    });
  });
});

describe('sanitizeFill', () => {
  it('keeps single capital letters in white squares only', () => {
    const raw = {
      '0,0': { ch: 'H', pencil: true, revealed: 'yes' },
      '0,1': { ch: 'ee' },
      '0,2': { ch: 'l' },
      '1,1': { ch: 'Z' }, // black square
      '9,9': { ch: 'Q' },
      '0,3': 'L',
      '0,4': { ch: 'O', revealed: true },
    };
    expect(sanitizeFill(big, raw)).toEqual({
      '0,0': { ch: 'H', pencil: true },
      '0,4': { ch: 'O', revealed: true },
    });
    expect(sanitizeFill(big, null)).toEqual({});
    expect(sanitizeFill(big, ['H'])).toEqual({});
  });
});
