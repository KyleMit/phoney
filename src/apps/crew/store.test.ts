import { describe, expect, it } from 'vitest';
import { isAddedList, isIdList, isMineMap, isSectionsOpen, isSentMap, sentStore } from './store';
import type { Message } from './types';

const msg = (id: string): Message => ({ id, who: 'me', text: 'hi', time: '9:00 AM' });

describe('saved data checks', () => {
  it('accept good data', () => {
    expect(
      isSentMap({ general: [msg('a'), { ...msg('b'), who: 'bear', reacts: { '👍': 1 } }] }),
    ).toBe(true);
    expect(isMineMap({ 'general:1': ['❤️'] })).toBe(true);
    expect(isAddedList([{ id: 'toy-box', created: '1:00 PM' }])).toBe(true);
    expect(isIdList(['general'])).toBe(true);
    expect(isSectionsOpen({ dms: false })).toBe(true);
  });

  it('reject corrupt data', () => {
    expect(isSentMap({ general: [{ id: 'a' }] })).toBe(false);
    expect(isSentMap({ general: [{ ...msg('a'), who: 'wolf' }] })).toBe(false);
    expect(isSentMap({ general: [{ ...msg('a'), reacts: { '👍': 'x' } }] })).toBe(false);
    expect(isSentMap([])).toBe(false);
    expect(isMineMap({ a: [1] })).toBe(false);
    expect(isAddedList([{ id: 'Toy Box', created: '1:00 PM' }])).toBe(false);
    expect(isAddedList([{ id: '', created: '1:00 PM' }])).toBe(false);
    expect(isIdList([1])).toBe(false);
    expect(isSectionsOpen({ dms: 'no' })).toBe(false);
  });

  it('fall back to the defaults', () => {
    localStorage.setItem('phoney:crew.sent', JSON.stringify({ v: 1, d: { general: 'x' } }));
    expect(sentStore.get()).toEqual({});
    localStorage.setItem('phoney:crew.sent', JSON.stringify({ v: 2, d: { general: [] } }));
    expect(sentStore.get()).toEqual({});
  });
});
