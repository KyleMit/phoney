/** Layout metrics shared by shell JS and CSS (exposed as CSS vars on the phone root). */
export const STATUS_BAR_H = 34;
export const NAV_H = 48;
export const KEYBOARD_H = { text: 280, crossword: 196 } as const;

/** Desktop preview: the phone renders at this size with a bezel when the viewport is wider than `breakpoint`. */
export const FRAME = { w: 412, h: 892, breakpoint: 560, margin: 28 } as const;

/** Recents cards. */
export const RECENTS = { scale: 0.64, gap: 18, radius: 44 } as const;
