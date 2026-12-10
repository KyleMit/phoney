/**
 * Chatter's message model: types, builders and the small pure helpers the
 * screens share (previews, avatars, status lines). No React in here.
 */
import { fmtClock } from '@/lib/time';
import { PEOPLE, type ChatId, type PersonId } from './data/people';
import type { ThemeId } from './data/themes';
import type { Scene } from './data/media';

export type From = 'me' | 'them';

interface MsgBase {
  /** Unique and increasing within its chat. */
  id: number;
  from: From;
  /** Sender inside a group chat. */
  who: PersonId | null;
  at: number;
  /** One reaction emoji per participant. */
  reacts: Partial<Record<PersonId, string>>;
  replyTo?: number;
  vanishing?: true;
}

/** A centred date line ("TUE AT 6:49 PM"). */
export interface DateMsg {
  id: number;
  type: 'date';
  text: string;
}
export interface TextMsg extends MsgBase {
  type: 'text';
  text: string;
  wave?: true;
  /** Quick-reaction sends are always shown big. */
  big?: boolean;
  scale?: number;
  effect?: 'balloons' | 'confetti';
  /** A snapshot of the card this message answers, even if the story changes. */
  storyReply?: { emoji: string; caption: string };
}
export interface StickerMsg extends MsgBase {
  type: 'sticker';
  emoji: string;
}
export interface GifMsg extends MsgBase {
  type: 'gif';
  emoji: string;
  anim: string;
  bg: string;
}
export interface PhotoMsg extends MsgBase {
  type: 'photo';
  bg: string;
  emoji: string;
  emoji2: string;
}
export interface VoiceMsg extends MsgBase {
  type: 'voice';
  /** Seconds. */
  dur: number;
}

export const DIE_VALUES = [1, 2, 3, 4, 5, 6] as const;
export type DieValue = (typeof DIE_VALUES)[number];

export interface DiceMsg extends MsgBase {
  type: 'dice';
  value: DieValue;
}

export type ChatMsg = TextMsg | StickerMsg | GifMsg | PhotoMsg | VoiceMsg | DiceMsg;
export type Message = DateMsg | ChatMsg;

type Unstamped<T> = T extends unknown ? Omit<T, 'id' | 'at'> : never;
/** A message before the thread reducer adds its id and send time. */
export type NewChatMsg = Unstamped<ChatMsg>;
export type NewMessage = Unstamped<Message>;

export interface Thread {
  theme: ThemeId;
  /** Quick-reaction emoji for the send button. */
  quick: string;
  /** Time label on the chat row ("8:02 AM", "Tue"). */
  time: string;
  /** Sort key: newer first. */
  ts: number;
  unread: boolean;
  pinned: boolean;
  archived: boolean;
  vanish: boolean;
  /** Highest allocated id retained when vanishing messages are removed. */
  lastId?: number;
  /** Newest vanishing message from them viewed by me. */
  vanishReadId?: number;
  deliveredId: number;
  seenId: number;
  seenBy?: Partial<Record<PersonId, number>>;
  msgs: readonly Message[];
}

export type Threads = Record<ChatId, Thread>;

/** What I just sent, as far as the auto-reply cares. */
export interface Sent {
  type: ChatMsg['type'] | 'wave';
  text?: string;
}

/* ---------- builders ---------- */

export const dateLine = (text: string): NewMessage => ({ type: 'date', text });

const messageFrom = (from: From, who: PersonId | null) => ({ from, who, reacts: {} });

export const textMsg = (from: From, text: string, who: PersonId | null = null) =>
  ({ ...messageFrom(from, who), type: 'text', text }) satisfies NewChatMsg;

export const bigMsg = (from: From, text: string, scale?: number) =>
  ({
    ...textMsg(from, text),
    big: true,
    ...(scale === undefined ? {} : { scale }),
  }) satisfies NewChatMsg;

export const waveMsg = (from: From, who: PersonId | null = null) =>
  ({ ...textMsg(from, '👋', who), wave: true }) satisfies NewChatMsg;

export const stickerMsg = (from: From, emoji: string, who: PersonId | null = null) =>
  ({ ...messageFrom(from, who), type: 'sticker', emoji }) satisfies NewChatMsg;

