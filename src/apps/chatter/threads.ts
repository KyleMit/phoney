/**
 * The conversations reducer (pure). Unchanged threads and messages keep their
 * identity, so memoized rows only re-render when their own data changes.
 */
import type { ChatId, PersonId } from './data/people';
import {
  fmtTime,
  type ChatMsg,
  type Message,
  type NewChatMsg,
  type Thread,
  type Threads,
} from './model';

/** Messages kept per chat (older ones drop off; also bounds what is stored). */
export const MAX_MESSAGES = 100;

export type ThreadAction =
  /** Opening a chat marks it read. */
  | { type: 'read'; chat: ChatId }
  | { type: 'readVanish'; chat: ChatId; id: number }
  /** `viewing`: the chat is on screen, so a message from them doesn't make it unread. */
  | {
      type: 'add';
      chat: ChatId;
      msg: NewChatMsg;
      at: Date;
      viewing: boolean;
      quoteLast?: boolean;
      allowVanish?: boolean;
    }
  | { type: 'leave'; chat: ChatId }
  | { type: 'receipt'; chat: ChatId; readers?: readonly PersonId[] }
  /** Toggles a reaction on one message. */
  | { type: 'react'; chat: ChatId; id: number; emoji: string }
  /** Their reaction on my latest message. */
  | { type: 'reactLast'; chat: ChatId; emoji: string; who?: PersonId }
  | { type: 'reconcileAlert'; chat: ChatId; id: number }
  | { type: 'set'; chat: ChatId; patch: Partial<Omit<Thread, 'msgs'>> };

export function nextId(msgs: readonly Message[], lastId = 0): number {
  return Math.max(msgs.at(-1)?.id ?? 0, lastId) + 1;
}

export function lastSent(msgs: readonly Message[]): ChatMsg | undefined {
  const msg = msgs.findLast((m) => m.type !== 'date' && m.from === 'me');
  return msg?.type === 'date' ? undefined : msg;
}

export function purgeSeenVanish(threads: Threads): Threads {
  return (Object.keys(threads) as ChatId[]).reduce(
    (current, chat) => threadsReducer(current, { type: 'leave', chat }),
    threads,
  );
}

function update(s: Threads, chat: ChatId, fn: (t: Thread) => Thread): Threads {
  const t = s[chat];
  if (!t) return s;
  const next = fn(t);
  return next === t ? s : { ...s, [chat]: next };
}

export function threadsReducer(s: Threads, a: ThreadAction): Threads {
  switch (a.type) {
    case 'read':
      return update(s, a.chat, (t) => (t.unread ? { ...t, unread: false } : t));
    case 'readVanish':
      return update(s, a.chat, (t) =>
        a.id > (t.vanishReadId ?? 0) ? { ...t, unread: false, vanishReadId: a.id } : t,
      );
    case 'add':
      return update(s, a.chat, (t) => {
        const quote = a.quoteLast ? lastSent(t.msgs) : undefined;
        const id = nextId(t.msgs, t.lastId);
        const vanishing = a.allowVanish && t.vanish;
        const msg = {
          ...a.msg,
          ...(vanishing ? { vanishing: true as const } : {}),
          id,
          ...(quote ? { replyTo: quote.id } : {}),
          at: a.at.getTime(),
        };
        const incoming = msg.from === 'them';
        return {
          ...t,
          msgs: [...t.msgs, msg].slice(-MAX_MESSAGES),
          time: fmtTime(a.at),
          ts: a.at.getTime(),
          unread: incoming && !a.viewing,
        };
      });
    case 'leave':
      return update(s, a.chat, (t) => {
        const msgs = t.msgs.filter((m) => {
          if (m.type === 'date' || !m.vanishing) return true;
          return m.id > (m.from === 'me' ? t.seenId : (t.vanishReadId ?? 0));
        });
        return msgs.length === t.msgs.length
          ? t
          : { ...t, msgs, lastId: nextId(t.msgs, t.lastId) - 1 };
      });
    case 'receipt':
      return update(s, a.chat, (t) => {
        const sent = lastSent(t.msgs);
        if (!sent) return t;
        if (!a.readers) {
          return t.deliveredId >= sent.id ? t : { ...t, deliveredId: sent.id };
        }
        const readers = Object.fromEntries(a.readers.map((who) => [who, sent.id]));
        return {
          ...t,
          deliveredId: Math.max(t.deliveredId, sent.id),
          seenId: Math.max(t.seenId, sent.id),
          seenBy: { ...t.seenBy, ...readers },
        };
      });
    case 'react':
      return update(s, a.chat, (t) => {
        const i = t.msgs.findIndex((m) => m.id === a.id);
        const m = t.msgs[i];
        if (!m || m.type === 'date') return t;
        const reacts = { ...m.reacts };
        if (reacts.me === a.emoji) delete reacts.me;
        else reacts.me = a.emoji;
        return withMsg(t, i, { ...m, reacts });
      });
    case 'reactLast':
      return update(s, a.chat, (t) => {
        const i = t.msgs.findLastIndex((m) => m.type !== 'date' && m.from === 'me');
        const m = t.msgs[i];
        if (!m || m.type === 'date') return t;
        return withMsg(t, i, { ...m, reacts: { ...m.reacts, [a.who ?? a.chat]: a.emoji } });
      });
    case 'reconcileAlert':
      return update(s, a.chat, (t) => {
        const i = t.msgs.findIndex((m) => m.id === a.id);
        const m = t.msgs[i];
        if (m?.type !== 'text') return t;
        // Older saved copies have the same seed IDs but predate the alert targets.
        if (a.chat === 'dad' && m.from === 'me' && m.text === 'Bubbles!!' && !m.reacts.dad) {
          return withMsg(t, i, { ...m, reacts: { ...m.reacts, dad: '❤️' } });
        }
        if (
          a.chat === 'playgroup' &&
          m.who === 'bunny' &&
          m.text === 'Who wants to play tag tomorrow?'
        ) {
          return withMsg(t, i, { ...m, text: '@Me Want to play tag tomorrow?' });
        }
        return t;
      });
    case 'set':
      return update(s, a.chat, (t) => ({ ...t, ...a.patch }));
  }
}

function withMsg(t: Thread, i: number, m: Message): Thread {
  const msgs = t.msgs.slice();
  msgs[i] = m;
  return { ...t, msgs };
}

/** Id of each chat's newest message: anything added later animates in ("fresh"). */
export function lastIds(s: Threads): Record<ChatId, number> {
  const out = {} as Record<ChatId, number>;
  for (const id of Object.keys(s) as ChatId[]) out[id] = nextId(s[id].msgs, s[id].lastId) - 1;
  return out;
}
