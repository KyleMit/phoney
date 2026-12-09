import type { IconName } from '@/shell/iconNames';
import type { Tab } from '../types';

/** The tab Clock opens on, and where Back returns to. */
export const START_TAB: Tab = 'timers';

/** Bottom tabs: icon, tab label, and the big title over the screen. */
export const TAB_INFO: Readonly<Record<Tab, { icon: IconName; label: string; title: string }>> = {
  alarms: { icon: 'alarm', label: 'Alarms', title: 'Alarm' },
  world: { icon: 'public', label: 'World Clock', title: 'Clock' },
  timers: { icon: 'hourglass_empty', label: 'Timers', title: 'Timers' },
  stopwatch: { icon: 'timer', label: 'Stopwatch', title: 'Stopwatch' },
  bedtime: { icon: 'bed', label: 'Bedtime', title: 'Bedtime' },
};

/** The ⋮ menu: each item just shows its toast. */
export const MENU: readonly { label: string; toast: string }[] = [
  { label: 'Settings', toast: 'Settings are locked 🔒' },
  { label: 'Screen saver', toast: 'Screen saver on 🌙' },
  { label: 'Send feedback', toast: 'Thanks for the feedback! 💛' },
  { label: 'Help', toast: 'Tap the big buttons to play ⏰' },
];
