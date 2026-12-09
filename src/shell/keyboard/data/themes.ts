export interface KeyboardTheme {
  bg: string;
  key: string;
  special: string;
  press: string;
  text: string;
  sub: string;
  line: string;
  shadow: string;
  accent: string;
  accentText: string;
}

/** Light / dark / pink. The strip's ⊞ button cycles them. */
export const KEYBOARD_THEMES: readonly KeyboardTheme[] = [
  {
    bg: '#eceef3',
    key: '#ffffff',
    special: '#d8dbe3',
    press: '#c3c7d1',
    text: '#1b1c1f',
    sub: '#6d717a',
    line: 'rgba(0,0,0,.14)',
    shadow: 'rgba(0,0,0,.10)',
    accent: '#a8c7fa',
    accentText: '#0b3d91',
  },
  {
    bg: '#1d1e22',
    key: '#3b3c41',
    special: '#2b2c31',
    press: '#5a5b61',
    text: '#f2f2f4',
    sub: '#a4a7ae',
    line: 'rgba(255,255,255,.16)',
    shadow: 'rgba(0,0,0,.5)',
    accent: '#3d5f9e',
    accentText: '#e8f0ff',
  },
  {
    bg: '#fde6ef',
    key: '#ffffff',
    special: '#f8c9dc',
    press: '#f2abc9',
    text: '#5b2140',
    sub: '#b25b83',
    line: 'rgba(91,33,64,.16)',
    shadow: 'rgba(160,40,90,.12)',
    accent: '#f59ac0',
    accentText: '#5b2140',
  },
];

/** Background of the dark theme; the nav bar switches to light icons on it. */
export const DARK_KEYBOARD_BG = '#1d1e22';
