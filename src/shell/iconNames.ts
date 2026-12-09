import type { icons as shell } from './icons';
import type { icons as calculator } from '@/apps/calculator/icons';
import type { icons as chatter } from '@/apps/chatter/icons';
import type { icons as clock } from '@/apps/clock/icons';
import type { icons as crew } from '@/apps/crew/icons';
import type { icons as files } from '@/apps/files/icons';
import type { icons as hubbub } from '@/apps/hubbub/icons';
import type { icons as littlelog } from '@/apps/littlelog/icons';
import type { icons as mochi } from '@/apps/mochi/icons';
import type { icons as phone } from '@/apps/phone/icons';
import type { icons as puzzles } from '@/apps/puzzles/icons';

type Names<T extends readonly string[]> = T[number];

/** Every icon name the app may render: the union of every area's icons.ts list. */
export type IconName =
  | Names<typeof shell>
  | Names<typeof calculator>
  | Names<typeof chatter>
  | Names<typeof clock>
  | Names<typeof crew>
  | Names<typeof files>
  | Names<typeof hubbub>
  | Names<typeof littlelog>
  | Names<typeof mochi>
  | Names<typeof phone>
  | Names<typeof puzzles>;
