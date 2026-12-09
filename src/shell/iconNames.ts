import type { icons as shell } from './icons';

/** Every icon name the app may render (union of all areas' icons.ts lists). */
export type IconName = (typeof shell)[number];
