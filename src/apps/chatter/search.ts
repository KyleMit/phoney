/** List ordering and the live name searches (chat list, "To:" field). Pure. */
import { latestActivityAt, type ChatterCall } from './calls';
import { CHAT_IDS, PEOPLE, type ChatId } from './data/people';
import type { Threads } from './model';

const norm = (q: string) => q.trim().toLowerCase();
const nameHas = (id: ChatId, q: string) => !q || PEOPLE[id].name.toLowerCase().includes(q);

/** Chats whose name contains `query`: pinned first, then newest first. */
export function chatOrder(
  threads: Threads,
  query: string,
  archived = false,
  calls?: Partial<Record<ChatId, ChatterCall>>,
): ChatId[] {
  const q = norm(query);
  return (Object.keys(threads) as ChatId[])
    .filter((id) => threads[id].archived === archived && nameHas(id, q))
    .sort((a, b) => {
      const A = threads[a];
      const B = threads[b];
      if (A.pinned !== B.pinned) return A.pinned ? -1 : 1;
      return latestActivityAt(B, calls?.[b]) - latestActivityAt(A, calls?.[a]);
    });
}

/** New-message "To:" suggestions (people and groups). */
export function matchRecipients(query: string): ChatId[] {
  const q = norm(query);
  return CHAT_IDS.filter((id) => nameHas(id, q));
}

/** The People tab: everyone except groups, online first. */
export const PEOPLE_LIST: readonly ChatId[] = CHAT_IDS.filter((id) => !PEOPLE[id].group).sort(
  (a, b) => (PEOPLE[b].online ? 1 : 0) - (PEOPLE[a].online ? 1 : 0),
);
