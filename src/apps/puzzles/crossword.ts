/**
 * Crossword logic (no React): the grid model, auto-numbering, word lookup,
 * cursor movement, typing, check / reveal / clear and completion.
 * Every function returns a new session (or the same one when nothing changed).
 */
import type { KeyAction } from '@/shell/phone/types';
import { CROSSWORDS } from './data/crosswords';
import type { Dir, Fill, FillCell, Pos, Puzzle, PuzzleDef, PuzzleId, Word } from './types';

/** Where the solver is on the grid, plus the letters typed so far. */
export interface CwSession {
  fill: Fill;
  sel: Pos;
  dir: Dir;
  /** Pencil mode: new letters are tentative (grey). */
  pencil: boolean;
  /** "Check puzzle" is on: wrong letters are marked until the next letter is typed. */
  checked: boolean;
  /** The square just filled, for its pop animation; `n` changes on every fill. */
  fresh: { key: string; n: number } | null;
}

/** What a keyboard action does to the grid. */
export type CwEdit =
  | { type: 'letters'; letters: string }
  | { type: 'erase' }
  | { type: 'reveal'; what: 'square' | 'word' };

export const cellKey = (r: number, c: number) => `${r},${c}`;
export const posKey = (p: Pos) => cellKey(p.r, p.c);
export const otherDir = (d: Dir): Dir => (d === 'A' ? 'D' : 'A');
const samePos = (a: Pos, b: Pos) => a.r === b.r && a.c === b.c;
const indexIn = (w: Word, p: Pos) => w.cells.findIndex((x) => samePos(x, p));

/* ---------- the grid ---------- */

/**
 * Numbers the grid the usual way: a square gets the next number when it
 * starts an Across word (white, nothing white to its left, white to its
 * right) or a Down word. Words are listed Across first, then Down, by number.
 */
export function buildPuzzle(id: PuzzleId, def: PuzzleDef): Puzzle {
  const n = def.rows.length;
  const open = (r: number, c: number) => {
    const ch = def.rows[r]?.[c];
    return ch !== undefined && ch !== '#';
  };
  const nums: Record<string, number> = {};
  const words: Word[] = [];
  const cells: Pos[] = [];
  let num = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!open(r, c)) continue;
      cells.push({ r, c });
      const across = !open(r, c - 1) && open(r, c + 1);
      const down = !open(r - 1, c) && open(r + 1, c);
      if (!across && !down) continue;
      nums[cellKey(r, c)] = ++num;
      if (across) {
        const run: Pos[] = [];
        for (let cc = c; open(r, cc); cc++) run.push({ r, c: cc });
        words.push({ dir: 'A', num, cells: run, clue: def.clues.A[num] ?? '' });
      }
      if (down) {
        const run: Pos[] = [];
        for (let rr = r; open(rr, c); rr++) run.push({ r: rr, c });
        words.push({ dir: 'D', num, cells: run, clue: def.clues.D[num] ?? '' });
      }
    }
  }
  words.sort((x, y) => (x.dir === y.dir ? x.num - y.num : x.dir === 'A' ? -1 : 1));
  return { id, title: def.title, n, rows: def.rows, nums, words, cells };
}

export const PUZZLES: Readonly<Record<PuzzleId, Puzzle>> = {
  big: buildPuzzle('big', CROSSWORDS.big),
  mini: buildPuzzle('mini', CROSSWORDS.mini),
};

export const isBlack = (p: Puzzle, pos: Pos) => {
  const ch = p.rows[pos.r]?.[pos.c];
  return ch === undefined || ch === '#';
};

export const answerAt = (p: Puzzle, pos: Pos) => p.rows[pos.r]?.[pos.c] ?? '#';

/** The word running through `pos` in direction `dir`, if any. */
export function wordAt(p: Puzzle, pos: Pos, dir: Dir): Word | undefined {
  return p.words.find((w) => w.dir === dir && w.cells.some((x) => samePos(x, pos)));
}

/** The word the cursor is on: in its direction, else the other one. */
export function currentWord(p: Puzzle, s: Pick<CwSession, 'sel' | 'dir'>): Word | undefined {
  return wordAt(p, s.sel, s.dir) ?? wordAt(p, s.sel, otherDir(s.dir));
}

/* ---------- fill ---------- */

