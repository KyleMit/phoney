/** Layout metrics shared by shell JS and CSS (exposed as CSS vars on the phone root). */
export const STATUS_BAR_H = 34;
export const NAV_H = 48;
export const KEYBOARD_H = { text: 280, crossword: 196 } as const;

/** Desktop preview: the phone renders at this size with a bezel when the viewport is wider than `breakpoint`. */
export const FRAME = { w: 412, h: 892, breakpoint: 560, margin: 28 } as const;

/**
 * Size and scale of the phone screen in an area of `availW` x `availH` CSS px.
 * The designs are laid out for a 412px-wide phone, so a narrower phone lays the
 * screen out at 412px and scales it down to fit: every app looks as designed
 * instead of wrapping and crowding. Wider phones use their own width.
 */
export function fitPhone(availW: number, availH: number) {
  if (availW >= FRAME.w) return { scale: 1, width: availW, height: availH };
  const scale = availW / FRAME.w;
  return { scale, width: FRAME.w, height: Math.round(availH / scale) };
}

/** Recents cards. */
export const RECENTS = { scale: 0.64, gap: 18, radius: 44 } as const;
