import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { AppId, AppProps, LauncherId, StatusTone } from '@/shell/phone/types';
import type { IconName } from '@/shell/iconNames';

export interface AppShortcut {
  label: string;
  icon: IconName;
  intent: object;
}

export interface AppMeta {
  name: string;
  /** App background (also the layer colour while the app's code loads). */
  bg: string;
  /** Nav bar background/foreground while the app is in front. */
  nav: string;
  navFg?: string;
  /** Default status-bar icon tone; apps can change it per screen with phone.setTone. */
  tone: StatusTone;
  shortcuts?: readonly AppShortcut[];
}

export const APPS: Record<AppId, AppMeta> = {
  phone: { name: 'Phone', nav: '#ffffff', tone: 'dark', bg: '#ffffff' },
  chatter: { name: 'Chatter', nav: '#ffffff', tone: 'dark', bg: '#ffffff' },
  hubbub: { name: 'Hubbub', nav: '#ffffff', tone: 'dark', bg: '#ffffff' },
  puzzles: { name: 'Puzzles', nav: '#f7f7f7', tone: 'dark', bg: '#f7f7f7' },
  littlelog: { name: 'Little Log', nav: '#ffffff', tone: 'dark', bg: '#ffffff' },
  crew: { name: 'Crew', nav: '#ffffff', tone: 'light', bg: '#ffffff' },
  clock: {
    name: 'Clock',
    nav: '#1e1f22',
    navFg: '#e3e3e3',
    tone: 'light',
    bg: '#1c1c1f',
    shortcuts: [
      { label: 'Alarms', icon: 'alarm', intent: { tab: 'alarms' } },
      { label: 'Timer', icon: 'hourglass_top', intent: { tab: 'timers' } },
      { label: 'Stopwatch', icon: 'timer', intent: { tab: 'stopwatch' } },
    ],
  },
  calculator: { name: 'Calculator', nav: '#f5f0ee', tone: 'dark', bg: '#f5f0ee' },
  files: { name: 'Files', nav: '#f4f2f2', tone: 'dark', bg: '#f4f2f2' },
  mochi: { name: 'Mochi', nav: '#bfe9ef', navFg: '#2d5258', tone: 'dark', bg: '#c6eef4' },
};

/** Launcher layout. */
export const LAUNCHER_GRID: readonly LauncherId[] = [
  'puzzles',
  'littlelog',
  'mochi',
  'hubbub',
  'crew',
  'files',
  'clock',
  'calculator',
];
export const LAUNCHER_DOCK: readonly LauncherId[] = ['phone', 'drawer', 'chatter'];

export function appName(id: LauncherId): string {
  return id === 'drawer' ? 'Apps' : APPS[id].name;
}

// Each app's intent type is its own business; the registry only needs "some app".
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyApp = ComponentType<AppProps<any>>;

/**
 * Apps are code-split: each loads on first open (from the precache, so this
 * works offline) and keeps the initial bundle small on low-end phones.
 */
export const APP_COMPONENTS: Record<AppId, LazyExoticComponent<AnyApp>> = {
  phone: lazy(() => import('./phone')),
  chatter: lazy(() => import('./chatter')),
  hubbub: lazy(() => import('./hubbub')),
  puzzles: lazy(() => import('./puzzles')),
  littlelog: lazy(() => import('./littlelog')),
  crew: lazy(() => import('./crew')),
  clock: lazy(() => import('./clock')),
  calculator: lazy(() => import('./calculator')),
  files: lazy(() => import('./files')),
  mochi: lazy(() => import('./mochi')),
};
