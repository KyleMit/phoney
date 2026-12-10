import { describe, expect, it } from 'vitest';
import type { CallLogEntry } from '@/shell/phone/types';
import { callPreview, completedChatterCalls, interleaveCalls, latestChatterCalls } from './calls';
import { textMsg } from './model';

const entry = (overrides: Partial<CallLogEntry> = {}): CallLogEntry => ({
  id: 'dad',
  name: 'Daddy',
  label: 'D',
  bg: '#4f8ef7',
  emoji: false,
  dir: 'out',
  video: false,
  at: 1000,
  completed: { at: 6000, durationSeconds: 2 },
  ...overrides,
});

describe('call records in Chatter', () => {
  it('shows only finished attempts with a known chat and returns the latest completion', () => {
    const calls = completedChatterCalls([
      entry({ completed: { at: 8000, durationSeconds: 3, video: true } }),
      entry({ id: 'unknown' }),
      entry({ id: 'bear', completed: undefined }),
      entry(),
    ]);
    expect(calls.map((call) => call.at)).toEqual([6000, 8000]);
    const latest = latestChatterCalls(calls);
    expect(latest.dad).toMatchObject({ durationSeconds: 3, video: true });
    expect(calls[0]?.video).toBe(false);
    expect(callPreview(latest.dad!)).toBe('You called Daddy');
  });

  it('places a finished call between actual messages without giving it a message ID', () => {
    const calls = completedChatterCalls([
      entry({ completed: { at: 12_000, durationSeconds: 8 } }),
      entry(),
    ]);
    const messages = [
      { ...textMsg('me', 'before the call'), id: 1, at: 3000 },
      { ...textMsg('them', 'after the call'), id: 2, at: 9000 },
    ];
    const placed = interleaveCalls(messages, calls);
    expect(placed.before.get(1)).toBeUndefined();
    expect(placed.before.get(2)).toEqual([calls[0]]);
    expect(placed.after).toEqual([calls[1]]);
  });
});
