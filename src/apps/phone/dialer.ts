/** Keypad number logic (no React). */

/** The keypad stops accepting digits after this many. */
export const MAX_DIGITS = 15;

/**
 * Formats typed digits as a US number while dialing:
 * "555" · "(555) 201" · "(555) 201-4477" · "1 (555) 201-4477".
 * Anything with * or #, or longer than 11 digits, is shown as typed.
 */
export function fmtNum(d: string): string {
  if (!d) return '';
  if (/[*#]/.test(d) || d.length > 11) return d;
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  if (d.length <= 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d[0]} (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}`;
}

/** Font size of the number on the keypad: smaller once it gets long. */
export function numFontSize(num: string): number {
  return num.length > 11 ? 28 : 36;
}

export function appendDigit(num: string, d: string): string {
  return num.length < MAX_DIGITS ? num + d : num;
}

/** A made-up 555 number for a contact saved without one. */
export function randomNumber(rand: () => number = Math.random): string {
  return '555' + String(1000000 + Math.floor(rand() * 8999999)).slice(0, 7);
}
