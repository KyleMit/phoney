import { describe, expect, it } from 'vitest';
import { buildRows, keyAt } from './keys';

const base = { enter: 'return', upper: false, shift: false, caps: false, capNext: false } as const;

describe('buildRows', () => {
  it('text layout: 4 rows, digits as superscripts, emoji bottom-left', () => {
    const rows = buildRows({ ...base, variant: 'text' });
    expect(rows).toHaveLength(4);
    expect(rows[0]!.keys.map((k) => k.sup).join('')).toBe('1234567890');
    expect(rows[3]!.keys[0]!.id).toBe('emoji');
    expect(rows[2]!.keys[0]!.id).toBe('shift');
  });

  it('crossword layout: 3 rows, upper case, ••• instead of shift, no digits', () => {
    const rows = buildRows({ ...base, variant: 'crossword', upper: true });
    expect(rows).toHaveLength(3);
    expect(rows[2]!.keys[0]!.id).toBe('more');
    expect(rows[0]!.keys[0]!.label).toBe('Q');
    expect(rows.flatMap((r) => r.keys).some((k) => k.sup)).toBe(false);
  });

  it('enter key reflects the requested action; send is accented', () => {
    const enter = (e: 'send' | 'search') =>
      buildRows({ ...base, variant: 'text', enter: e })[3]!.keys.at(-1)!;
    expect(enter('send')).toMatchObject({ icon: 'send', accent: true });
    expect(enter('search')).toMatchObject({ icon: 'search', accent: false });
  });

  it('shows caps lock icon when caps is on', () => {
    const shift = buildRows({ ...base, variant: 'text', caps: true })[2]!.keys[0]!;
    expect(shift).toMatchObject({ icon: 'keyboard_capslock', active: true });
  });
});

describe('keyAt', () => {
  const keys = [
    { id: 'a', x: 0, y: 0, w: 40, h: 50 },
    { id: 'b', x: 46, y: 0, w: 40, h: 50 },
    { id: 'c', x: 0, y: 57, w: 40, h: 50 },
  ];
  it('picks the nearest key, including touches in gaps', () => {
    expect(keyAt(keys, 10, 10)!.id).toBe('a');
    expect(keyAt(keys, 44, 25)!.id).toBe('b');
    expect(keyAt(keys, 20, 54)!.id).toBe('c');
  });
  it('returns null when there are no keys', () => {
    expect(keyAt([], 1, 1)).toBeNull();
  });
});
