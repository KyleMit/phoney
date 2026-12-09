import { describe, expect, it } from 'vitest';
import type { CallLogEntry } from '@/shell/phone/types';
import { SEED_CONTACTS } from './data/contacts';
import { SEED_LOG } from './data/recents';
import { callRequest, findById } from './contacts';
import { ago, buildRecents } from './recents';

const NOW = 1_800_000_000_000;

const entry = (over: Partial<CallLogEntry>): CallLogEntry => ({
  name: 'Someone',
  bg: '#5c9dff',
  label: 'S',
  emoji: false,
  dir: 'out',
  video: false,
  at: NOW,
  ...over,
});

describe('ago', () => {
  it.each([
    [0, 'Just now'],
    [59, 'Just now'],
    [60, '1 min ago'],
    [59 * 60 + 59, '59 min ago'],
    [60 * 60, '1 hr ago'],
    [5 * 60 * 60 + 10, '5 hr ago'],
    [-30, 'Just now'],
  ])('%is -> %s', (secs, want) => {
    expect(ago(NOW - secs * 1000, NOW)).toBe(want);
  });
});

describe('buildRecents', () => {
  it('puts the shell call log above the pretend history', () => {
    const log = [entry({ id: 'bear', at: NOW - 5000 }), entry({ id: 'mom', at: NOW - 3 * 60_000 })];
    const rows = buildRecents(log, SEED_LOG, SEED_CONTACTS, NOW);
    expect(rows).toHaveLength(2 + SEED_LOG.length);
    expect(rows.slice(0, 3).map((r) => [r.name, r.sub])).toEqual([
      ['Bear', 'Mobile · Just now'],
      ['Mommy', 'Mobile · 3 min ago'],
      ['Grandma', 'Mobile · Yesterday'],
    ]);
  });

  it('shows saved contacts as they are now, and redials them the same way', () => {
    const [row] = buildRecents([entry({ id: 'auntie', video: true })], [], SEED_CONTACTS, NOW);
    const auntie = findById(SEED_CONTACTS, 'auntie')!;
    expect(row).toMatchObject({
      contactId: 'auntie',
      name: 'Auntie',
      face: { bg: '#ffa53d', label: 'A', emoji: false },
      sub: 'Video · Just now',
      redial: callRequest(auntie, true),
    });
  });

  it('keeps an unknown caller’s look for the row and the redial', () => {
    const log = [
      entry({ name: '(555) 123-4567', bg: '#8a94a6', label: '#' }),
      entry({ id: 'leo', name: 'Leo', bg: '#ffd', label: '🦁', emoji: true, video: true, at: 1 }),
    ];
    const [dialed, leo] = buildRecents(log, [], SEED_CONTACTS, NOW);
    expect(dialed!.contactId).toBeUndefined();
    expect(dialed!.face).toEqual({ bg: '#8a94a6', label: '#', emoji: false });
    expect(dialed!.redial).toEqual({
      name: '(555) 123-4567',
      bg: '#8a94a6',
      initial: '#',
      video: false,
    });
    expect(leo!.redial).toEqual({ id: 'leo', name: 'Leo', bg: '#ffd', emoji: '🦁', video: true });
  });

  it('falls back to an "Unknown" grey avatar', () => {
    const [row] = buildRecents([entry({ name: '', bg: '', label: '' })], [], [], NOW);
    expect(row).toMatchObject({ name: 'Unknown', face: { bg: '#8a94a6', label: '#' } });
  });

  it('marks missed calls', () => {
    const rows = buildRecents([], SEED_LOG, SEED_CONTACTS, NOW);
    expect(rows.filter((r) => r.dir === 'missed').map((r) => r.name)).toEqual(['Daddy', 'Grandpa']);
  });

  it('keeps row keys stable as new calls arrive on top', () => {
    const older = [entry({ at: 100 }), entry({ at: 100 })];
    const before = buildRecents(older, SEED_LOG, SEED_CONTACTS, NOW).map((r) => r.key);
    const after = buildRecents([entry({ at: 200 }), ...older], SEED_LOG, SEED_CONTACTS, NOW).map(
      (r) => r.key,
    );
    expect(new Set(after).size).toBe(after.length);
    expect(after.slice(1)).toEqual(before);
  });
});
