/**
 * What Chatter remembers across reloads: the conversations (with each chat's
 * theme and quick reaction), muted chats and the Menu toggles. Everything is
 * shape-checked on load, so old or corrupt data falls back to the defaults.
 */
import { createStore } from '@/lib/storage';
import { isChatId, isPersonId, type ChatId } from './data/people';
import { isThemeId } from './data/themes';
import { DEFAULT_MENU, type MenuToggles } from './data/list';
import { seedThreads } from './data/chats';
import type { Message, Thread, Threads } from './model';

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function isMessage(x: unknown): x is Message {
  if (!isObj(x) || !isNum(x.id)) return false;
  if (x.type === 'date') return isStr(x.text);
  if ((x.from !== 'me' && x.from !== 'them') || !isStr(x.react)) return false;
  if (x.who !== null && !isPersonId(x.who)) return false;
  switch (x.type) {
    case 'text':
      return isStr(x.text) && (x.big === undefined || typeof x.big === 'boolean');
    case 'sticker':
      return isStr(x.emoji);
    case 'gif':
      return isStr(x.emoji) && isStr(x.anim) && isStr(x.bg);
    case 'photo':
      return isStr(x.emoji) && isStr(x.emoji2) && isStr(x.bg);
    case 'voice':
      return isNum(x.dur) && x.dur > 0;
    default:
      return false;
  }
}

export function isThread(x: unknown): x is Thread {
  if (!isObj(x)) return false;
  const { theme, quick, time, ts, unread, pinned, msgs } = x;
  if (!isThemeId(theme) || !isStr(quick) || !isStr(time) || !isNum(ts)) return false;
  if (typeof unread !== 'boolean' || typeof pinned !== 'boolean' || !Array.isArray(msgs)) {
    return false;
  }
  // Ids must increase: they are React keys and the source of the next id.
  let last = 0;
  for (const m of msgs) {
    if (!isMessage(m) || m.id <= last) return false;
    last = m.id;
  }
  return true;
}

/** Every stored chat must be known and well-formed; missing chats come from the seed. */
export function isThreads(x: unknown): x is Partial<Threads> {
  return isObj(x) && Object.entries(x).every(([id, t]) => isChatId(id) && isThread(t));
}

export type Muted = Partial<Record<ChatId, boolean>>;

export const isMuted = (x: unknown): x is Muted =>
  isObj(x) && Object.entries(x).every(([id, v]) => isChatId(id) && typeof v === 'boolean');

export const isMenu = (x: unknown): x is MenuToggles =>
  isObj(x) && Object.values(x).every((v) => typeof v === 'boolean');

export const threadsStore = createStore<Threads>('chatter.threads', {
  version: 1,
  defaults: seedThreads(),
  validate: isThreads,
});

export const mutedStore = createStore<Muted>('chatter.muted', {
  version: 1,
  defaults: {},
  validate: isMuted,
});

export const menuStore = createStore<MenuToggles>('chatter.menu', {
  version: 1,
  defaults: DEFAULT_MENU,
  validate: isMenu,
});
