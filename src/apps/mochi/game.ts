/** Mochi's rules (no React): wallet, shop, focus sessions, rewards and the garden door. */
import { FOCUS_LENGTHS, WEEK } from './data/focus';
import { SHOP } from './data/shop';
import type { Coin, FocusSecs, FocusSession, Progress, ShopItem, Wallet } from './types';

/** Focus sessions that open the door to the garden. */
export const UNLOCK_AFTER = 3;

/* ---------- wallet & shop ---------- */

export function addCoins(w: Wallet, coin: Coin, n: number): Wallet {
  return { ...w, [coin]: w[coin] + n };
}

/** The shop items in `owned`, in shop order (unknown ids are ignored). */
export function ownedItems(owned: readonly string[]): ShopItem[] {
  return SHOP.filter((item) => owned.includes(item.id));
}

export type ShopState = 'owned' | 'afford' | 'short';

/** How a shop card shows: already owned, affordable, or too dear. */
export function shopState(item: ShopItem, socks: number, owned: readonly string[]): ShopState {
  if (owned.includes(item.id)) return 'owned';
  return socks >= item.price ? 'afford' : 'short';
}

export type BuyResult =
  { kind: 'owned' } | { kind: 'short' } | { kind: 'bought'; wallet: Wallet; owned: string[] };

export function buy(item: ShopItem, wallet: Wallet, owned: readonly string[]): BuyResult {
  if (owned.includes(item.id)) return { kind: 'owned' };
  if (wallet.socks < item.price) return { kind: 'short' };
  return {
    kind: 'bought',
    wallet: addCoins(wallet, 'socks', -item.price),
    owned: [...owned, item.id],
  };
}

/* ---------- focus ---------- */

export function isFocusSecs(v: unknown): v is FocusSecs {
  return FOCUS_LENGTHS.some((f) => f.secs === v);
}

/** Socks for finishing a session of this length. */
export function rewardFor(secs: number): number {
  return secs >= 300 ? 15 : secs >= 60 ? 5 : 3;
}

export function startFocus(secs: FocusSecs, now: number): FocusSession {
  return { end: now + secs * 1000, secs };
}

/** Whole seconds left, rounded up: a 1-minute session shows 1:00 until a full second has gone. */
export function secondsLeft(end: number, now: number): number {
  return Math.max(0, Math.ceil((end - now) / 1000));
}

/** Milliseconds until secondsLeft() next changes (0 once the session is over). */
export function msToNextSecond(end: number, now: number): number {
  const left = end - now;
  return left <= 0 ? 0 : ((left - 1) % 1000) + 1;
}

/**
 * A saved session can't run longer than its own length from `now` (guards a
 * clock that was turned back, or a corrupt end time).
 */
export function clampFocus(p: Progress, now: number): Progress {
  const f = p.focus;
  if (!f || f.end - now <= f.secs * 1000) return p;
  return { ...p, focus: { ...f, end: now + f.secs * 1000 } };
}

export interface FocusDone {
  progress: Progress;
  reward: number;
  /** This session opened the door. */
  unlocked: boolean;
}

/** Ends the running session with its reward. Null when no session is running. */
export function finishFocus(p: Progress): FocusDone | null {
  if (!p.focus) return null;
  const reward = rewardFor(p.focus.secs);
  const sessions = p.sessions + 1;
  return {
    progress: { sessions, earned: p.earned + reward, focus: null },
    reward,
    unlocked: isUnlocked(sessions) && !isUnlocked(p.sessions),
  };
}

/* ---------- door & stats ---------- */

export function isUnlocked(sessions: number): boolean {
  return sessions >= UNLOCK_AFTER;
}

/** Sessions still needed to open the door (at least 1, for the "locked" message). */
export function sessionsToUnlock(sessions: number): number {
  return Math.max(1, UNLOCK_AFTER - sessions);
}

/** The stats chart's bars; today's grows 25% per session. */
export function weekBars(sessions: number): { day: string; h: number }[] {
  return WEEK.map(({ day, h }) => ({
    day,
    h: h === 'today' ? Math.min(100, 15 + sessions * 25) : h,
  }));
}
