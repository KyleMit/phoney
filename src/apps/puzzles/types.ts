/* ---------- navigation ---------- */

export type Tab = 'games' | 'friends' | 'me';

/** The two crosswords, by data id. */
export type PuzzleId = 'big' | 'mini';

/** A game that can be opened from the Games tab. */
export type Game = PuzzleId | 'match' | 'hive';

/** What fills the app: the home tabs, or one game. */
export type View = 'home' | Game;

/* ---------- crossword ---------- */

/** Across or Down. */
export type Dir = 'A' | 'D';

/** A crossword as written in data: answer rows (`#` = black square) and clues by number. */
export interface PuzzleDef {
  title: string;
  rows: readonly string[];
  clues: Readonly<Record<Dir, Readonly<Record<number, string>>>>;
}

/** A square on the grid. */
export interface Pos {
  r: number;
  c: number;
}

export interface Word {
  dir: Dir;
  num: number;
  cells: readonly Pos[];
  clue: string;
}

/** A crossword with its numbering and words worked out (see buildPuzzle). */
export interface Puzzle {
  id: PuzzleId;
  title: string;
  /** Grid size (n × n). */
  n: number;
  rows: readonly string[];
  /** Clue number of each numbered square, by cellKey. */
  nums: Readonly<Record<string, number>>;
  /** Across words by number, then Down words by number. */
  words: readonly Word[];
  /** Every white square, row by row. */
  cells: readonly Pos[];
}

/** A letter in a square. */
export interface FillCell {
  ch: string;
  /** Typed with the pencil (shown grey). */
  pencil?: boolean;
  /** Filled in by Reveal (shown blue). */
  revealed?: boolean;
}

/** The letters on the grid, by cellKey ("r,c"). */
export type Fill = Readonly<Record<string, FillCell>>;

/** A crossword's saved progress. */
export interface SavedCrossword {
  fill: Fill;
  /** Seconds spent solving so far. */
  secs: number;
}

export type SavedCrosswords = Partial<Record<PuzzleId, SavedCrossword>>;

export interface CrosswordSettings {
  showTimer: boolean;
  skipFilled: boolean;
}

/* ---------- celebrations ---------- */

/** One falling confetti emoji: left %, font size px, duration s, delay s. */
export interface ConfettiPiece {
  x: number;
  s: number;
  d: string;
  dl: string;
  e: string;
}

/** The text of the win card. */
export interface WinCard {
  e: string;
  title: string;
  sub: string;
  primary: string;
  secondary: string;
}
