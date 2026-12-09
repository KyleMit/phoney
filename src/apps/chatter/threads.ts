/**
 * The conversations reducer (pure). Unchanged threads and messages keep their
 * identity, so memoized rows only re-render when their own data changes.
 */
import type { ChatId } from './data/people';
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
  /** `viewing`: the chat is on screen, so a message from them doesn't make it unread. */
  | { type: 'add'; chat: ChatId; msg: NewChatMsg; at: Date; viewing: boolean }
  /** Toggles a reaction on one message. */
  | { type: 'react'; chat: ChatId; id: number; emoji: string }
  /** Their reaction on my latest message. */
  | { type: 'reactLast'; chat: ChatId; emoji: string }
  | { type: 'set'; chat: ChatId; patch: Partial<Pick<Thread, 'theme' | 'quick'>> };

export function nextId(msgs: readonly Message[]): number {
  return (msgs[msgs.length - 1]?.id ?? 0) + 1;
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
    case 'add':
      return update(s, a.chat, (t) => ({
        ...t,
        msgs: [...t.msgs, { ...a.msg, id: nextId(t.msgs) } as ChatMsg].slice(-MAX_MESSAGES),
        time: fmtTime(a.at),
        ts: a.at.getTime(),
        unread: a.msg.from === 'them' && !a.viewing,
      }));
    case 'react':
      return update(s, a.chat, (t) => {
        const i = t.msgs.findIndex((m) => m.id === a.id);
        const m = t.msgs[i];
        if (!m || m.type === 'date') return t;
        return withMsg(t, i, { ...m, react: m.react === a.emoji ? '' : a.emoji });
      });
    case 'reactLast':
      return update(s, a.chat, (t) => {
        const i = t.msgs.findLastIndex((m) => m.type !== 'date' && m.from === 'me');
        const m = t.msgs[i];
        if (!m || m.type === 'date') return t;
        return withMsg(t, i, { ...m, react: a.emoji });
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
  for (const id of Object.keys(s) as ChatId[]) out[id] = nextId(s[id].msgs) - 1;
  return out;
}
