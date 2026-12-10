import { describe, expect, it } from 'vitest';
import { textMsg } from './model';
import { firstEmoji, startsTimeBlock, timelineTime } from './timeline';

describe('timeline metadata', () => {
  const now = new Date(2026, 11, 10, 11).getTime();
  const first = { ...textMsg('me', 'Hi'), id: 1, at: now };
  it('starts a new time block at a gap of twenty minutes', () => {
    expect(startsTimeBlock(first, undefined)).toBe(true);
    expect(startsTimeBlock({ ...first, id: 2, at: now + 19 * 60_000 }, first)).toBe(false);
    expect(startsTimeBlock({ ...first, id: 2, at: now + 20 * 60_000 }, first)).toBe(true);
  });

  it('uses the local time, with a weekday or date for older messages', () => {
    expect(timelineTime(now, now)).toBe('11:00 AM');
    expect(timelineTime(new Date(2026, 11, 8, 17, 12).getTime(), now)).toBe('Tue at 5:12 PM');
    expect(timelineTime(new Date(2026, 9, 7, 12).getTime(), now)).toBe('Oct 7 at 12:00 PM');
  });

  it('keeps a multi-codepoint reaction together and rejects non-emoji input', () => {
    expect(firstEmoji('  👨‍👩‍👧‍👦🎈')).toBe('👨‍👩‍👧‍👦');
    expect(firstEmoji('help 🐻')).toBeUndefined();
  });
});
