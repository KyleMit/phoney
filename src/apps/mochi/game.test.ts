import { describe, expect, it } from 'vitest';
import { SHOP } from './data/shop';
import {
  addCoins,
  buy,
  clampFocus,
  finishFocus,
  isUnlocked,
  msToNextSecond,
  ownedItems,
  rewardFor,
  secondsLeft,
  sessionsToUnlock,
  shopState,
  startFocus,
  weekBars,
} from './game';
import type { Progress, ShopItem } from './types';

const item = (id: string): ShopItem => SHOP.find((s) => s.id === id)!;
const progress = (over: Partial<Progress> = {}): Progress => ({
  sessions: 0,
  earned: 0,
  focus: null,
  ...over,
});

describe('wallet and shop', () => {
  it('adds and spends coins without touching the other kind', () => {
    expect(addCoins({ socks: 1, scarves: 2 }, 'scarves', 1)).toEqual({ socks: 1, scarves: 3 });
    expect(addCoins({ socks: 10, scarves: 2 }, 'socks', -4)).toEqual({ socks: 6, scarves: 2 });
  });

  it('buys an affordable item into the room', () => {
    const r = buy(item('teddy'), { socks: 10, scarves: 1 }, ['plant']);
    expect(r).toEqual({
      kind: 'bought',
      wallet: { socks: 4, scarves: 1 },
      owned: ['plant', 'teddy'],
    });
  });

  it('refuses an item already owned, or one that costs too much', () => {
    expect(buy(item('plant'), { socks: 99, scarves: 0 }, ['plant'])).toEqual({ kind: 'owned' });
    expect(buy(item('robot'), { socks: 11, scarves: 0 }, [])).toEqual({ kind: 'short' });
    expect(buy(item('robot'), { socks: 12, scarves: 0 }, []).kind).toBe('bought');
  });

  it('shows each shop card as owned, affordable or too dear', () => {
    expect(shopState(item('plant'), 0, ['plant'])).toBe('owned');
    expect(shopState(item('couch'), 10, [])).toBe('afford');
    expect(shopState(item('couch'), 9, [])).toBe('short');
  });

  it('lists owned items in shop order and ignores unknown ids', () => {
    expect(ownedItems(['robot', 'gone', 'plant']).map((s) => s.id)).toEqual(['plant', 'robot']);
  });
});

describe('focus timer', () => {
  it('rewards by length: 30s → 3, 1 min → 5, 5 min → 15', () => {
    expect([30, 60, 300].map(rewardFor)).toEqual([3, 5, 15]);
  });

  it('ends at a wall-clock time and counts whole seconds up', () => {
    const s = startFocus(60, 1_000);
    expect(s).toEqual({ end: 61_000, secs: 60 });
    expect(secondsLeft(s.end, 1_000)).toBe(60);
    expect(secondsLeft(s.end, 1_001)).toBe(60);
    expect(secondsLeft(s.end, 2_000)).toBe(59);
    expect(secondsLeft(s.end, 60_999)).toBe(1);
    expect(secondsLeft(s.end, 61_000)).toBe(0);
    expect(secondsLeft(s.end, 999_999)).toBe(0);
  });

  it('knows when the shown second next changes', () => {
    expect(msToNextSecond(5_000, 0)).toBe(1_000);
    expect(msToNextSecond(4_500, 0)).toBe(500);
    expect(msToNextSecond(4_001, 0)).toBe(1);
    expect(msToNextSecond(5_000, 5_000)).toBe(0);
    expect(msToNextSecond(5_000, 9_000)).toBe(0);
  });

  it('finishes a session with the reward for the length it started with', () => {
    const done = finishFocus(progress({ sessions: 1, earned: 5, focus: startFocus(300, 0) }));
    expect(done).toEqual({
      progress: { sessions: 2, earned: 20, focus: null },
      reward: 15,
      unlocked: false,
    });
    expect(finishFocus(progress())).toBeNull();
  });

  it('the third session unlocks the door, and only that one says so', () => {
    expect(finishFocus(progress({ sessions: 2, focus: startFocus(30, 0) }))!.unlocked).toBe(true);
    expect(finishFocus(progress({ sessions: 3, focus: startFocus(30, 0) }))!.unlocked).toBe(false);
  });

  it('clamps a saved session to its own length from now', () => {
    const p = progress({ focus: { end: 10_000_000, secs: 30 } });
    expect(clampFocus(p, 1_000).focus).toEqual({ end: 31_000, secs: 30 });
    const ok = progress({ focus: { end: 20_000, secs: 30 } });
    expect(clampFocus(ok, 1_000)).toBe(ok);
    const none = progress();
    expect(clampFocus(none, 1_000)).toBe(none);
  });
});

describe('door and stats', () => {
  it('opens after 3 sessions', () => {
    expect([0, 1, 2, 3, 9].map(isUnlocked)).toEqual([false, false, false, true, true]);
    expect([0, 1, 2, 3].map(sessionsToUnlock)).toEqual([3, 2, 1, 1]);
  });

  it("grows today's bar 25% per session, up to 100%", () => {
    expect(weekBars(0).map((b) => b.h)).toEqual([30, 50, 20, 70, 40, 15, 10]);
    expect(weekBars(2)[5]).toEqual({ day: 'S', h: 65 });
    expect(weekBars(10)[5]!.h).toBe(100);
  });
});
