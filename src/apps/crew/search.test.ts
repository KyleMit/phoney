import { describe, expect, it } from 'vitest';
import { SEED_CHANNELS } from './data/channels';
import { buildDirectory } from './model';
import { MAX_MESSAGE_HITS, searchResults } from './search';
import type { Message } from './types';

const dir = buildDirectory(SEED_CHANNELS, []);
const mine = (id: string, text: string): Message => ({ id, who: 'me', text, time: '9:00 AM' });

describe('searchResults', () => {
  it('shows recent channels for an empty query', () => {
    const r = searchResults('  ', dir, {});
    expect(r.map((x) => [x.title, x.sub, x.e])).toEqual([
      ['#general', 'Recent', '🕘'],
      ['#art-club', 'Recent', '🕘'],
      ['#snacks', 'Recent', '🕘'],
    ]);
  });

  it('finds channels by name, then messages by text', () => {
    const r = searchResults('Snack', dir, {});
    expect(r[0]).toMatchObject({ chan: 'snacks', title: '#snacks', sub: '24 members', e: '#' });
    expect(r[1]).toMatchObject({
      chan: 'snacks',
      title: 'Panda in #snacks',
      sub: 'Today’s snack: apple slices and cheese 🍎🧀',
      e: '🐼',
    });
  });

  it('finds DMs by name whatever the case', () => {
    const r = searchResults('bear', dir, {});
    expect(r[0]).toMatchObject({ chan: 'dm-bear', title: 'Bear', sub: '2 members', e: '🐻' });
  });

  it('labels DM messages and includes sent messages', () => {
    const r = searchResults('carrot', dir, { 'dm-bunny': [mine('m1', 'Carrot cake!')] });
    expect(r.map((x) => x.title)).toEqual(['Bunny in DM', 'Me in DM']);
    expect(r.every((x) => x.chan === 'dm-bunny')).toBe(true);
  });

  it('includes channels the user created', () => {
    const d = buildDirectory(SEED_CHANNELS, [{ id: 'blocks', created: '1:00 PM' }]);
    const r = searchResults('block', d, {});
    expect(r[0]).toMatchObject({ chan: 'blocks', title: '#blocks', sub: '1 members' });
    expect(r[1]).toMatchObject({ title: 'Bear in DM' }); // "block tower"
  });

  it('caps message hits', () => {
    const sent = {
      general: Array.from({ length: 80 }, (_, i) => mine(`m${i}`, `zebra ${i}`)),
    };
    expect(searchResults('zebra', dir, sent)).toHaveLength(MAX_MESSAGE_HITS);
  });
});
