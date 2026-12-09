/** A thing from the shop. Bought items appear in the room at their spot. */
export interface ShopItem {
  id: string;
  emoji: string;
  name: string;
  /** Price in socks. */
  price: number;
  /** Where the emoji sits in the 360×430 room: left, top and font-size in px. */
  x: number;
  y: number;
  size: number;
  /** Bobs up and down (the balloon). */
  float?: boolean;
  /** Drawn as the striped round rug on the floor instead of as its emoji. */
  rug?: boolean;
}

/** The FOCUS! lengths offered in Settings. */
export type FocusSecs = 30 | 60 | 300;

/** A running focus session. It ends at a wall-clock time, so it's right after the screen was off. */
export interface FocusSession {
  /** Date.now() at which it's done. */
  end: number;
  /** The length it was started with (sets the reward). */
  secs: FocusSecs;
}

/* ---------- persisted state ---------- */

export interface Wallet {
  socks: number;
  scarves: number;
}
export type Coin = keyof Wallet;

export interface Room {
  /** Ids of the shop items Mochi owns (all of them are placed in the room). */
  owned: string[];
  /** Showing the garden instead of the room (only once the door is unlocked). */
  garden: boolean;
}

export interface Outfit {
  /** Body colour, one of COLORS. */
  color: string;
  /** A hat emoji from HATS ('' for none). */
  hat: string;
}

export interface Progress {
  /** Focus sessions finished; 3 unlock the door. */
  sessions: number;
  /** Socks earned by focusing, all time. */
  earned: number;
  focus: FocusSession | null;
}

export interface Settings {
  focusSecs: FocusSecs;
  /** Mochi's own sounds are off (the phone's other sounds are not affected). */
  mute: boolean;
}

/* ---------- transient ---------- */

export type SheetKind = 'shop' | 'stats' | 'style' | 'settings' | 'giveup';

/** The room's colours: the cosy room, or the garden behind the door. */
export interface RoomTheme {
  sky: string;
  wallL: string;
  wallR: string;
  floor: string;
  floorLines: string;
  glass: string;
}

/** One ✨ of the cleaning burst, in room px. */
export interface Sparkle {
  x: number;
  y: number;
  size: number;
  /** Seconds. */
  delay: number;
}

/** One sock/star falling after a focus session. */
export interface Drop {
  /** Left, in % of the screen width. */
  x: number;
  size: number;
  /** Fall time and start delay, in seconds. */
  dur: number;
  delay: number;
  emoji: string;
}

/** A batch of effects; a new `id` restarts their animations. */
export interface Burst<T> {
  id: number;
  items: readonly T[];
}
