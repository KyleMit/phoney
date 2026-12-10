/** The Search tab (no React): channels by name, then messages by preview text. */
import { MEMBERS } from './data/members';
import {
  allIds,
  channelMeta,
  channelTitle,
  isDivider,
  messagePreview,
  sentMessages,
  type Directory,
} from './model';
import type { SentMap } from './types';

/** Message hits shown at most (a long sent history shouldn't make a huge list). */
export const MAX_MESSAGE_HITS = 50;

export type MatchRange = readonly [start: number, end: number];

export interface SearchResult {
  key: string;
  /** The channel and optional message the result opens. */
  chan: string;
  msg?: string;
  e: string;
  bg: string;
  title: string;
  sub: string;
  titleMatch?: MatchRange;
  subMatch?: MatchRange;
}

export function searchQuery(query: string): string {
  return query.trim().replace(/^#+\s*/, '');
}

export function searchResults(query: string, dir: Directory, sent: SentMap): SearchResult[] {
  const term = searchQuery(query);
  if (!term) return [];
  const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu');
  const match = (text: string): MatchRange | undefined => {
    const result = pattern.exec(text);
    if (result) return [result.index, result.index + result[0].length];
  };

  const ids = allIds(dir);
  const channels: SearchResult[] = [];
  const messages: SearchResult[] = [];
  for (const id of ids) {
    const ch = dir.byId[id]!;
    const title = channelTitle(ch);
    const titleMatch = match(title);
    if (!titleMatch) continue;
    const sub = ch.dm ? 'Direct message' : channelMeta(ch);
    channels.push({
      key: `chan:${id}`,
      chan: id,
      e: ch.e,
      bg: ch.bg,
      title,
      sub,
      titleMatch,
      subMatch: match(sub),
    });
  }
  for (const id of ids) {
    const ch = dir.byId[id]!;
    for (const entry of [...ch.msgs, ...(sentMessages(sent, id) ?? [])]) {
      if (isDivider(entry)) continue;
      const sub = messagePreview(entry);
      const subMatch = match(sub);
      if (!subMatch) continue;
      const member = MEMBERS[entry.who];
      const title = `${member.name} in ${ch.dm ? 'DM' : `#${id}`}`;
      messages.push({
        key: `msg:${id}:${entry.id}`,
        chan: id,
        msg: entry.id,
        e: member.e,
        bg: member.bg,
        title,
        sub,
        titleMatch: match(title),
        subMatch,
      });
      if (messages.length === MAX_MESSAGE_HITS) return [...channels, ...messages];
    }
  }
  return [...channels, ...messages];
}
