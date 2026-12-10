/** Crew's channel and message logic (no React): directory, sidebar, sent log, reactions, unread. */
import { fmtClock } from '@/lib/time';
import { CREATED_TEXT, DEFAULT_CHANNEL_LOOK } from './data/channels';
import { MEMBERS } from './data/members';
import type {
  AddedChannel,
  Channel,
  Divider,
  Entry,
  Member,
  MemberId,
  Message,
  MineMap,
  Reactions,
  SectionKey,
  SectionsOpen,
  SentMap,
  UnreadMap,
} from './types';

/** Messages kept per channel (oldest dropped first). */
export const MAX_SENT = 100;

export function isDivider(e: Entry): e is Divider {
  return 'div' in e;
}

/** "9:05 AM" (prototype `nowT`). */
export function fmtTime(d: Date): string {
  return `${fmtClock(d)} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}

let seq = 0;

/** A new message stamped with the current time; its id is unique across reloads. */
export function newMessage(who: MemberId, text: string, now = new Date()): Message {
  const at = now.getTime();
  const id = `m${at.toString(36)}${(seq++).toString(36)}`;
  return { id, who, text, time: fmtTime(now), at };
}

/* ---------- channels ---------- */

/** All channels by id, plus the sidebar order of #channels and DMs. */
export interface Directory {
  byId: Readonly<Record<string, Channel>>;
  /** #channels: the seed's, then the user's. */
  channels: readonly string[];
  dms: readonly string[];
}

/** The first messages of a channel the user created. */
export function createdChannel(a: AddedChannel): Channel {
  return {
    id: a.id,
    e: a.e ?? DEFAULT_CHANNEL_LOOK.e,
    bg: a.bg ?? DEFAULT_CHANNEL_LOOK.bg,
    memberIds: ['me'],
    custom: true,
    msgs: [
      { id: `${a.id}:0`, div: 'Today' },
      {
        id: `${a.id}:1`,
        who: 'me',
        text: CREATED_TEXT,
        time: a.created,
        ...(a.createdAt === undefined ? {} : { at: a.createdAt }),
      },
    ],
  };
}

export function buildDirectory(
  seed: readonly Channel[],
  added: readonly AddedChannel[],
): Directory {
  const byId: Record<string, Channel> = Object.create(null);
  const channels: string[] = [];
  const dms: string[] = [];
  for (const c of [...seed, ...added.map(createdChannel)]) {
    if (byId[c.id]) continue;
    byId[c.id] = c;
    (c.dm ? dms : channels).push(c.id);
  }
  return { byId, channels, dms };
}

/** Every channel id in search order: #channels, then DMs. */
export function allIds(dir: Directory): string[] {
  return [...dir.channels, ...dir.dms];
}

/** The DM's member, for avatar and name. */
export function dmMember(ch: Channel): Member | undefined {
  return ch.dm ? MEMBERS[ch.dm] : undefined;
}

/** "general", or the member's name for a DM. */
export function channelName(ch: Channel): string {
  return dmMember(ch)?.name ?? ch.id;
}

/** "#general", or the member's name for a DM. */
export function channelTitle(ch: Channel): string {
  return ch.dm ? channelName(ch) : `#${ch.id}`;
}

export function memberCount(ch: Channel): number {
  return ch.memberIds.length;
}

/** The line under the channel name in its header. */
export function channelMeta(ch: Channel): string {
  if (ch.dm) return 'Active now';
  const count = memberCount(ch);
  return count === 1 ? '1 member' : `${count} members`;
}

/** What the user typed as a channel name, as shown while typing: lower case, dashes for spaces. */
export function typedChannelName(v: string): string {
  return v.toLowerCase().replace(/\s+/g, '-');
}

/** The channel id a typed name makes ('' if nothing usable is left). */
export function channelSlug(v: string): string {
  return typedChannelName(v)
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '');
}

/* ---------- sidebar ---------- */

export interface SidebarItem {
  id: string;
  name: string;
  e: string;
  bg: string;
  unread: number;
  /** A collapsed section still shows its unread rows. */
  visible: boolean;
}

export interface Section {
  key: SectionKey;
  title: string;
  /** Shows the + button and the "Add channel" row. */
  canAdd: boolean;
  open: boolean;
  items: SidebarItem[];
}

/** Starred (in starring order), then Channels and DMs without the starred ones. */
export function homeSections(
  dir: Directory,
  starred: readonly string[],
  open: SectionsOpen,
  unread: UnreadMap,
): Section[] {
  const isStarred = new Set(starred);
  const section = (key: SectionKey, title: string, ids: readonly string[], canAdd = false) => ({
    key,
    title,
    canAdd,
    open: open[key],
    items: ids.map((id): SidebarItem => {
      const ch = dir.byId[id]!;
      const count = unreadCount(unread, id);
      return {
        id,
        name: channelName(ch),
        e: ch.e,
        bg: ch.bg,
        unread: count,
        visible: open[key] || count > 0,
      };
    }),
  });
  const knownStarred = starred.filter((id) => dir.byId[id]);
  return [
    ...(knownStarred.length ? [section('starred', 'Starred', knownStarred)] : []),
    section(
      'channels',
      'Channels',
      dir.channels.filter((id) => !isStarred.has(id)),
      true,
    ),
    section(
      'dms',
      'Direct messages',
      dir.dms.filter((id) => !isStarred.has(id)),
    ),
  ];
}

