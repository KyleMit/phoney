/** Timer setup: the three fields, the preset pills and the number pad. */
export const FIELD_LABELS = ['Hours', 'Minutes', 'Seconds'] as const;

/** Preset pills: label and the HHMMSS digits they type. */
export const PRESETS: readonly { label: string; buf: string }[] = [
  { label: '1m', buf: '100' },
  { label: '5m', buf: '500' },
  { label: '10m', buf: '1000' },
  { label: '15m', buf: '1500' },
];

/** Number pad keys; ⌫ is the backspace key. */
export const PAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'] as const;

/** How a finished timer rings: a first buzz, then a beep + buzz every `every` ms for `forMs`. */
export const TIMER_RING = {
  firstVibe: [300, 150, 300],
  every: 1400,
  vibe: 300,
  forMs: 30_000,
} as const;

/** The notification shown when a timer finishes while Clock isn't in front. */
export const TIMER_DONE_NOTE = { title: 'Timer', text: 'Time’s up! ⏰' } as const;
