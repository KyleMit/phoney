import { describe, expect, it } from 'vitest';
import type { ChatterCall } from './calls';
import { seedThreads } from './data/chats';
import { PEOPLE } from './data/people';
import { PEOPLE_LIST, chatOrder, matchRecipients } from './search';

describe('chatOrder', () => {
  it('lists pinned chats first, then newest first', () => {
    expect(chatOrder(seedThreads(), '')).toEqual([
      'mom',
      'dad',
      'grandma',
      'playgroup',
      'family',
      'auntie',
      'grandpa',
      'bunny',
      'bear',
      'puppy',
      'kitty',
    ]);
  });

  it('moves a chat with a new message up (below the pinned ones)', () => {
    const s = seedThreads();
    s.kitty = { ...s.kitty, ts: Date.now() };
    expect(chatOrder(s, '').slice(0, 3)).toEqual(['mom', 'dad', 'kitty']);
  });

  it('sorts new calls inside each archive view while preserving pins and the search filter', () => {
    const threads = seedThreads();
    threads.kitty = { ...threads.kitty, archived: true };
    threads.grandpa = { ...threads.grandpa, archived: true };
    const call = (chat: ChatterCall['chat'], at: number): ChatterCall => ({
      chat,
      at,
      key: chat,
      video: false,
      outgoing: true,
      durationSeconds: 5,
    });
    const calls = { kitty: call('kitty', 1000), bear: call('bear', 900) };
    expect(chatOrder(threads, '', false, calls).slice(0, 3)).toEqual(['mom', 'dad', 'bear']);
    expect(chatOrder(threads, '', true, calls)).toEqual(['kitty', 'grandpa']);
    expect(chatOrder(threads, 'grand', true, calls)).toEqual(['grandpa']);
  });

  it('filters by name, ignoring case and spaces', () => {
    expect(chatOrder(seedThreads(), '  GRAND ')).toEqual(['grandma', 'grandpa']);
    expect(chatOrder(seedThreads(), 'zebra')).toEqual([]);
  });
});

describe('matchRecipients', () => {
  it('suggests everyone (groups too) for an empty "To:"', () => {
    expect(matchRecipients('')).toHaveLength(11);
    expect(matchRecipients('')).not.toContain('me');
  });

  it('narrows as you type', () => {
    expect(matchRecipients('pu')).toEqual(['puppy']);
    expect(matchRecipients('chat')).toEqual(['family']);
  });
});

describe('PEOPLE_LIST', () => {
  it('has no groups and lists online people first', () => {
    expect(PEOPLE_LIST.some((id) => PEOPLE[id].group)).toBe(false);
    const online = PEOPLE_LIST.map((id) => !!PEOPLE[id].online);
    expect(online.indexOf(false)).toBe(online.lastIndexOf(true) + 1);
    expect(PEOPLE_LIST.slice(0, 4)).toEqual(['mom', 'dad', 'auntie', 'bunny']);
  });
});
