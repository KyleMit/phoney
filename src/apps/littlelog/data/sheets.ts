import type { SettingKey, SheetRowData } from '../types';

/** Inbox messages (prototype `INBOX`). */
export const INBOX: readonly SheetRowData[] = [
  { e: '📊', label: 'Your weekly report is ready', sub: 'Tap to see how sleep went this week' },
  { e: '💡', label: 'New tip: wind-down time', sub: 'Quiet play before naps helps' },
  { e: '🎉', label: 'Milestone reminder', sub: 'Has baby started clapping yet?' },
];

export const FAQ: readonly SheetRowData[] = [
  { e: '❓', label: 'How do I start a timer?', sub: 'Tap the big START button.' },
  { e: '✏️', label: 'Can I set times myself?', sub: 'Yes! Tap “Set time” on each row.' },
];

export const SETTINGS: readonly { key: SettingKey; label: string }[] = [
  { key: 'sounds', label: 'Sounds' },
  { key: 'reminders', label: 'Reminders' },
  { key: 'metric', label: 'Metric units' },
];
