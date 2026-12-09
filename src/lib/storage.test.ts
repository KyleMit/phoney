import { describe, expect, it } from 'vitest';
import { clearAllPhoneyData, createStore } from './storage';

describe('createStore', () => {
  it('returns defaults when nothing is stored', () => {
    const s = createStore('t1', { version: 1, defaults: { a: 1 } });
    expect(s.get()).toEqual({ a: 1 });
  });

  it('round-trips values', () => {
    const s = createStore('t2', { version: 1, defaults: { a: 1 } });
    s.set({ a: 5 });
    expect(s.get()).toEqual({ a: 5 });
  });

  it('never hands out the defaults object itself', () => {
    const defaults = { list: [1] };
    const s = createStore('t3', { version: 1, defaults });
    s.get().list.push(2);
    expect(defaults.list).toEqual([1]);
  });

  it('ignores values from another version', () => {
    createStore('t4', { version: 1, defaults: { a: 1 } }).set({ a: 9 });
    expect(createStore('t4', { version: 2, defaults: { a: 1 } }).get()).toEqual({ a: 1 });
  });

  it('ignores corrupt JSON and values that fail validation', () => {
    localStorage.setItem('phoney:t5', '{not json');
    const s = createStore('t5', { version: 1, defaults: [1, 2] });
    expect(s.get()).toEqual([1, 2]);
    const v = createStore<number[]>('t6', {
      version: 1,
      defaults: [],
      validate: (x) => Array.isArray(x) && x.every((n) => typeof n === 'number'),
    });
    localStorage.setItem('phoney:t6', JSON.stringify({ v: 1, d: ['x'] }));
    expect(v.get()).toEqual([]);
  });

  it('fills in new default fields for objects', () => {
    localStorage.setItem('phoney:t7', JSON.stringify({ v: 1, d: { a: 2 } }));
    const s = createStore('t7', { version: 1, defaults: { a: 1, b: true } });
    expect(s.get()).toEqual({ a: 2, b: true });
  });

  it('clearAllPhoneyData only removes phoney keys', () => {
    createStore('t8', { version: 1, defaults: 0 }).set(3);
    localStorage.setItem('other', 'keep');
    clearAllPhoneyData();
    expect(localStorage.getItem('phoney:t8')).toBeNull();
    expect(localStorage.getItem('other')).toBe('keep');
  });
});
