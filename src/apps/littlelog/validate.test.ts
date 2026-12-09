import { describe, expect, it } from 'vitest';
import {
  isEntry,
  isFlags,
  isIdList,
  isIdLists,
  isKidId,
  isLogBook,
  isNursing,
  isTimers,
} from './validate';
import { kidStore, logStore, milestoneStore, timerStore } from './store';

const save = (key: string, d: unknown, v = 1) =>
  localStorage.setItem(`phoney:${key}`, JSON.stringify({ v, d }));

describe('validators', () => {
  it('kid ids', () => {
    expect(isKidId('teddy')).toBe(true);
    expect(isKidId('bob')).toBe(false);
    expect(isKidId(1)).toBe(false);
  });

  it('log entries and books', () => {
    const e = { kind: 'bath', at: 5, detail: '15m' };
    expect(isEntry(e)).toBe(true);
    expect(isEntry({ ...e, kind: 'nap' })).toBe(false);
    expect(isEntry({ ...e, at: '5' })).toBe(false);
    expect(isEntry({ ...e, at: Infinity })).toBe(false);
    expect(isLogBook({ baby: [e], dolly: [] })).toBe(true);
    expect(isLogBook({ baby: [e, null] })).toBe(false);
    expect(isLogBook([])).toBe(false);
  });

  it('timers', () => {
    expect(isNursing({ L: 0, R: 1000, run: null })).toBe(true);
    expect(isNursing({ L: 0, R: 0, run: { side: 'L', since: 9 } })).toBe(true);
    expect(isNursing({ L: 0, R: 0, run: { side: 'X', since: 9 } })).toBe(false);
    expect(isTimers({ sleep: { baby: 1 }, nursing: null, bath: 2 })).toBe(true);
    expect(isTimers({})).toBe(true); // missing fields come from the defaults
    expect(isTimers({ sleep: { baby: 'soon' } })).toBe(false);
    expect(isTimers({ bath: 'now' })).toBe(false);
    expect(isTimers(null)).toBe(false);
  });

  it('flags and id lists', () => {
    expect(isFlags({ bottle: true })).toBe(true);
    expect(isFlags({ bottle: 'yes' })).toBe(false);
    expect(isIdList(['a'])).toBe(true);
    expect(isIdList(['a', 1])).toBe(false);
    expect(isIdLists({ baby: ['smile'] })).toBe(true);
    expect(isIdLists({ baby: 'smile' })).toBe(false);
  });
});

describe('stores fall back to defaults', () => {
  it('for corrupt or old data', () => {
    save('littlelog.kid', 'nobody');
    save('littlelog.logs', { baby: [{ kind: 'sleep' }] });
    save('littlelog.timers', { sleep: [], bath: 'x' });
    save('littlelog.milestones', { baby: ['smile'] }, 0);
    expect(kidStore.get()).toBe('baby');
    expect(logStore.get()).toEqual({ baby: [], dolly: [], teddy: [] });
    expect(timerStore.get()).toEqual({ sleep: {}, nursing: null, bath: null });
    expect(milestoneStore.get().teddy).toEqual(['smile', 'head', 'roll', 'sit', 'wave']);
  });

  it('and fill in children missing from saved data', () => {
    save('littlelog.logs', { baby: [{ kind: 'bath', at: 1, detail: '5m 0s' }] });
    expect(logStore.get()).toEqual({
      baby: [{ kind: 'bath', at: 1, detail: '5m 0s' }],
      dolly: [],
      teddy: [],
    });
  });
});
