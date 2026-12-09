import { describe, expect, it } from 'vitest';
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