export const isFull = (p: Puzzle, fill: Fill) => p.cells.every((c) => !!fill[posKey(c)]);

export const isSolved = (p: Puzzle, fill: Fill) =>
  p.cells.every((c) => fill[posKey(c)]?.ch === answerAt(p, c));

/** A letter is in the square and it's not the answer. */
export function isWrong(p: Puzzle, fill: Fill, pos: Pos): boolean {
  const f = fill[posKey(pos)];
  return !!f && f.ch !== answerAt(p, pos);
}

/**
 * What an edit achieved: 'solved' when it completed the puzzle, 'filled'
 * when it filled the last empty square with some letters wrong. Typing over
 * a full grid only celebrates again once it's right.
 */
export function completion(p: Puzzle, before: Fill, after: Fill): 'solved' | 'filled' | null {
  if (isSolved(p, after)) return isSolved(p, before) ? null : 'solved';
  if (isFull(p, after) && !isFull(p, before)) return 'filled';
  return null;
}

/** Keeps only single letters in white squares (saved data may be old or corrupt). */
export function sanitizeFill(p: Puzzle, raw: unknown): Fill {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const out: Record<string, FillCell> = {};
  for (const pos of p.cells) {
    const key = posKey(pos);
    const f = src[key] as Partial<FillCell> | undefined;
    if (typeof f?.ch !== 'string' || !/^[A-Z]$/.test(f.ch)) continue;
    const cell: FillCell = { ch: f.ch };
    if (f.pencil === true) cell.pencil = true;
    if (f.revealed === true) cell.revealed = true;
    out[key] = cell;
  }
  return out;
}

/* ---------- the cursor ---------- */

/** A fresh session on `fill`: the cursor on the first empty square, word by word. */
export function startSession(p: Puzzle, fill: Fill): CwSession {
  const base = { fill, pencil: false, checked: false, fresh: null };
  for (const w of p.words) {
    const empty = w.cells.find((x) => !fill[posKey(x)]);
    if (empty) return { ...base, sel: empty, dir: w.dir };
  }
  const first = p.words[0];
  return { ...base, sel: first?.cells[0] ?? { r: 0, c: 0 }, dir: first?.dir ?? 'A' };
}

/**
 * The square to move to in `word`, starting at index `from`: the next one
 * (the next empty one when skipping filled squares), else any empty square
 * in the word, else none.
 */
export function nextTarget(word: Word, from: number, fill: Fill, skipFilled: boolean): Pos | null {
  for (const cell of word.cells.slice(from)) if (!skipFilled || !fill[posKey(cell)]) return cell;
  for (const cell of word.cells) if (!fill[posKey(cell)]) return cell;
  return null;
}

/** After a letter: on along the word, else to the next word that has a square to fill. */
export function advance(p: Puzzle, s: CwSession, skipFilled: boolean): CwSession {
  const w = currentWord(p, s);
  if (!w) return s;
  const i = indexIn(w, s.sel);
  const inWord = nextTarget(w, i + 1, s.fill, skipFilled);
  if (inWord && indexIn(w, inWord) > i) return { ...s, sel: inWord };
  const wi = p.words.indexOf(w);
  for (let k = 1; k <= p.words.length; k++) {
    const nw = p.words[(wi + k) % p.words.length]!;
    const cell = nextTarget(nw, 0, s.fill, skipFilled);
    if (cell) return { ...s, sel: cell, dir: nw.dir };
  }
  return s;
}

/** Tapping a square selects it; tapping the selected square turns to the other direction. */
export function tapCell(p: Puzzle, s: CwSession, pos: Pos): CwSession {
  if (isBlack(p, pos)) return s;
  let dir = s.dir;
  if (samePos(s.sel, pos)) {
    if (wordAt(p, pos, otherDir(dir))) dir = otherDir(dir);
  } else if (!wordAt(p, pos, dir)) {
    dir = otherDir(dir);
  }
  return { ...s, sel: pos, dir };
}

/** Tapping the clue bar: the other direction, if a word runs that way here. */
export function flipDir(p: Puzzle, s: CwSession): CwSession {
  const o = otherDir(s.dir);
  return wordAt(p, s.sel, o) ? { ...s, dir: o } : s;
}

