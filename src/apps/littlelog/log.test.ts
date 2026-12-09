import { describe, expect, it } from 'vitest';
import { TILE_ROWS } from './data/home';
import {
  addEntry,
  ago,
  bottleDetail,
  lastLogged,
  latest,
  MAX_ENTRIES,
  manualSleepDetail,
  milestonesDone,
  resumeScreen,
  tileLines,
  toggleId,
} from './log';
import { NO_NURSING } from './timing';
import type { LogBook, LogEntry, TileDef } from './types';

const NOW = 1_700_000_000_000;
const MIN = 60_000;
const empty = (): LogBook => ({ baby: [], dolly: [], teddy: [] });
const entry = (over: Partial<LogEntry>): LogEntry => ({
  kind: 'diaper',
  at: NOW,
  detail: 'Pee',
  ...over,
});
const tile = (kind: string): TileDef => TILE_ROWS.flat().find((t) => t.kind === kind)!;

describe('the log book', () => {
  it('adds newest first, per child', () => {
    let b = addEntry(empty(), 'baby', entry({ detail: 'Pee' }));
    b = addEntry(b, 'baby', entry({ detail: 'Poo' }));
    b = addEntry(b, 'teddy', entry({ kind: 'bath', detail: '5m 0s' }));
    expect(b.baby.map((e) => e.detail)).toEqual(['Poo', 'Pee']);
    expect(b.teddy).toHaveLength(1);
    expect(b.dolly).toEqual([]);
  });

  it(`keeps the newest ${MAX_ENTRIES} per child`, () => {
    let b = empty();
    for (let i = 0; i < MAX_ENTRIES + 5; i++) b = addEntry(b, 'dolly', entry({ at: i }));
    expect(b.dolly).toHaveLength(MAX_ENTRIES);
    expect(b.dolly[0]!.at).toBe(MAX_ENTRIES + 4);
    expect(b.dolly.at(-1)!.at).toBe(5);
  });

  it('finds the latest entry of a kind', () => {
    const list = [entry({ kind: 'bath', at: 3 }), entry({ at: 2 }), entry({ kind: 'bath', at: 1 })];
    expect(latest(list, 'bath')!.at).toBe(3);
    expect(latest(list, 'sleep')).toBeUndefined();
  });
});

describe('ago', () => {
  it.each([
    [0, 'Just now'],
    [59_999, 'Just now'],
    [-5000, 'Just now'],
    [MIN, '1 min ago'],
    [59 * MIN, '59 min ago'],
    [60 * MIN, '1 hour ago'],
    [23 * 60 * MIN, '23 hours ago'],
    [24 * 60 * MIN, '1 day ago'],
    [3 * 24 * 60 * MIN, '3 days ago'],
  ])('%i ms ago reads "%s"', (ms, label) => {
    expect(ago(NOW - ms, NOW)).toBe(label);
  });
});

describe('home tiles', () => {
  it('show the pretend history until something is logged', () => {
    expect(lastLogged([], 'sleep', NOW)).toEqual(['3 days ago', '1h 15m']);
    expect(tileLines(tile('sleep'), [], 0, NOW)).toEqual(['3 days ago  •  1h 15m', '']);
    expect(tileLines(tile('nursing'), [], 0, NOW)).toEqual(['77 days ago', '(L) 5m, (R) 5m']);
  });

  it('show the latest entry and how long ago it was', () => {
    const list = [entry({ kind: 'bottle', at: NOW - 5 * MIN, detail: '6oz' })];
    expect(tileLines(tile('bottle'), list, 0, NOW)).toEqual(['5 min ago', '6oz']);
    expect(tileLines(tile('diaper'), [entry({})], 0, NOW)).toEqual(['Just now  •  Pee', '']);
  });

  it('count milestones', () => {
    expect(tileLines(tile('milestones'), [], 4, NOW)).toEqual(['4 of 9 done ⭐', '']);
  });
});

describe('saved details', () => {
  it('a manual sleep needs both times', () => {
    expect(manualSleepDetail({ start: { h: 13, m: 0 }, end: null })).toBeNull();
    expect(manualSleepDetail({ start: { h: 13, m: 0 }, end: { h: 13, m: 45 } })).toBe('0h 45m');
    expect(manualSleepDetail({ start: { h: 22, m: 0 }, end: { h: 6, m: 30 } })).toBe('8h 30m');
  });

  it('a bottle is in ounces', () => {
    expect(bottleDetail(4)).toBe('4oz');
  });
});

describe('resumeScreen', () => {
  it('reopens a nursing or bath page whose timer was left on, nothing else', () => {
    expect(resumeScreen({ sleep: { baby: NOW }, nursing: null, bath: null })).toBeNull();
    expect(resumeScreen({ sleep: {}, nursing: NO_NURSING, bath: null })).toBe('nursing');
    expect(resumeScreen({ sleep: {}, nursing: null, bath: NOW })).toBe('bath');
  });
});

describe('milestones and checklists', () => {
  it('counts only known milestones', () => {
    expect(milestonesDone(undefined)).toBe(0);
    expect(milestonesDone(['smile', 'clap', 'gone-from-data'])).toBe(2);
  });

  it('toggles ids in and out', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });
});
