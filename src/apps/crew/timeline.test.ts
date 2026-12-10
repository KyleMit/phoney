import { describe, expect, it } from 'vitest';
import type { Message } from './types';
import { continuesGroup } from './timeline';

const seed: Message = { id: 'seed:1', who: 'bear', text: 'Hello', time: '11:58 AM' };

describe('Crew message groups', () => {
  it('uses seed clock labels across noon', () => {
    expect(continuesGroup(seed, { ...seed, time: '12:03 PM' })).toBe(true);
    expect(continuesGroup(seed, { ...seed, time: '12:04 PM' })).toBe(false);
  });

  it('uses exact timestamps for sent messages', () => {
    const message = { ...seed, at: 600_000 };
    expect(continuesGroup(message, { ...message, at: 900_000 })).toBe(true);
    expect(continuesGroup(message, { ...message, at: 900_001 })).toBe(false);
  });

  it('starts a new group at a divider or a new sender', () => {
    expect(continuesGroup({ id: 'seed:0', div: 'Today' }, seed)).toBe(false);
    expect(continuesGroup(seed, { ...seed, who: 'owl' })).toBe(false);
  });
});
