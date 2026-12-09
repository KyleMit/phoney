import { describe, expect, it } from 'vitest';
import { seedThreads } from './data/chats';
import { DEFAULT_MENU } from './data/list';
import {
  isMenu,
  isMessage,
  isMuted,
  isThread,
  isThreads,
  menuStore,
  mutedStore,
  threadsStore,
} from './store';

const save = (key: string, d: unknown, v = 1) =>
  localStorage.setItem(`phoney:${key}`, JSON.stringify({ v, d }));

describe('validators', () => {
  it('accept the seed data', () => {
    expect(isThreads(seedThreads())).toBe(true);
  });

  it('check each kind of message', () => {
    const base = { id: 1, from: 'me', who: null, react: '' };
    expect(isMessage({ id: 1, type: 'date', text: 'TUE' })).toBe(true);
    expect(isMessage({ ...base, type: 'text', text: 'hi' })).toBe(true);
    expect(isMessage({ ...base, type: 'voice', dur: 3 })).toBe(true);
    expect(isMessage({ ...base, type: 'gif', emoji: '🎉', anim: 'none', bg: '' })).toBe(true);
    expect(isMessage({ ...base, type: 'voice', dur: 0 })).toBe(false);
    expect(isMessage({ ...base, type: 'text' })).toBe(false);
    expect(isMessage({ ...base, type: 'video', text: 'x' })).toBe(false);
    expect(isMessage({ ...base, who: 'stranger', type: 'text', text: 'x' })).toBe(false);
    expect(isMessage({ ...base, from: 'you', type: 'text', text: 'x' })).toBe(false);
  });

  it('reject threads with unknown themes or out-of-order ids', () => {
    const t = seedThreads().dad;
    expect(isThread(t)).toBe(true);
    expect(isThread({ ...t, theme: 'neon' })).toBe(false);
    expect(isThread({ ...t, msgs: [...t.msgs].reverse() })).toBe(false);
    expect(isThread({ ...t, unread: 'yes' })).toBe(false);
  });

  it('reject unknown chats', () => {
    expect(isThreads({ stranger: seedThreads().dad })).toBe(false);
    expect(isThreads([])).toBe(false);
  });

  it('check muted and menu shapes', () => {
    expect(isMuted({ mom: true })).toBe(true);
    expect(isMuted({ me: true })).toBe(false);
    expect(isMuted({ mom: 1 })).toBe(false);
    expect(isMenu(DEFAULT_MENU)).toBe(true);
    expect(isMenu({ active: 'on' })).toBe(false);
  });
});

describe('stores', () => {
  it('start from the seed', () => {
    expect(threadsStore.get()).toEqual(seedThreads());
    expect(mutedStore.get()).toEqual({});
    expect(menuStore.get()).toEqual(DEFAULT_MENU);
  });

  it('keep saved chats and fill in the rest from the seed', () => {
    const dad = { ...seedThreads().dad, theme: 'berry' };
    save('chatter.threads', { dad });
    const s = threadsStore.get();
    expect(s.dad.theme).toBe('berry');
    expect(s.mom).toEqual(seedThreads().mom);
  });

  it('fall back to defaults for corrupt or old data', () => {
    save('chatter.threads', { dad: { theme: 'classic' } });
    expect(threadsStore.get()).toEqual(seedThreads());
    save('chatter.threads', seedThreads(), 0);
    expect(threadsStore.get()).toEqual(seedThreads());
    localStorage.setItem('phoney:chatter.muted', '{oops');
    expect(mutedStore.get()).toEqual({});
  });
});
