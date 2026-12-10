import type { SheetId } from '../types';

export const WORKSPACE = { name: 'toybox', e: '🧸' };

/** "Set a status" choices (prototype `STATUSES`); the first is the default. */
export const STATUSES: readonly { e: string; label: string }[] = [
  { e: '🌈', label: 'Happy day' },
  { e: '🍪', label: 'Snack break' },
  { e: '😴', label: 'Napping' },
  { e: '🎨', label: 'Making art' },
  { e: '🚀', label: 'Adventure' },
];

/** The More tab: each row opens a sheet, shows a toast, or toggles notifications (that row shows On/Off). */
export type MoreAction = { sheet: SheetId } | { toast: string } | 'notifications';

export const MORE_ITEMS: readonly { e: string; title: string; sub: string; action: MoreAction }[] =
  [
    { e: '🔖', title: 'Saved items', sub: 'Saved messages', action: { sheet: 'q-Saved' } },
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
