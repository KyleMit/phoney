/**
 * Crew's persisted state, and the shape checks that make old or corrupt data
 * fall back to the defaults. Drafts and open sheets still live in memory.
 */
import { createStore, type Store } from '@/lib/storage';
import { ACTIVITY_SEED } from './data/activity';
import { DEFAULT_SAVED } from './data/quick';
import { DEFAULT_STARRED, RECENT_IDS, SEED_CHANNELS } from './data/channels';
import { MEMBERS } from './data/members';
import { STATUSES } from './data/workspace';
import { channelSlug, seedUnread } from './model';
import type {
  ActivityItem,
  AddedChannel,
  LinkCard,
  Message,
  Sticker,
  MineMap,
  SectionsOpen,
  SentMap,
  UnreadMap,
} from './types';

const isRecord = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

export const isIdList = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((s) => typeof s === 'string');

function isReactions(x: unknown): boolean {
  return isRecord(x) && Object.values(x).every((n) => typeof n === 'number' && n >= 0);
}

function isCard(value: unknown): value is LinkCard {
  return (
    isRecord(value) &&
    typeof value.title === 'string' &&
    typeof value.src === 'string' &&
    typeof value.e === 'string' &&
    typeof value.bg === 'string' &&
    /^linear-gradient\(\s*\d{1,3}deg\s*,\s*#[\da-f]{6}\s*,\s*#[\da-f]{6}\s*\)$/i.test(value.bg)
  );
}

export function isSticker(value: unknown): value is Sticker {
  return (
    isRecord(value) &&
    typeof value.emoji === 'string' &&
    value.emoji.trim() !== '' &&
    (value.bg === undefined || (typeof value.bg === 'string' && /^#[\da-f]{6}$/i.test(value.bg))) &&
    (value.anim === undefined ||
      (typeof value.anim === 'string' &&
        /^kb-(bounce|spin|wiggle|pulse) (?:\d*\.\d+|\d+)s (ease|ease-in-out|linear) infinite$/.test(
          value.anim,
        )))
  );
}

export function isMessage(x: unknown): x is Message {
  return (
    isRecord(x) &&
    typeof x.id === 'string' &&
    typeof x.who === 'string' &&
    Object.hasOwn(MEMBERS, x.who) &&
    typeof x.text === 'string' &&
    typeof x.time === 'string' &&
    (x.at === undefined || (typeof x.at === 'number' && Math.abs(x.at) <= 8.64e15)) &&
    (x.reacts === undefined || isReactions(x.reacts)) &&
    (x.card === undefined || isCard(x.card)) &&
    (x.sticker === undefined || isSticker(x.sticker))
  );
}

export function isSentMap(x: unknown): x is SentMap {
  return isRecord(x) && Object.values(x).every((l) => Array.isArray(l) && l.every(isMessage));
}

export function isMineMap(x: unknown): x is MineMap {
  return isRecord(x) && Object.values(x).every(isIdList);
}

export function isAddedList(x: unknown): x is AddedChannel[] {
  return (
    Array.isArray(x) &&
    x.every(
      (a) =>
        isRecord(a) &&
        typeof a.id === 'string' &&
        a.id !== '' &&
        a.id === channelSlug(a.id) &&
        typeof a.created === 'string' &&
        (a.createdAt === undefined ||
          (typeof a.createdAt === 'number' && Math.abs(a.createdAt) <= 8.64e15)) &&
        (a.e === undefined || typeof a.e === 'string') &&
        (a.bg === undefined || (typeof a.bg === 'string' && /^#[0-9a-f]{6}$/i.test(a.bg))),
    )
  );
}

export function isSectionsOpen(x: unknown): x is Partial<SectionsOpen> {
  return isRecord(x) && Object.values(x).every((v) => typeof v === 'boolean');
}

/** Messages sent in each channel: the user's and the replies (last MAX_SENT each). */
const sentStorage = createStore<SentMap>('crew.sent', {
  version: 1,
  defaults: {},
  validate: isSentMap,
});

export const sentStore = {
  ...sentStorage,
  get(): SentMap {
    const sent = sentStorage.get();
    const at = Date.now();
    let updated: Record<string, readonly Message[]> | undefined;
    for (const [id, messages] of Object.entries(sent)) {
      if (!messages.some((message) => message.at === undefined)) continue;
      updated ??= { ...sent };
      updated[id] = messages.map((message) =>
        message.at === undefined ? { ...message, at } : message,
      );
    }
    // Keep the v1 envelope readable by an older app after a rollback.
    if (updated) sentStorage.set(updated);
    return updated ?? sent;
  },
};

const initialUnread = seedUnread(SEED_CHANNELS);
const unreadStorage = createStore<UnreadMap | null>('crew.unread', {
  version: 1,
  defaults: null,
  validate: (value) =>
    isRecord(value) &&
    Object.values(value).every((n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0),
});

export const unreadStore: Store<UnreadMap> = {
  ...unreadStorage,
  get: () => unreadStorage.get() ?? initialUnread,
};

/** Reactions the user added, by message id. */
export const reactionsStore = createStore<MineMap>('crew.reactions', {
  version: 1,
  defaults: {},
  validate: isMineMap,
});

/** Channels the user created. */
export const addedStore = createStore<AddedChannel[]>('crew.channels', {
  version: 1,
  defaults: [],
  validate: isAddedList,
});

export const starredStore = createStore<string[]>('crew.starred', {
  version: 1,
  defaults: [...DEFAULT_STARRED],
  validate: isIdList,
});

export const mutedStore = createStore<string[]>('crew.muted', {
  version: 1,
  defaults: [],
  validate: isIdList,
});

/** Which Home sections are expanded. */
export const sectionsStore = createStore<SectionsOpen>('crew.sections', {
  version: 1,
  defaults: { starred: true, channels: true, dms: true },
  validate: isSectionsOpen,
});

export const recentStore = createStore<string[]>('crew.recent', {
  version: 1,
  defaults: [...RECENT_IDS],
  validate: (value) => isIdList(value) && value.length <= 6,
});

export const statusStore = createStore<string>('crew.status', {
  version: 1,
  defaults: STATUSES[0]!.e,
  validate: (value) => STATUSES.some((status) => status.e === value),
});

export const doneStore = createStore<string[]>('crew.todos', {
  version: 1,
  defaults: [],
  validate: isIdList,
});

export const savedStore = createStore<string[]>('crew.saved', {
  version: 1,
  defaults: [...DEFAULT_SAVED],
  validate: isIdList,
});

function isActivityItem(value: unknown): value is ActivityItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.kind === 'post' || value.kind === 'react' || value.kind === 'reply') &&
    typeof value.who === 'string' &&
    Object.hasOwn(MEMBERS, value.who) &&
    typeof value.chan === 'string' &&
    typeof value.msg === 'string' &&
    typeof value.text === 'string' &&
    (value.emoji === undefined || typeof value.emoji === 'string') &&
    typeof value.at === 'number' &&
    Math.abs(value.at) <= 8.64e15 &&
    typeof value.seen === 'boolean'
  );
}

export const MAX_ACTIVITY = 50;

export const activityStore = createStore<readonly ActivityItem[]>('crew.activity', {
  version: 1,
  defaults: ACTIVITY_SEED,
  validate: (value) =>
    Array.isArray(value) && value.length <= MAX_ACTIVITY && value.every(isActivityItem),
});

export const notificationsStore = createStore<boolean>('crew.notif', {
  version: 1,
  defaults: true,
  validate: (value) => typeof value === 'boolean',
});
