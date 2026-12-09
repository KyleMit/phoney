import { describe, expect, it } from 'vitest';
import { crosswordStore, hiveStore, loadCrossword, saveCrossword, settingsStore } from './store';

const put = (key: string, d: unknown, v = 1) =>
  localStorage.setItem(`phoney:${key}`, JSON.stringify({ v, d }));

describe('crossword progress', () => {
  it('saves per puzzle and loads it back', () => {
    saveCrossword('mini', { fill: { '0,0': { ch: 'C' } }, secs: 12 });
    saveCrossword('big', { fill: {}, secs: 3 });
    expect(loadCrossword('mini')).toEqual({ fill: { '0,0': { ch: 'C' } }, secs: 12 });
    expect(loadCrossword('big')).toEqual({ fill: {}, secs: 3 });
  });

  it('starts empty, and drops letters that do not fit the grid', () => {
    expect(loadCrossword('big')).toEqual({ fill: {}, secs: 0 });
    put('puzzles.crosswords', {
      big: { fill: { '1,1': { ch: 'Q' }, '0,0': { ch: 'H' } }, secs: 4.7 },
    });
    expect(loadCrossword('big')).toEqual({ fill: { '0,0': { ch: 'H' } }, secs: 4 });
  });

  it('ignores old or corrupt data', () => {
    put('puzzles.crosswords', { big: { fill: 'HELLO', secs: 1 } });
    expect(crosswordStore.get()).toEqual({});
    put('puzzles.crosswords', { big: { fill: {}, secs: -1 } });
    expect(crosswordStore.get()).toEqual({});
    put('puzzles.crosswords', { big: { fill: {}, secs: 1 } }, 0);
    expect(crosswordStore.get()).toEqual({});
  });
});

describe('settings and hive words', () => {
  it('fall back to defaults when corrupt', () => {
    put('puzzles.settings', { showTimer: 'no' });
    expect(settingsStore.get()).toEqual({ showTimer: true, skipFilled: true });
    put('puzzles.settings', { showTimer: false });
    expect(settingsStore.get()).toEqual({ showTimer: false, skipFilled: true });
    put('puzzles.hive', ['PLAY', 7]);
    expect(hiveStore.get()).toEqual([]);
    put('puzzles.hive', ['PLAY', 'EAT']);
    expect(hiveStore.get()).toEqual(['PLAY', 'EAT']);
  });
});
