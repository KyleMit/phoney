import type { EnterKey, KeyboardVariant } from '../phone/types';
import type { IconName } from '../iconNames';

export interface KeySpec {
  /** Letter ('a'..'z'), punctuation (',' '.') or a control id. */
  id: string;
  label?: string;
  icon?: IconName;
  fill?: boolean;
  /** Superscript digit (long-press inserts it). */
  sup?: string;
  flex: number;
  fontSize: number;
  special?: boolean;
  /** Highlighted (send key). */
  accent?: boolean;
  /** Shift/caps lit up. */
  active?: boolean;
}

export interface RowSpec {
  /** Horizontal padding (CSS length) — the home row is inset. */
  pad: string;
  keys: KeySpec[];
}

export const DIGIT_FOR: Readonly<Record<string, string>> = {
  q: '1',
  w: '2',
  e: '3',
  r: '4',
  t: '5',
  y: '6',
  u: '7',
  i: '8',
  o: '9',
  p: '0',
};

const ENTER_ICON: Record<EnterKey, IconName> = {
  return: 'keyboard_return',
  send: 'send',
  search: 'search',
  next: 'arrow_forward',
  done: 'check',
};

export const isLetter = (id: string) => /^[a-z]$/.test(id);
export const isPunct = (id: string) => id === ',' || id === '.';

export interface RowOptions {
  variant: KeyboardVariant;
  enter: EnterKey;
  upper: boolean;
  shift: boolean;
  caps: boolean;
  capNext: boolean;
}

/** QWERTY layout. No ?123 page (by request): digits are long-press superscripts. */
export function buildRows(o: RowOptions): RowSpec[] {
  const cross = o.variant === 'crossword';
  const fontSize = cross ? 25 : 23;
  const letter = (ch: string): KeySpec => ({
    id: ch,
    label: o.upper ? ch.toUpperCase() : ch,
    sup: cross ? undefined : DIGIT_FOR[ch],
    flex: 1,
    fontSize,
  });
  const rows: RowSpec[] = [
    { pad: '0px', keys: [...'qwertyuiop'].map(letter) },
    { pad: '4.6%', keys: [...'asdfghjkl'].map(letter) },
    {
      pad: '0px',
      keys: [
        cross
          ? { id: 'more', icon: 'more_horiz', fill: true, special: true, flex: 1.45, fontSize }
          : {
              id: 'shift',
              icon: o.caps ? 'keyboard_capslock' : 'shift',
              fill: o.shift || o.caps || o.capNext,
              active: o.shift || o.caps,
              special: true,
              flex: 1.45,
              fontSize,
            },
        ...[...'zxcvbnm'].map(letter),
        { id: 'bksp', icon: 'backspace', special: true, flex: 1.45, fontSize },
      ],
    },
  ];
  if (!cross) {
    rows.push({
      pad: '0px',
      keys: [
        { id: 'emoji', label: '😊', special: true, flex: 1.45, fontSize: 24 },
        { id: ',', label: ',', special: true, flex: 1, fontSize },
        { id: 'space', flex: 4.6, fontSize },
        { id: '.', label: '.', special: true, flex: 1, fontSize },
        {
          id: 'enter',
          icon: ENTER_ICON[o.enter],
          fill: true,
          special: true,
          accent: o.enter === 'send',
          flex: 1.45,
          fontSize,
        },
      ],
    });
  }
  return rows;
}

export interface KeyRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Nearest key to a point, weighting vertical distance a little more, so a
 * touch in a gap or slightly off a key still hits the obvious key.
 */
export function keyAt<K extends KeyRect>(keys: readonly K[], x: number, y: number): K | null {
  let best: K | null = null;
  let bestD = Infinity;
  for (const k of keys) {
    const dx = (x - (k.x + k.w / 2)) / Math.max(k.w, 30);
    const dy = (y - (k.y + k.h / 2)) / k.h;
    const d = dx * dx + dy * dy * 1.3;
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
}
