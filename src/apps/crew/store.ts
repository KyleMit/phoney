/**
 * Crew's persisted state, and the shape checks that make old or corrupt data
 * fall back to the defaults. Drafts, sheets, unread counts, the status and
 * the Notifications toggle stay in memory.
 */
import { createStore } from '@/lib/storage';
import { DEFAULT_STARRED } from './data/channels';
import { MEMBERS } from './data/members';
import { channelSlug } from './model';
import type { AddedChannel, Message, MineMap, SectionsOpen, SentMap } from './types';

const isRecord = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

export const isIdList = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((s) => typeof s === 'string');

function isReactions(x: unknown): boolean {
  return isRecord(x) && Object.values(x).every((n) => typeof n === 'number' && n >= 0);
}

export function isMessage(x: unknown): x is Message {
  return (
    isRecord(x) &&
    typeof x.id === 'string' &&
    typeof x.who === 'string' &&
    Object.hasOwn(MEMBERS, x.who) &&
    typeof x.text === 'string' &&
    typeof x.time === 'string' &&
    (x.reacts === undefined || isReactions(x.reacts))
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
        typeof a.created === 'string',
    )
  );
}

export function isSectionsOpen(x: unknown): x is Partial<SectionsOpen> {
  return isRecord(x) && Object.values(x).every((v) => typeof v === 'boolean');
}

/** Messages sent in each channel: the user's and the replies (last MAX_SENT each). */
export const sentStore = createStore<SentMap>('crew.sent', {
  version: 1,
  defaults: {},
  validate: isSentMap,
});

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
