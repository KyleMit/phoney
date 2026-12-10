/** Chatter's versioned conversations, mutes, drafts and Menu settings. */
import { createStore } from '@/lib/storage';
import { isChatId, isPersonId, type ChatId } from './data/people';
import { isThemeId } from './data/themes';
import { DEFAULT_MENU, type MenuToggles } from './data/list';
import { seedThreads } from './data/chats';
import { stampSavedHistory } from './history';
import type { Message, Thread, Threads } from './model';
import type { Waved } from './waves';

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isId = (x: unknown): x is number => isNum(x) && Number.isSafeInteger(x) && x > 0;
const isReceipt = (x: unknown) => x === 0 || isId(x);
const isTimestamp = (x: unknown): x is number => isNum(x) && Math.abs(x) <= 8.64e15;

const isPersonMap = (x: unknown, isValue: (v: unknown) => boolean): boolean =>
  isObj(x) && Object.entries(x).every(([id, value]) => isPersonId(id) && isValue(value));

export function isMessage(x: unknown): x is Message {
  if (!isObj(x) || !isId(x.id)) return false;
  if (x.type === 'date') return isStr(x.text);
  if ((x.from !== 'me' && x.from !== 'them') || !isTimestamp(x.at)) return false;
  if (x.who !== null && !isPersonId(x.who)) return false;
  if (!isPersonMap(x.reacts, isStr)) return false;
  if (x.replyTo !== undefined && (!isId(x.replyTo) || x.replyTo >= x.id)) return false;
  if (x.vanishing !== undefined && x.vanishing !== true) return false;

  switch (x.type) {
    case 'text':
      return (
        isStr(x.text) &&
        (x.wave === undefined || x.wave === true) &&
        (x.big === undefined || typeof x.big === 'boolean') &&
        (x.scale === undefined || (isNum(x.scale) && x.scale >= 1 && x.scale <= 3.5)) &&
        (x.effect === undefined || x.effect === 'balloons' || x.effect === 'confetti') &&
        (x.storyReply === undefined ||
          (isObj(x.storyReply) && isStr(x.storyReply.emoji) && isStr(x.storyReply.caption)))
      );
    case 'sticker':
      return isStr(x.emoji);
    case 'gif':
      return isStr(x.emoji) && isStr(x.anim) && isStr(x.bg);
    case 'photo':
      return isStr(x.emoji) && isStr(x.emoji2) && isStr(x.bg);
    case 'voice':
      return isNum(x.dur) && x.dur > 0;
    case 'dice':
      return isNum(x.value) && Number.isInteger(x.value) && x.value >= 1 && x.value <= 6;
    default:
      return false;
  }
}

export function isThread(x: unknown): x is Thread {
  if (!isObj(x)) return false;
  const { theme, quick, time, ts, unread, pinned, msgs } = x;
  if (!isThemeId(theme) || !isStr(quick) || !isStr(time) || !isTimestamp(ts)) return false;
  if (![unread, pinned, x.archived, x.vanish].every((v) => typeof v === 'boolean')) return false;
  if (!isReceipt(x.deliveredId) || !isReceipt(x.seenId)) return false;
  if (x.lastId !== undefined && !isReceipt(x.lastId)) return false;
  if (x.vanishReadId !== undefined && !isReceipt(x.vanishReadId)) return false;
  if (x.seenBy !== undefined && !isPersonMap(x.seenBy, isReceipt)) return false;
  if (!Array.isArray(msgs)) return false;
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

export type MuteUntil = number | 'forever';
export type Muted = Partial<Record<ChatId, MuteUntil>>;
export type Drafts = Partial<Record<ChatId, string>>;

export const isMuted = (x: unknown): x is Muted =>
  isObj(x) &&
  Object.entries(x).every(([id, v]) => isChatId(id) && (v === 'forever' || isTimestamp(v)));

export function isMutedNow(muted: Muted, chat: ChatId, now = Date.now()): boolean {
  const until = muted[chat];
  return until === 'forever' || (until !== undefined && until > now);
}

const isDrafts = (x: unknown): x is Drafts =>
  isObj(x) && Object.entries(x).every(([id, v]) => isChatId(id) && isStr(v));

export const isMenu = (x: unknown): x is MenuToggles =>
  isObj(x) && Object.values(x).every((v) => typeof v === 'boolean');

const SEED_THREADS = seedThreads();

function migrateV1Thread(chat: ChatId, value: unknown): Thread | undefined {
  if (!isObj(value) || !Array.isArray(value.msgs) || !isTimestamp(value.ts)) return;
  const msgs: Message[] = [];
  for (const old of value.msgs as unknown[]) {
    if (!isObj(old)) return;
    if (old.type === 'date') {
      if (!isMessage(old)) return;
      msgs.push(old);
      continue;
    }

    const { react, ...msg } = old;
    if (!isStr(react)) return;
    // V1 had no author. Keep the known seed author, and let the user remove
    // any other old reaction as they could before the migration.
    const seed = SEED_THREADS[chat].msgs.find((m) => m.id === old.id);
    const known =
      seed?.type === 'text' && msg.type === 'text' && seed.text === msg.text
        ? Object.entries(seed.reacts).find(([, emoji]) => emoji === react)?.[0]
        : undefined;
    const reactor = known ?? 'me';
    const candidate = { ...msg, at: 0, reacts: react ? { [reactor]: react } : {} };
    if (!isMessage(candidate)) return;
    msgs.push(candidate);
  }
  const lastMine = msgs.findLast((m) => m.type !== 'date' && m.from === 'me')?.id ?? 0;
  // V1 used small ranks for seeded chats, and milliseconds for active chats.
  const latestAt = value.ts >= 1e12 ? value.ts : Date.now();
  const migrated = {
    ...value,
    archived: false,
    vanish: false,
    deliveredId: lastMine,
    seenId: lastMine,
    msgs: stampSavedHistory(msgs, SEED_THREADS[chat].msgs.at(-1)?.id ?? 0, latestAt),
  };
  return isThread(migrated) ? migrated : undefined;
}

function migrateThreads(value: unknown, version: number): Partial<Threads> | undefined {
  if (version !== 1 || !isObj(value)) return;
  const migrated: Partial<Threads> = {};
  for (const [chat, saved] of Object.entries(value)) {
    if (!isChatId(chat)) continue;
    const thread = migrateV1Thread(chat, saved);
    if (thread) migrated[chat] = thread;
  }
  return migrated;
}

function migrateMuted(value: unknown, version: number): Muted | undefined {
  if (version !== 1 || !isObj(value)) return;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([id, enabled]) => isChatId(id) && enabled === true)
      .map(([id]) => [id, 'forever']),
  );
}

export const threadsStore = createStore<Threads>('chatter.threads', {
  version: 2,
  defaults: SEED_THREADS,
  validate: isThreads,
  migrate: migrateThreads,
});

export const mutedStore = createStore<Muted>('chatter.muted', {
  version: 2,
  defaults: {},
  validate: isMuted,
  migrate: migrateMuted,
});

export const draftsStore = createStore<Drafts>('chatter.drafts', {
  version: 1,
  defaults: {},
  validate: isDrafts,
});

export const menuStore = createStore<MenuToggles>('chatter.menu', {
  version: 1,
  defaults: DEFAULT_MENU,
  validate: isMenu,
});

export const wavedStore = createStore<Waved>('chatter.waved', {
  version: 1,
  defaults: {},
  validate: (value) =>
    isObj(value) &&
    Object.entries(value).every(
      ([id, day]) => isChatId(id) && isStr(day) && /^\d{4}-\d{1,2}-\d{1,2}$/.test(day),
    ),
});
