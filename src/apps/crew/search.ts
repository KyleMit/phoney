/** The Search tab (no React): channels by name, then messages by text. */
import { RECENT_IDS } from './data/channels';
import { MEMBERS } from './data/members';
import {
  allIds,
  channelEntries,
  sentMessages,
  channelName,
  channelTitle,
  dmMember,
  isDivider,
  memberCount,
  type Directory,
} from './model';
import type { SentMap } from './types';

/** Message hits shown at most (a long sent history shouldn't make a huge list). */
export const MAX_MESSAGE_HITS = 50;

export interface SearchResult {
  key: string;
  /** The channel the result opens. */
  chan: string;
  e: string;
  bg: string;
  title: string;
  sub: string;
}

export function searchResults(
  query: string,
  dir: Directory,
  sent: SentMap,
  recent: readonly string[] = RECENT_IDS,
): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return recent.flatMap((id) => {
      const channel = dir.byId[id];
      return channel
        ? [
            {
              key: `recent:${id}`,
              chan: id,
              e: channel.e,
              bg: channel.bg,
              title: channelTitle(channel),
              sub: 'Recent',
            },
          ]
        : [];
    });
  }
  const ids = allIds(dir);
  const channels: SearchResult[] = [];
  const messages: SearchResult[] = [];
  for (const id of ids) {
    const ch = dir.byId[id]!;
    const m = dmMember(ch);
    if (channelName(ch).toLowerCase().includes(q)) {
      channels.push({
        key: `chan:${id}`,
        chan: id,
        e: m?.e ?? '#',
        bg: m?.bg ?? '#f4f4f4',
        title: channelTitle(ch),
        sub: `${memberCount(ch)} members`,
      });
    }
  }
  for (const id of ids) {
    const ch = dir.byId[id]!;
    for (const e of channelEntries(ch, sentMessages(sent, id))) {
      if (messages.length >= MAX_MESSAGE_HITS) break;
      if (isDivider(e) || !e.text.toLowerCase().includes(q)) continue;
      const w = MEMBERS[e.who];
      messages.push({
        key: `msg:${e.id}`,
        chan: id,
        e: w.e,
        bg: w.bg,
        title: `${w.name} in ${ch.dm ? 'DM' : `#${id}`}`,
        sub: e.text,
      });
    }
  }
  return [...channels, ...messages];
}
