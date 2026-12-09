/**
 * Mochi's saved state: wallet, room, outfit, focus progress and settings.
 * Speech bubbles, sparkles and open sheets are not saved.
 */
import { createStore, type Store } from '@/lib/storage';
import { COLORS, HATS } from './data/looks';
import { STARTER_ITEMS } from './data/shop';
import { clampFocus, isFocusSecs } from './game';
import type { FocusSession, Outfit, Progress, Room, Settings, Wallet } from './types';

/* ---------- validation ---------- */

type Check = (v: unknown) => boolean;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isBool: Check = (v) => typeof v === 'boolean';
const isCount: Check = (v) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isIdList: Check = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const oneOf =
  (list: readonly unknown[]): Check =>
  (v) =>
    list.includes(v);

/** A plain object whose fields pass their checks. Missing fields are fine: the defaults fill them in. */
const shape =
  (checks: Record<string, Check>): Check =>
  (v) =>
    isObj(v) && Object.entries(checks).every(([k, ok]) => v[k] === undefined || ok(v[k]));

export function isFocusSession(v: unknown): v is FocusSession {
  return isObj(v) && typeof v.end === 'number' && Number.isFinite(v.end) && isFocusSecs(v.secs);
}

export const isWallet = shape({ socks: isCount, scarves: isCount });
export const isRoom = shape({ owned: isIdList, garden: isBool });
export const isOutfit = shape({ color: oneOf(COLORS), hat: oneOf(HATS) });
export const isProgress = shape({
  sessions: isCount,
  earned: isCount,
  focus: (f) => f === null || isFocusSession(f),
});
export const isSettings = shape({ focusSecs: isFocusSecs, mute: isBool });

/* ---------- stores ---------- */

export const walletStore = createStore<Wallet>('mochi.wallet', {
  version: 1,
  defaults: { socks: 15, scarves: 0 },
  validate: isWallet,
});

export const roomStore = createStore<Room>('mochi.room', {
  version: 1,
  defaults: { owned: [...STARTER_ITEMS], garden: false },
  validate: isRoom,
});

export const outfitStore = createStore<Outfit>('mochi.outfit', {
  version: 1,
  defaults: { color: COLORS[0]!, hat: HATS[0]! },
  validate: isOutfit,
});

const savedProgress = createStore<Progress>('mochi.progress', {
  version: 1,
  defaults: { sessions: 0, earned: 0, focus: null },
  validate: isProgress,
});

/** Focus progress, including a session still running (it finishes on its own wall-clock time). */
export const progressStore: Store<Progress> = {
  ...savedProgress,
  get: () => clampFocus(savedProgress.get(), Date.now()),
};

export const settingsStore = createStore<Settings>('mochi.settings', {
  version: 1,
  defaults: { focusSecs: 60, mute: false },
  validate: isSettings,
});
