import { describe, expect, it } from 'vitest';
import { seedThreads } from './data/chats';
import { DEFAULT_MENU } from './data/list';
import { threadsReducer } from './threads';
import {
  isMenu,
  isMessage,
  isMuted,
  isMutedNow,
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
    const base = { id: 2, from: 'me', who: null, at: 1_000, reacts: {} };
    expect(isMessage({ id: 1, type: 'date', text: 'TUE' })).toBe(true);
    expect(isMessage({ ...base, type: 'text', text: 'hi' })).toBe(true);
    expect(isMessage({ ...base, type: 'voice', dur: 3 })).toBe(true);
    expect(isMessage({ ...base, type: 'gif', emoji: '🎉', anim: 'none', bg: '' })).toBe(true);
    expect(isMessage({ ...base, type: 'voice', dur: 0 })).toBe(false);
    expect(isMessage({ ...base, type: 'text' })).toBe(false);
    expect(isMessage({ ...base, type: 'video', text: 'x' })).toBe(false);
    expect(isMessage({ ...base, who: 'stranger', type: 'text', text: 'x' })).toBe(false);
    expect(isMessage({ ...base, from: 'you', type: 'text', text: 'x' })).toBe(false);
    expect(isMessage({ ...base, type: 'text', text: 'x', reacts: { nobody: '👍' } })).toBe(false);
    expect(
      isMessage({
        ...base,
        type: 'text',
        text: '🎉',
        scale: 3.5,
        effect: 'confetti',
        replyTo: 1,
        vanishing: true,
      }),
    ).toBe(true);
    expect(isMessage({ ...base, type: 'text', text: 'x', scale: 4 })).toBe(false);
    expect(isMessage({ ...base, type: 'text', text: 'x', replyTo: 2 })).toBe(false);
    expect(isMessage({ ...base, type: 'dice', value: 6 })).toBe(true);
    expect(isMessage({ ...base, type: 'dice', value: 2.5 })).toBe(false);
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
    expect(isMuted({ mom: 'forever', dad: 100 })).toBe(true);
    expect(isMuted({ me: 'forever' })).toBe(false);
    expect(isMuted({ mom: true })).toBe(false);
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
    save('chatter.threads', { dad }, 2);
    const s = threadsStore.get();
    expect(s.dad.theme).toBe('berry');
    expect(s.mom).toEqual(seedThreads().mom);
  });

  it('migrates old conversations without replacing messages, reactions or customizations', () => {
    const lastAt = new Date(2026, 11, 10, 11, 2).getTime();
    const meta = {
      theme: 'mint',
      quick: '🌿',
      time: '11:02 AM',
      ts: lastAt,
      unread: true,
      pinned: false,
    };
    const msgs = [
      { id: 1, type: 'date', text: 'TUE AT 5:12 PM' },
      { id: 2, type: 'text', from: 'me', who: null, react: '💜', text: 'Keep this' },
      { id: 3, type: 'voice', from: 'them', who: null, react: '🎉', dur: 6 },
      { id: 8, type: 'photo', from: 'me', who: null, react: '', emoji: '☀️', emoji2: '', bg: '' },
    ];
    save('chatter.threads', { dad: { ...meta, msgs }, bear: { theme: 'bad' } });
    const { dad, bear } = threadsStore.get();
    expect(dad).toMatchObject({
      ...meta,
      archived: false,
      vanish: false,
      deliveredId: 8,
      seenId: 8,
    });
    expect(dad.msgs).toEqual([
      msgs[0],
      {
        id: 2,
        type: 'text',
        from: 'me',
        who: null,
        reacts: { me: '💜' },
        text: 'Keep this',
        at: new Date(2026, 11, 8, 17, 12).getTime(),
      },
      {
        id: 3,
        type: 'voice',
        from: 'them',
        who: null,
        reacts: { me: '🎉' },
        dur: 6,
        at: new Date(2026, 11, 8, 17, 13).getTime(),
      },
      {
        id: 8,
        type: 'photo',
        from: 'me',
        who: null,
        reacts: {},
        emoji: '☀️',
        emoji2: '',
        bg: '',
        at: lastAt,
      },
    ]);
    expect(bear).toEqual(seedThreads().bear);
    expect(JSON.parse(localStorage.getItem(threadsStore.key)!)).toEqual({ v: 2, d: { dad } });
  });

  it("keeps a known seed reaction's author and allows unknown group reactions to be cleared", () => {
    const { mom, family } = seedThreads();
    save('chatter.threads', {
      mom: {
        ...mom,
        msgs: [
          {
            id: 3,
            type: 'text',
            from: 'me',
            who: null,
            react: '💜',
            text: 'Yes!! We went down the big slide',
          },
        ],
      },
      family: {
        ...family,
        msgs: [{ id: 8, type: 'text', from: 'me', who: null, react: '👍', text: 'See you soon' }],
      },
    });
    const migrated = threadsStore.get();
    expect(migrated.mom.msgs[0]).toMatchObject({ reacts: { mom: '💜' } });
    expect(migrated.family.msgs[0]).toMatchObject({ reacts: { me: '👍' } });
    const toggled = threadsReducer(migrated, { type: 'react', chat: 'family', id: 8, emoji: '👍' });
    expect(toggled.family.msgs[0]).toMatchObject({ reacts: {} });
  });

  it('migrates active old mutes and checks expiry against the current time', () => {
    save('chatter.muted', { mom: true, dad: false, me: true });
    const muted = mutedStore.get();
    expect(muted).toEqual({ mom: 'forever' });
    expect(isMutedNow(muted, 'mom', 100)).toBe(true);
    expect(isMutedNow({ dad: 100 }, 'dad', 99)).toBe(true);
    expect(isMutedNow({ dad: 100 }, 'dad', 100)).toBe(false);
  });

  it('falls back to defaults for corrupt or unknown old versions', () => {
    save('chatter.threads', { dad: { theme: 'classic' } });
    expect(threadsStore.get()).toEqual(seedThreads());
    save('chatter.threads', seedThreads(), 0);
    expect(threadsStore.get()).toEqual(seedThreads());
    localStorage.setItem('phoney:chatter.muted', '{oops');
    expect(mutedStore.get()).toEqual({});
  });
});
