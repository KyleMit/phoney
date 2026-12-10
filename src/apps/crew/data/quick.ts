import type { IconName } from '@/shell/iconNames';
import type { QuickLabel } from '../types';

export const QUICK_CARDS: readonly {
  label: QuickLabel;
  icon: IconName;
  bg: string;
  color: string;
  suffix: string;
  empty: string;
}[] = [
  {
    label: 'Catch up',
    icon: 'stacks',
    bg: '#efe5f5',
    color: '#4a2c60',
    suffix: 'new',
    empty: 'All caught up',
  },
  {
    label: 'To-dos',
    icon: 'task_alt',
    bg: '#dcf5e6',
    color: '#1f7a4d',
    suffix: 'to do',
    empty: 'All done',
  },
  {
    label: 'Saved',
    icon: 'bookmark',
    bg: '#fdecd8',
    color: '#a35a12',
    suffix: 'saved',
    empty: 'None yet',
  },
];

export const TODOS = [
  {
    id: 'cleanup',
    e: '🧹',
    label: 'Clean up toys',
    sub: 'Due Friday · #announcements',
    chan: 'announcements',
  },
] as const;

export const DEFAULT_SAVED: readonly string[] = ['show-and-tell:1', 'outside-time:2'];