export const gifMsg = (
  from: From,
  g: { emoji: string; anim: string; bg: string },
  who: PersonId | null = null,
) =>
  ({
    ...messageFrom(from, who),
    type: 'gif',
    emoji: g.emoji,
    anim: g.anim,
    bg: g.bg,
  }) satisfies NewChatMsg;

export const photoMsg = (from: From, s: Scene, who: PersonId | null = null) =>
  ({
    ...messageFrom(from, who),
    type: 'photo',
    bg: s.bg,
    emoji: s.e,
    emoji2: s.e2,
  }) satisfies NewChatMsg;

export const voiceMsg = (from: From, dur: number, who: PersonId | null = null) =>
  ({ ...messageFrom(from, who), type: 'voice', dur }) satisfies NewChatMsg;

export const diceMsg = (from: From, value: DieValue, who: PersonId | null = null) =>
  ({ ...messageFrom(from, who), type: 'dice', value }) satisfies NewChatMsg;

/* ---------- helpers ---------- */

/** "8:02 AM" */
export function fmtTime(d: Date): string {
  return `${fmtClock(d)} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}

// Emoji_Component already covers ZWJ (U+200D), VS16 (U+FE0F), keycaps and skin tones.
const EMOJI_ONLY = /^[\p{Extended_Pictographic}\p{Emoji_Component}\s]+$/u;

/** Short all-emoji text ("😂", "👍👍") is shown big, without a bubble. */
export function emojiOnly(text: string | undefined): boolean {
  const s = (text ?? '').trim();
  if (!s || s.length > 16) return false;
  return EMOJI_ONLY.test(s) && !/[0-9#*]/.test(s);
}

export const isBig = (m: ChatMsg): boolean => m.type === 'text' && (!!m.big || emojiOnly(m.text));

/** Same sender as the neighbouring message (for grouping bubbles). */
export function sameSender(a: Message | undefined, b: Message | undefined): boolean {
  return (
    !!a &&
    !!b &&
    a.type !== 'date' &&
    b.type !== 'date' &&
    a.type !== 'sticker' &&
    b.type !== 'sticker' &&
    !isBig(a) &&
    !isBig(b) &&
    a.from === b.from &&
    a.who === b.who
  );
}

/** One-line description of a message (chat rows, notifications). */
export function preview(m: NewChatMsg | undefined): string {
  if (!m) return '';
  const pre = m.from === 'me' ? 'You: ' : '';
  switch (m.type) {
    case 'photo':
      return pre + '📷 Photo';
    case 'voice':
      return pre + '🎤 Voice message';
    case 'sticker':
      return pre + 'Sent a sticker ' + m.emoji;
    case 'gif':
      return pre + 'Sent a GIF';
    case 'text':
      return m.wave ? (m.from === 'me' ? 'You waved 👋' : 'Waved back 👋') : pre + m.text;
    case 'dice':
      return m.from === 'me' ? `🎲 You rolled ${m.value}` : `🎲 Rolled ${m.value}`;
  }
}

export function lastChatMsg(t: Thread): ChatMsg | undefined {
  for (let i = t.msgs.length - 1; i >= 0; i--) {
    const m = t.msgs[i]!;
    if (m.type !== 'date') return m;
  }
  return undefined;
}

/** The chat row's preview line: "Bunny: Hop hop!" in groups, "You: hi" for mine. */
export function rowPreview(t: Thread): string {
  const last = lastChatMsg(t);
  const name = last?.who && last.from === 'them' ? PEOPLE[last.who].name + ': ' : '';
  return name + preview(last);
}

export interface AvatarLook {
  bg: string;
  label: string;
  fs: number;
}

/** Avatar colour, emoji/initial and font size for a `size` px circle. */
export function avatar(id: PersonId, size: number): AvatarLook {
  const p = PEOPLE[id] ?? PEOPLE.me;
  const e = !!p.emoji;
  return {
    bg: p.bg,
    label: (e ? p.emoji : p.initial) ?? '',
    fs: Math.round(size * (e ? 0.55 : 0.42)),
  };
}

/** Presence only appears while the local user shares their active status. */
export function chatStatus(id: ChatId, active = true): string {
  const p = PEOPLE[id];
  if (p.group) {
    const member = active && p.group.find((person) => PEOPLE[person].online);
    return member ? `${PEOPLE[member].name} is active` : `${p.group.length + 1} members`;
  }
  if (!active) return '';
  return p.online ? 'Active now' : `Active ${p.ago || '2h'} ago`;
}
