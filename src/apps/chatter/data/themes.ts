/** Per-chat themes (info sheet → Theme), applied as CSS custom properties on the thread. */

export interface ChatTheme {
  name: string;
  /** Message area background. */
  bg: string;
  /** Header bar. */
  head: string;
  /** Composer bar and effects tray. */
  bar: string;
  /** My bubbles. */
  out: string;
  outTop: string;
  outBottom: string;
  /** Their bubbles. */
  in: string;
  accent: string;
  /** Secondary text (status, dates, group names). */
  sub: string;
  /** Composer field. */
  field: string;
}

export const THEMES = {
  classic: {
    name: 'Classic',
    bg: '#ffffff',
    head: '#ffffff',
    bar: '#ffffff',
    out: '#2f6fed',
    outTop: '#a33cff',
    outBottom: '#2f6fed',
    in: '#f0f0f3',
    accent: '#2f6fed',
    sub: '#65676b',
    field: '#f0f2f5',
  },
  lavender: {
    name: 'Lavender',
    bg: 'linear-gradient(180deg,#bfe0f5 0%,#cfcbf2 55%,#b9c5f2 100%)',
    head: '#bde0f5',
    bar: '#b9c5f2',
    out: '#2a72c4',
    outTop: '#6a5acd',
    outBottom: '#2a72c4',
    in: '#e6e3f7',
    accent: '#2a72c4',
    sub: '#3a5f93',
    field: '#f7f7fb',
  },
  sunset: {
    name: 'Sunset',
    bg: 'linear-gradient(180deg,#ffe3c8 0%,#ffc9d2 100%)',
    head: '#ffe3c8',
    bar: '#ffc9d2',
    out: '#e8553a',
    outTop: '#d64534',
    outBottom: '#c2335f',
    in: '#fff4ec',
    accent: '#d9482f',
    sub: '#9b4a3a',
    field: '#fffaf6',
  },
  mint: {
    name: 'Mint',
    bg: 'linear-gradient(180deg,#d9f7ea 0%,#c4eee8 100%)',
    head: '#d9f7ea',
    bar: '#c4eee8',
    out: '#178a5f',
    outTop: '#178a5f',
    outBottom: '#0f6e4b',
    in: '#f2fbf6',
    accent: '#127a53',
    sub: '#2f6b55',
    field: '#f9fffc',
  },
  berry: {
    name: 'Berry',
    bg: 'linear-gradient(180deg,#f3d6f7 0%,#fbe8da 100%)',
    head: '#f3d6f7',
    bar: '#fbe8da',
    out: '#8e44c4',
    outTop: '#9b4fd0',
    outBottom: '#7d38b3',
    in: '#fdf2fd',
    accent: '#7d38b3',
    sub: '#7a4f8f',
    field: '#fffafd',
  },
} as const satisfies Record<string, ChatTheme>;

export type ThemeId = keyof typeof THEMES;

export const THEME_ORDER: readonly ThemeId[] = ['classic', 'lavender', 'sunset', 'mint', 'berry'];

export const isThemeId = (x: unknown): x is ThemeId => typeof x === 'string' && x in THEMES;

/** Quick-reaction choices (the big emoji on the send button when the field is empty). */
export const QUICKS: readonly string[] = ['👍', '💜', '❤️', '😂', '🐶', '🌈'];

export const VANISH_THEME: ChatTheme = {
  name: 'Vanish mode',
  bg: '#111214',
  head: '#17181c',
  bar: '#17181c',
  out: '#6f53ff',
  outTop: '#8a5cff',
  outBottom: '#5b4bff',
  in: '#2a2c31',
  accent: '#b9a4ff',
  sub: '#b0b3b8',
  field: '#24262b',
};
