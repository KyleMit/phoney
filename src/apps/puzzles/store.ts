/** Puzzles' saved state: crossword progress, crossword settings, Letter Hive words. */
import { createStore } from '@/lib/storage';
import { PUZZLES, sanitizeFill } from './crossword';
import type { CrosswordSettings, PuzzleId, SavedCrossword, SavedCrosswords } from './types';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function isSavedCrossword(v: unknown): v is SavedCrossword {
  return (
    isObject(v) &&
    isObject(v.fill) &&
    typeof v.secs === 'number' &&
    Number.isFinite(v.secs) &&
    v.secs >= 0
  );
}

export function isSavedCrosswords(v: unknown): v is SavedCrosswords {
  return isObject(v) && Object.values(v).every(isSavedCrossword);
}

/** Letters (and pencil/reveal marks) and solve time, per crossword. */
export const crosswordStore = createStore<SavedCrosswords>('puzzles.crosswords', {
  version: 1,
  defaults: {},
  validate: isSavedCrosswords,
});

/** A crossword's saved progress, with anything that doesn't fit the grid dropped. */
export function loadCrossword(id: PuzzleId): SavedCrossword {
  const saved = crosswordStore.get()[id];
  if (!saved) return { fill: {}, secs: 0 };
  return { fill: sanitizeFill(PUZZLES[id], saved.fill), secs: Math.floor(saved.secs) };
}

export function saveCrossword(id: PuzzleId, progress: SavedCrossword): void {
  crosswordStore.set({ ...crosswordStore.get(), [id]: progress });
}

export const settingsStore = createStore<CrosswordSettings>('puzzles.settings', {
  version: 1,
  defaults: { showTimer: true, skipFilled: true },
  validate: (v) =>
    isObject(v) &&
    (v.showTimer === undefined || typeof v.showTimer === 'boolean') &&
    (v.skipFilled === undefined || typeof v.skipFilled === 'boolean'),
});

/** Letter Hive words found so far, in the order they were found. */
export const hiveStore = createStore<string[]>('puzzles.hive', {
  version: 1,
  defaults: [],
  validate: (v) => Array.isArray(v) && v.every((w) => typeof w === 'string' && /^[A-Z]+$/.test(w)),
});