/** "New message to…": every channel the user can post in, in sidebar order. */
export function composeTargets(dir: Directory, starred: readonly string[]): string[] {
  const known = starred.filter((id) => dir.byId[id]);
  const rest = allIds(dir).filter((id) => !known.includes(id));
  return [...known, ...rest].filter((id) => !dir.byId[id]!.readOnly);
}

export function toggleId(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/* ---------- messages ---------- */

function dayKey(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('');
}

/** Calendar days in local time, including weekends and daylight-saving changes. */
export function daysAgo(date: Date, now: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return (day(now) - day(date)) / 86_400_000;
}

export function dayLabel(date: Date, now: Date, ordinal = false): string {
  const days = daysAgo(date, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days > 1 && days < 7) return date.toLocaleDateString('en-US', { weekday: 'long' });
  const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (!ordinal) return label;
  const day = date.getDate();
  const ending = day >= 11 && day <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th');
  return label + ending;
}

/** Seed entries, then the sent log with local-date separators. */
export function channelEntries(
  ch: Channel,
  sent: readonly Message[] | undefined,
  now = new Date(),
): readonly Entry[] {
  const creation = ch.custom && lastMessage(ch, undefined);
  const datedCreation = creation && creation.at !== undefined ? creation : undefined;
  if (!sent?.length && !datedCreation) return ch.msgs;
  const entries = datedCreation ? [] : [...ch.msgs];
  const messages = datedCreation ? [datedCreation, ...(sent ?? [])] : (sent ?? []);
  const usedDays = new Set<string>();
  let previousDay = '';
  for (const message of messages) {
    const date = message.at === undefined ? now : new Date(message.at);
    const day = dayKey(date);
    if (day !== previousDay) {
      const id = `${ch.id}:d:${day}`;
      // Clock changes can revisit a day already in the log.
      entries.push({
        id: usedDays.has(day) ? `${id}:${message.id}` : id,
        div: dayLabel(date, now, true),
      });
      usedDays.add(day);
      previousDay = day;
    }
    entries.push(message);
  }
  return entries;
}

export function lastMessage(
  ch: Channel,
  sent: readonly Message[] | undefined,
): Message | undefined {
  const last = sent?.at(-1);
  if (last) return last;
  for (let i = ch.msgs.length - 1; i >= 0; i--) {
    const entry = ch.msgs[i]!;
    if (!isDivider(entry)) return entry;
  }
  return undefined;
}

/** The preview shared by lists, links and search. */
export function messagePreview(message: Message): string {
  return message.sticker ? `${message.sticker.emoji} Sticker` : message.text;
}

export function findMessage(ch: Channel, sent: SentMap, id: string): Message | undefined {
  const seeded = ch.msgs.find((entry) => entry.id === id);
  if (seeded && !isDivider(seeded)) return seeded;
  return sentMessages(sent, ch.id)?.find((message) => message.id === id);
}

export interface MessageLocation {
  channel: Channel;
  message: Message;
}

export function pictureMessages(dir: Directory, sent: SentMap): MessageLocation[] {
  const recent: MessageLocation[] = [];
  const seed: MessageLocation[] = [];
  for (const channel of Object.values(dir.byId)) {
    for (const message of sentMessages(sent, channel.id) ?? []) {
      if (message.card) recent.push({ channel, message });
    }
    for (const message of channel.msgs) {
      if (!isDivider(message) && message.card) seed.push({ channel, message });
    }
  }
  recent.sort((a, b) => (b.message.at ?? 0) - (a.message.at ?? 0));
  return [...recent, ...seed];
}

export function savedMessages(dir: Directory, sent: SentMap, ids: readonly string[]) {
  if (!ids.length) return [];
  const matches = new Map<string, MessageLocation>();
  const wanted = new Set(ids);
  for (const channel of Object.values(dir.byId)) {
    for (const entry of channel.msgs) {
      if (!isDivider(entry) && wanted.has(entry.id))
        matches.set(entry.id, { channel, message: entry });
    }
    for (const message of sentMessages(sent, channel.id) ?? []) {
      if (wanted.has(message.id)) matches.set(message.id, { channel, message });
    }
  }
  return ids.flatMap((id) => {
    const entry = matches.get(id);
    return entry ? [entry] : [];
  });
}

export function sentMessages(map: SentMap, id: string): readonly Message[] | undefined {
  return Object.hasOwn(map, id) ? map[id] : undefined;
}

/** Adds a message to a channel's sent log, keeping the newest MAX_SENT. */
export function appendSent(map: SentMap, cid: string, m: Message, cap = MAX_SENT): SentMap {
  const list = [...(sentMessages(map, cid) ?? []), m];
  return { ...map, [cid]: list.length > cap ? list.slice(-cap) : list };
}

/** Someone else's reaction on a sent message (prototype: the reaction lands with a count of 1). */
export function addReaction(map: SentMap, cid: string, mid: string, e: string): SentMap {
  const list = sentMessages(map, cid);
  if (!list?.some((m) => m.id === mid)) return map;
  return {
    ...map,
    [cid]: list.map((m) => (m.id === mid ? { ...m, reacts: { ...m.reacts, [e]: 1 } } : m)),
  };
}

/* ---------- reactions ---------- */

export interface Chip {
  e: string;
  n: number;
  /** The user's own reaction (highlighted; tapping removes it). */
  mine: boolean;
}

/** A message's reaction chips: its own counts plus the user's, in the order they were added. */
export function reactionChips(
  reacts: Reactions | undefined,
  mine: readonly string[] | undefined,
): Chip[] {
  const chips: Chip[] = [];
  const own = new Set(mine);
  for (const [e, n] of Object.entries(reacts ?? {})) {
    const m = own.has(e);
    if (n > 0 || m) chips.push({ e, n: Math.max(0, n) + (m ? 1 : 0), mine: m });
  }
  for (const e of mine ?? []) {
    if (!chips.some((c) => c.e === e)) chips.push({ e, n: 1, mine: true });
  }
  return chips;
}

export function hasMine(map: MineMap, mid: string, e: string): boolean {
  return map[mid]?.includes(e) ?? false;
}

/** Adds or removes the user's reaction `e` on message `mid`. */
export function toggleMine(map: MineMap, mid: string, e: string): MineMap {
  const list = map[mid] ?? [];
  if (!list.includes(e)) return { ...map, [mid]: [...list, e] };
  const rest = list.filter((x) => x !== e);
  const next = { ...map };
  if (rest.length) next[mid] = rest;
  else delete next[mid];
  return next;
}

/* ---------- unread ---------- */

export function seedUnread(seed: readonly Channel[]): UnreadMap {
  const u: Record<string, number> = {};
  for (const c of seed) if (c.unread) u[c.id] = c.unread;
  return u;
}

export function unreadCount(map: UnreadMap, id: string): number {
  return Object.hasOwn(map, id) ? (map[id] ?? 0) : 0;
}

/** Opening a channel reads it (same object back if it was already read). */
export function markRead(u: UnreadMap, id: string): UnreadMap {
  if (!unreadCount(u, id)) return u;
  const next = { ...u };
  delete next[id];
  return next;
}

export function bumpUnread(u: UnreadMap, id: string): UnreadMap {
  return { ...u, [id]: unreadCount(u, id) + 1 };
}

/* ---------- DMs tab ---------- */

export interface DmRow {
  id: string;
  member: Member;
  sub: string;
  time: string;
  unread: number;
}

/** Converts a seed's twelve-hour clock into minutes after midnight. */
export function clockMinutes(clock: string): number {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(clock);
  if (!match) return 0;
  return ((Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0)) * 60 + Number(match[2]);
}

function seedDmDate(ch: Channel, last: Message, now: Date): Date {
  const day = new Date(now);
  const index = ch.msgs.lastIndexOf(last);
  if (index < 0) return day;
  const divider = ch.msgs.slice(0, index).reverse().find(isDivider)?.div;
  if (divider === 'Yesterday') day.setDate(day.getDate() - 1);
  day.setHours(0, clockMinutes(last.time), 0, 0);
  return day;
}

export function dmRows(
  dir: Directory,
  sent: SentMap,
  unread: UnreadMap,
  now = new Date(),
): DmRow[] {
  const rows = dir.dms.map((id) => {
    const ch = dir.byId[id]!;
    const messages = sentMessages(sent, id);
    const last = lastMessage(ch, messages);
    const date = last && (last.at === undefined ? seedDmDate(ch, last, now) : new Date(last.at));
    return {
      at: date?.getTime() ?? -Infinity,
      actual: Boolean(messages?.length),
      today: Boolean(date && daysAgo(date, now) === 0),
      row: {
        id,
        member: dmMember(ch)!,
        sub: last ? (last.who === 'me' ? 'You: ' : '') + messagePreview(last) : '👋 Say hi',
        time: date && last ? (daysAgo(date, now) === 0 ? last.time : dayLabel(date, now)) : '',
        unread: unreadCount(unread, id),
      },
    };
  });
  const currentTime = now.getTime();
  const firstActualToday = rows.reduce(
    (first, row) => (row.actual && row.today ? Math.min(first, row.at) : first),
    currentTime,
  );
  // Illustrative clocks that haven't happened yet sort behind conversations active today.
  const sortTime = (row: (typeof rows)[number]) =>
    !row.actual && row.at > currentTime ? firstActualToday - 1 : row.at;
  return rows.sort((a, b) => sortTime(b) - sortTime(a) || b.at - a.at).map(({ row }) => row);
}
