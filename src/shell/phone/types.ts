/**
 * The shell -> apps contract. Keep this stable: it is the seam between the
 * phone shell and every app, and the design prototypes code against it too.
 */

export const APP_IDS = [
  'phone',
  'chatter',
  'hubbub',
  'puzzles',
  'littlelog',
  'crew',
  'clock',
  'calculator',
  'files',
  'mochi',
] as const;

export type AppId = (typeof APP_IDS)[number];

/** Things that can sit on the launcher: real apps plus the app-drawer button. */
export type LauncherId = AppId | 'drawer';

export type StatusTone = 'light' | 'dark';

/** An intent as delivered to an app: whatever the sender passed plus a fresh `seq`. */
export type Intent<T extends object = Record<string, unknown>> = T & { seq: number };

export type DtmfKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '*' | '#';

export type SoundName =
  | 'key'
  | 'tap'
  | 'nav'
  | 'pop'
  | 'recv'
  | 'open'
  | 'swipe'
  | 'success'
  | 'coin'
  | 'error'
  | 'boing'
  | 'toggle'
  | 'notify'
  | 'ring'
  | 'ringback'
  | 'end'
  | 'alarm'
  | 'shutter'
  | 'babble'
  | 'whoosh'
  | `dtmf-${DtmfKey}`;

export type TuneId =
  'twinkle' | 'lamb' | 'macdonald' | 'row' | 'birthday' | 'bus' | 'spider' | 'lullaby';

/* ---------- keyboard ---------- */

export type KeyboardVariant = 'text' | 'crossword';
export type EnterKey = 'return' | 'send' | 'search' | 'next' | 'done';
export type KeyboardMode = 'abc' | 'emoji';

export interface RichAction {
  type: 'gif' | 'sticker';
  emoji: string;
  anim?: string;
  bg?: string;
}

/** Keyboard -> shell action protocol. */
export type KeyAction =
  | { type: 'char'; ch: string }
  | { type: 'text'; text: string }
  | { type: 'word'; word: string }
  | { type: 'replaceWord'; from: string; to: string }
  | { type: 'deleteWord'; word: string }
  | { type: 'backspace' }
  | { type: 'enter' }
  | RichAction
  | { type: 'more' }
  | { type: 'theme'; bg: string };

export interface KeyboardOptions {
  value?: string;
  variant?: KeyboardVariant;
  enter?: EnterKey;
  mode?: KeyboardMode;
  /** Max characters (default 300). */
  max?: number;
  onChange?(value: string): void;
  /** Return a string to replace the field (e.g. '' to clear it after sending). */
  onSubmit?(value: string): string | void;
  onRich?(action: RichAction): void;
  /** Raw mode (crossword): the shell skips text editing and forwards every action. */
  onKey?(action: KeyAction): void;
  onClose?(): void;
}

/* ---------- calls & notifications ---------- */

export interface CallRequest {
  id?: string;
  name: string;
  bg: string;
  emoji?: string;
  initial?: string;
  video?: boolean;
}

export interface CallLogEntry {
  id?: string;
  name: string;
  bg: string;
  label: string;
  emoji: boolean;
  dir: 'out' | 'in';
  video: boolean;
  /** When dialing began; Phone Recents uses this even before the call ends. */
  at: number;
  completed?: {
    /** When the attempt ended. */
    at: number;
    /** Connected talk time, or null if the call was ended while still ringing. */
    durationSeconds: number | null;
    /** The final mode, which may differ from the mode at dial time. */
    video?: boolean;
  };
}

export interface NotificationRequest {
  app: AppId;
  /** Post the notification without audible or haptic feedback. */
  silent?: boolean;
  title: string;
  text: string;
  intent?: object;
}

/* ---------- services ---------- */

export interface PhoneServices {
  /** Top space reserved for the simulated status bar or display cutout, in phone layout px. */
  readonly sbH: number;
  open(appId: AppId | 'drawer', intent?: object): void;
  home(): void;
  /** Nav Back calls `fn` first while the app is in front; return true if handled. */
  registerBack(appId: AppId, fn: () => boolean): void;
  openKeyboard(options: KeyboardOptions): void;
  closeKeyboard(): void;
  setKbValue(value: string): void;
  sound(name: SoundName): void;
  vibrate(pattern: number | number[]): void;
  toast(text: string): void;
  /** Heads-up + shade entry; suppressed if that app is in front. */
  notify(n: NotificationRequest): void;
  call(c: CallRequest): void;
  /** Plays a nursery tune; returns its duration in seconds. */
  playTune(id: TuneId, onEnd?: () => void): number;
  stopTune(): void;
  /** Status-bar icon colour for the app's current screen. */
  setTone(appId: AppId, tone: StatusTone): void;
  isActive(appId: AppId): boolean;
}

/** Props every app root receives. */
export interface AppProps<I extends object = Record<string, unknown>> {
  phone: PhoneServices;
  /** Top space to reserve on full-bleed screens, in phone layout px. */
  sb: number;
  intent?: Intent<I>;
}