/** The clue bar's arrows: the previous / next clue, at its first square to fill. */
export function stepClue(p: Puzzle, s: CwSession, d: 1 | -1, skipFilled: boolean): CwSession {
  const len = p.words.length;
  if (!len) return s;
  const w = currentWord(p, s);
  const i = w ? p.words.indexOf(w) : -1;
  const nw = p.words[(((i + d) % len) + len) % len]!;
  return { ...s, sel: nextTarget(nw, 0, s.fill, skipFilled) ?? nw.cells[0]!, dir: nw.dir };
}

/** Picking a clue from the list: its first square. */
export function selectWord(s: CwSession, w: Word): CwSession {
  return { ...s, sel: w.cells[0]!, dir: w.dir };
}

/* ---------- editing ---------- */

function nextFresh(s: CwSession, key: string) {
  return { key, n: (s.fresh?.n ?? 0) + 1 };
}

/** Types one letter in the selected square, then advances. Clears the check marks. */
export function typeLetter(p: Puzzle, s: CwSession, ch: string, skipFilled: boolean): CwSession {
  const letter = ch.toUpperCase();
  if (!/^[A-Z]$/.test(letter) || isBlack(p, s.sel)) return s;
  const key = posKey(s.sel);
  const cell: FillCell = s.pencil ? { ch: letter, pencil: true } : { ch: letter };
  const typed = {
    ...s,
    fill: { ...s.fill, [key]: cell },
    fresh: nextFresh(s, key),
    checked: false,
  };
  return advance(p, typed, skipFilled);
}

function without(fill: Fill, key: string): Fill {
  const next = { ...fill };
  delete next[key];
  return next;
}

/** Backspace: clears the selected square, or steps back in the word and clears that one. */
export function erase(p: Puzzle, s: CwSession): CwSession {
  const key = posKey(s.sel);
  if (s.fill[key]) return { ...s, fill: without(s.fill, key) };
  const w = currentWord(p, s);
  const i = w ? indexIn(w, s.sel) : 0;
  if (!w || i <= 0) return s;
  const prev = w.cells[i - 1]!;
  return { ...s, sel: prev, fill: without(s.fill, posKey(prev)) };
}

/** Fills the selected square (or its whole word) with the answer, then advances. */
export function reveal(
  p: Puzzle,
  s: CwSession,
  what: 'square' | 'word',
  skipFilled: boolean,
): CwSession {
  const cells = what === 'square' ? [s.sel] : (currentWord(p, s)?.cells ?? []);
  const first = cells[0];
  if (!first) return s;
  const fill: Record<string, FillCell> = { ...s.fill };
  for (const c of cells) fill[posKey(c)] = { ch: answerAt(p, c), revealed: true };
  return advance(p, { ...s, fill, fresh: nextFresh(s, posKey(first)) }, skipFilled);
}

export const checkPuzzle = (s: CwSession): CwSession => ({ ...s, checked: true });

/** Clear puzzle: every letter goes; the cursor stays where it is. */
export const clearFill = (s: CwSession): CwSession => ({
  ...s,
  fill: {},
  checked: false,
  fresh: null,
});

/** The crossword keyboard's actions: letters, a swiped word, backspace, and ••• (reveal square). */
export function editForKey(a: KeyAction): CwEdit | null {
  switch (a.type) {
    case 'char':
      return { type: 'letters', letters: a.ch };
    case 'word':
      return { type: 'letters', letters: a.word };
    case 'backspace':
    case 'deleteWord':
      return { type: 'erase' };
    case 'more':
      return { type: 'reveal', what: 'square' };
    default:
      return null;
  }
}

/**
 * Applies a keyboard edit. A solved puzzle is locked until it's cleared, and
 * a swiped word stops typing once the grid is full.
 */
export function applyEdit(p: Puzzle, s: CwSession, e: CwEdit, skipFilled: boolean): CwSession {
  if (isSolved(p, s.fill)) return s;
  switch (e.type) {
    case 'letters': {
      let next = s;
      for (const ch of e.letters.replace(/[^a-z]/gi, '')) {
        next = typeLetter(p, next, ch, skipFilled);
        if (isFull(p, next.fill)) break;
      }
      return next;
    }
    case 'erase':
      return erase(p, s);
    case 'reveal':
      return reveal(p, s, e.what, skipFilled);
  }
}
