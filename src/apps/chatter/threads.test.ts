import { describe, expect, it } from 'vitest';
import { seedThreads } from './data/chats';
import { textMsg, voiceMsg, type ChatMsg } from './model';
import { MAX_MESSAGES, lastIds, nextId, threadsReducer as reduce } from './threads';

const at = new Date(2026, 11, 9, 15, 4);

describe('threadsReducer', () => {
  it('marks a chat read, keeping identity when nothing changes', () => {
    const s = seedThreads();
    const read = reduce(s, { type: 'read', chat: 'mom' });
    expect(read.mom.unread).toBe(false);
    expect(read.dad).toBe(s.dad);
    expect(reduce(read, { type: 'read', chat: 'mom' })).toBe(read);
  });

  it('adds a message with the next id and bumps the chat to now', () => {
    const s = seedThreads();
    const n = s.dad.msgs.length;
    const next = reduce(s, {
      type: 'add',
      chat: 'dad',
      msg: textMsg('me', 'hi'),
      at,
      viewing: true,
    });
    expect(next.dad.msgs).toHaveLength(n + 1);
    expect(next.dad.msgs.at(-1)).toMatchObject({
      id: n + 1,
      from: 'me',
      text: 'hi',
      at: at.getTime(),
    });
    expect(next.dad.time).toBe('3:04 PM');
    expect(next.dad.ts).toBe(at.getTime());
    expect(next.mom).toBe(s.mom);
    expect(next.dad.msgs[0]).toBe(s.dad.msgs[0]);
  });

  it('marks their message unread unless the chat is on screen', () => {
    const s = seedThreads();
    const add = (viewing: boolean) =>
      reduce(s, { type: 'add', chat: 'bear', msg: textMsg('them', 'Grr'), at, viewing });
    expect(add(false).bear.unread).toBe(true);
    expect(add(true).bear.unread).toBe(false);
    const mine = reduce(add(false), {
      type: 'add',
      chat: 'bear',
      msg: textMsg('me', 'hi'),
      at,
      viewing: false,
    });
    expect(mine.bear.unread).toBe(false);
  });

  it(`keeps only the last ${MAX_MESSAGES} messages, with ids still increasing`, () => {
    let s = seedThreads();
    for (let i = 0; i < MAX_MESSAGES + 5; i++) {
      s = reduce(s, { type: 'add', chat: 'kitty', msg: voiceMsg('me', 2), at, viewing: true });
    }
    const ids = s.kitty.msgs.map((m) => m.id);
    expect(ids).toHaveLength(MAX_MESSAGES);
    expect(ids.at(-1)).toBe(MAX_MESSAGES + 5 + 3);
    expect(ids.every((id, i) => i === 0 || id > ids[i - 1]!)).toBe(true);
  });

  it('toggles a reaction on one message', () => {
    const s = seedThreads();
    const on = reduce(s, { type: 'react', chat: 'mom', id: 3, emoji: '❤️' });
    expect((on.mom.msgs[2] as ChatMsg).reacts).toEqual({ mom: '💜', me: '❤️' });
    const off = reduce(on, { type: 'react', chat: 'mom', id: 3, emoji: '❤️' });
    expect((off.mom.msgs[2] as ChatMsg).reacts).toEqual({ mom: '💜' });
    // Date lines can't be reacted to.
    expect(reduce(s, { type: 'react', chat: 'mom', id: 1, emoji: '❤️' })).toBe(s);
  });

  it('reacts to my latest message', () => {
    const s = seedThreads();
    const next = reduce(s, { type: 'reactLast', chat: 'dad', emoji: '🥰' });
    expect((next.dad.msgs.at(-1) as ChatMsg).reacts).toEqual({ dad: '🥰' });
    // No message of mine: nothing changes.
    expect(reduce(s, { type: 'reactLast', chat: 'bear', emoji: '🥰' })).toBe(s);
  });

  it('sets the theme and quick reaction', () => {
    const s = reduce(seedThreads(), {
      type: 'set',
      chat: 'mom',
      patch: { theme: 'mint', quick: '🌈' },
    });
    expect(s.mom).toMatchObject({ theme: 'mint', quick: '🌈' });
  });
});

describe('nextId / lastIds', () => {
  it('numbers after the newest message', () => {
    const s = seedThreads();
    expect(nextId([])).toBe(1);
    expect(nextId(s.mom.msgs)).toBe(8);
    expect(lastIds(s)).toMatchObject({ mom: 7, bear: 2, puppy: 3 });
  });
});
