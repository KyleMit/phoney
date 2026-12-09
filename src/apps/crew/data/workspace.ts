import type { IconName } from '@/shell/iconNames';
import type { QuickLabel, SheetId } from '../types';

export const WORKSPACE = { name: 'toybox', initials: 'TB', domain: 'toybox.crew', e: '🧸' };

/** "Set a status" choices (prototype `STATUSES`); the first is the default. */
export const STATUSES: readonly { e: string; label: string }[] = [
  { e: '🌈', label: 'Happy day' },
  { e: '🍪', label: 'Snack break' },
  { e: '😴', label: 'Napping' },
  { e: '🎨', label: 'Making art' },
  { e: '🚀', label: 'On an adventure' },
];

/** The cards along the top of Home; each opens a sheet of the same name. */
export const QUICK_CARDS: readonly { icon: IconName; label: QuickLabel; sub: string }[] = [
  { icon: 'stacks', label: 'Catch up', sub: '7 new' },
  { icon: 'forum', label: 'Threads', sub: 'Caught up' },
  { icon: 'task_alt', label: 'To-dos', sub: '1 item' },
  { icon: 'bookmark', label: 'Saved', sub: '6 items' },
];

/** A row that opens a channel (or, with `chan: null`, just closes its sheet). */
export interface ShortcutRow {
  e: string;
  label: string;
  sub: string;
  chan: string | null;
}

export const QUICK_SHEETS: Readonly<Record<QuickLabel, readonly ShortcutRow[]>> = {
  'Catch up': [
    { e: '🐰', label: 'Bunny in #art-club', sub: 'Look at my rainbow painting!', chan: 'art-club' },
    { e: '🐼', label: 'Panda in #snacks', sub: 'Apple slices and cheese 🍎', chan: 'snacks' },
  ],
  Threads: [{ e: '✅', label: 'You’re all caught up', sub: 'Nice work!', chan: null }],
  'To-dos': [{ e: '🧹', label: 'Clean up toys', sub: 'Due Friday', chan: 'announcements' }],
  Saved: [
    { e: '🔭', label: 'Telescope day', sub: '#show-and-tell', chan: 'show-and-tell' },
    { e: '☔', label: 'Puddle jumping', sub: '#outside-time', chan: 'outside-time' },
  ],
};

/** The Activity tab. */
export const ACTIVITY: readonly (ShortcutRow & { chan: string })[] = [
  {
    e: '🐰',
    label: 'Bunny mentioned you in #art-club',
    sub: '“@you come see my painting!”',
    chan: 'art-club',
  },
  {
    e: '🦊',
    label: 'Fox reacted 👍 in #outside-time',
    sub: 'Bring your boots! 🥾',
    chan: 'outside-time',
  },
  {
    e: '🐼',
    label: 'Panda posted in #snacks',
    sub: 'Today’s snack: apple slices and cheese 🍎🧀',
    chan: 'snacks',
  },
];

/** The More tab: each row opens a sheet, shows a toast, or toggles notifications (that row shows On/Off). */
export type MoreAction = { sheet: SheetId } | { toast: string } | 'notifications';

export const MORE_ITEMS: readonly { e: string; title: string; sub: string; action: MoreAction }[] =
  [
    { e: '🔖', title: 'Saved items', sub: '6 items', action: { sheet: 'q-Saved' } },
    {
      e: '📁',
      title: 'Files',
      sub: 'Photos and drawings',
      action: { toast: '3 drawings saved 🎨' },
    },
    { e: '🔔', title: 'Notifications', sub: 'On', action: 'notifications' },
    {
      e: '🚪',
      title: 'Sign out',
      sub: 'of toybox',
      action: { toast: 'You can’t leave toybox 😄' },
    },
  ];

/** "Add to message": each sends its text straight away. */
export const ATTACHMENTS: readonly { e: string; label: string; text: string }[] = [
  { e: '🖼️', label: 'Photo', text: '📷 A picture of my toys!' },
  { e: '🎨', label: 'Drawing', text: '🎨 I drew a rainbow 🌈' },
  { e: '📍', label: 'Where I am', text: '📍 In the playroom' },
];
