/** Crew's data model. Content lives in data/*.ts; logic in model.ts, replies.ts, search.ts. */

export type MemberId = 'bear' | 'bunny' | 'owl' | 'fox' | 'frog' | 'panda' | 'me';

export interface Member {
  name: string;
  /** Avatar emoji, drawn on `bg`. */
  e: string;
  bg: string;
}

/** Emoji -> count. */
export type Reactions = Readonly<Record<string, number>>;

/** Offline artwork for a picture, playroom location or calendar preview. */
export interface LinkCard {
  title: string;
  src: string;
  /** Big emoji on the `bg` gradient. */
  e: string;
  bg: string;
}

export interface Sticker {
  emoji: string;
  bg?: string;
  anim?: string;
}

export interface Message {
  /** Unique across all channels: user reactions are saved by message id. */
  id: string;
  who: MemberId;
  text: string;
  /** Already formatted ("9:30 AM"). */
  time: string;
  /** Epoch milliseconds, absent in the seed and older saved messages. */
  at?: number;
  card?: LinkCard;
  sticker?: Sticker;
  reacts?: Reactions;
}

/** A day pill between messages ("Today"). */
export interface Divider {
  id: string;
  div: string;
}

export type Entry = Message | Divider;

export interface Channel {
  /** Also the #name for channels. */
  id: string;
  /** Emoji and offline tile color. */
  e: string;
  bg: string;
  memberIds: readonly MemberId[];
  custom?: true;
  /** Shows "Only some people can post." instead of the composer. */
  readOnly?: boolean;
  /** Unread count the phone starts with. */
  unread?: number;
  /** A direct message with this member, instead of a #channel. */
  dm?: MemberId;
  msgs: readonly Entry[];
}

/** A channel the user created (persisted). */
export interface AddedChannel {
  id: string;
  /** When it was created ("1:51 PM"), for its first message. */
  created: string;
  createdAt?: number;
  e?: string;
  bg?: string;
}

/** Messages sent in each channel (the user's and the replies they got), by channel id. */
export type SentMap = Readonly<Record<string, readonly Message[]>>;

/** Reactions the user added, by message id. */
export type MineMap = Readonly<Record<string, readonly string[]>>;

/** Unread counts by channel id. */
export type UnreadMap = Readonly<Record<string, number>>;

export type SectionKey = 'starred' | 'channels' | 'dms';
export type SectionsOpen = Record<SectionKey, boolean>;

export const TABS = ['home', 'dms', 'activity', 'search', 'you'] as const;
export type Tab = (typeof TABS)[number];

export type QuickLabel = 'Catch up' | 'To-dos' | 'Saved';

/** Which bottom sheet is open (prototype `sheet`). */
export type SheetId =
  'ws' | 'recent' | 'status' | 'compose' | 'attach' | 'info' | 'react' | 'add' | `q-${QuickLabel}`;

/** What notifications (or other apps) can open Crew with. */
export interface CrewIntent {
  /** A channel id: opens that channel. */
  chan?: string;
  msg?: string;
}

export interface MessageAnchor {
  chan: string;
  msg: string;
  seq: number;
}

export interface PictureSource {
  element: HTMLElement;
  rect: DOMRect;
}

export interface ActivityItem {
  id: string;
  kind: 'reply' | 'react' | 'post';
  who: MemberId;
  chan: string;
  msg: string;
  text: string;
  emoji?: string;
  at: number;
  seen: boolean;
}

export interface ReactionEffect {
  emoji: string;
  kind: 'add' | 'remove';
  seq: number;
  previous?: { n: number; mine: boolean; index?: number };
}
