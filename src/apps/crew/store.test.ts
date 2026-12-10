import { describe, expect, it, vi } from 'vitest';
import { GIFS } from '@/shell/keyboard/data/emoji';
import { ATTACHMENTS } from './data/attachments';
import {
  activityStore,
  doneStore,
  recentStore,
  savedStore,
  statusStore,
  isAddedList,
  isIdList,
  isMineMap,
  isMessage,
  isSectionsOpen,
  isSentMap,
  sentStore,
  unreadStore,
} from './store';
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

it('stamps legacy messages once without breaking v1 storage', () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
  localStorage.setItem(
    sentStore.key,
    JSON.stringify({
      v: 1,
      d: { general: [msg('old'), { ...msg('new'), at: 900_000 }] },
    }),
  );

  const expected = {
    general: [
      { ...msg('old'), at: 1_000_000 },
      { ...msg('new'), at: 900_000 },
    ],
  };
  expect(sentStore.get()).toEqual(expected);
  expect(JSON.parse(localStorage.getItem(sentStore.key)!)).toEqual({ v: 1, d: expected });
  now.mockReturnValue(2_000_000);
  expect(sentStore.get()).toEqual(expected);
});

it('only seeds unreads when there is no stored count map', () => {
  expect(unreadStore.get()).toEqual({ 'art-club': 2, snacks: 1, 'dm-bunny': 1 });
  unreadStore.set({ snacks: 1 });
  expect(unreadStore.get()).toEqual({ snacks: 1 });
  unreadStore.set({});
  expect(unreadStore.get()).toEqual({});
});

it('loads the new Crew preference and shortcut stores independently', () => {
  expect(savedStore.get()).toEqual(['show-and-tell:1', 'outside-time:2']);
  expect(recentStore.get()).toEqual(['general', 'art-club', 'snacks']);
  savedStore.set([]);
  doneStore.set(['cleanup']);
  recentStore.set(['dm-bear']);
  statusStore.set('😴');
  expect(savedStore.get()).toEqual([]);
  expect(doneStore.get()).toEqual(['cleanup']);
  expect(recentStore.get()).toEqual(['dm-bear']);
  expect(statusStore.get()).toBe('😴');
});

it('keeps recorded activity and ignores corrupted activity envelopes', () => {
  const [item] = activityStore.get();
  expect(item).toMatchObject({ chan: 'snacks', msg: 'snacks:1', kind: 'post' });
  activityStore.set([{ ...item!, seen: false }]);
  expect(activityStore.get()).toEqual([{ ...item!, seen: false }]);
  localStorage.setItem(
    activityStore.key,
    JSON.stringify({ v: 1, d: [{ ...item, who: 'unknown' }] }),
  );
  expect(activityStore.get()).toHaveLength(2);
});

it('loads all bundled attachment and keyboard card styles with legacy message text', () => {
  const message = msg('a');
  expect(isMessage(message)).toBe(true);
  for (const card of ATTACHMENTS.flatMap((attachment) => attachment.cards)) {
    expect(isMessage({ ...message, card })).toBe(true);
  }
  for (const sticker of GIFS) {
    expect(isMessage({ ...message, text: '', sticker })).toBe(true);
  }
  expect(isMessage({ ...message, text: '', sticker: { emoji: '🦖' } })).toBe(true);
});

it('keeps persisted artwork offline by rejecting nonlocal style values', () => {
  const message = msg('a');
  const card = ATTACHMENTS[0]!.cards[0]!;
  expect(isMessage({ ...message, card: { ...card, bg: 'url(https://example.test/art)' } })).toBe(
    false,
  );
  expect(
    isMessage({ ...message, sticker: { emoji: '🦖', bg: 'url(https://example.test/art)' } }),
  ).toBe(false);
  expect(isMessage({ ...message, sticker: { emoji: '🦖', anim: 'other 2s infinite' } })).toBe(
    false,
  );
});
