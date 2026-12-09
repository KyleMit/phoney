import type { TuneId } from '@/shell/phone/types';

export const TABS = ['keypad', 'recents', 'contacts'] as const;
export type Tab = (typeof TABS)[number];
export type Screen = 'main' | 'detail' | 'new';

/** What other apps (or notifications) can open Phone with. */
export interface PhoneIntent {
  tab?: Tab;
  /** A contact id: opens that contact's detail screen. */
  contact?: string;
}

export interface Contact {
  /** Stable id; also the id calls carry into the shell's call log. */
  id: string;
  name: string;
  /** Avatar: an emoji, or else an initial, on `bg`. */
  emoji?: string;
  initial?: string;
  bg: string;
  /** Digits as typed on the keypad (formatted for display by fmtNum). */
  num: string;
  tune: TuneId;
  /** In Favorites. Seed contacts start with this; the user can toggle it. */
  fav?: boolean;
  bday?: string;
  /** Chatter chat id: Message opens that chat instead of a "sent" toast. */
  chat?: string;
}

/** A contact the user created (persisted). Always has an animal avatar. */
export interface SavedContact {
  id: string;
  name: string;
  emoji: string;
  bg: string;
  num: string;
  tune: TuneId;
}

/** Favorite toggles the user made, by contact id (overrides the seed's `fav`). */
export type FavMap = Record<string, boolean>;

/** A round avatar: a label (initial or emoji) on a colour. */
export interface Face {
  bg: string;
  label: string;
  emoji: boolean;
}

export type CallDir = 'in' | 'out' | 'missed';

/** A pretend history entry shown under the shell's real call log. */
export interface SeedCall {
  id: string;
  dir: CallDir;
  /** Already-formatted time label ("Yesterday", "Monday"). */
  time: string;
  video?: boolean;
}

export interface AvatarChoice {
  emoji: string;
  bg: string;
}
