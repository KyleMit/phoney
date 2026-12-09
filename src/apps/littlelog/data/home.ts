import type { IconName } from '@/shell/iconNames';
import type { LogKind, LogScreen, Tab, TileDef } from '../types';

/** Tile geometry every tile starts from (prototype `tile()` defaults). */
const BASE = { h: 118, ix: -18, iy: -6, is: 130, tx: 120, fs: 40 } as const;

/** The home screen's tiles, row by row. */
export const TILE_ROWS: readonly (readonly TileDef[])[] = [
  [
    {
      ...BASE,
      kind: 'sleep',
      title: 'Sleep',
      bg: '#36cfe6',
      icon: 'bedtime',
      ic: '#1aa7bd',
      iy: 4,
      lines: 'inline',
    },
  ],
  [
    {
      ...BASE,
      kind: 'nursing',
      title: 'Nursing',
      bg: '#ff7a45',
      icon: 'water_drop',
      ic: '#e0562a',
      h: 132,
      is: 110,
      ix: -26,
      iy: 10,
      tx: 58,
      fs: 30,
      lines: 'stacked',
    },
    {
      ...BASE,
      kind: 'bottle',
      title: 'Bottle',
      bg: '#ff7a45',
      icon: 'baby_changing_station',
      ic: '#e0562a',
      h: 132,
      is: 96,
      ix: -22,
      iy: 18,
      tx: 66,
      fs: 30,
      lines: 'stacked',
      last: true,
      alarm: true,
    },
  ],
  [
    {
      ...BASE,
      kind: 'diaper',
      title: 'Diaper',
      bg: '#f5c93a',
      icon: 'child_care',
      ic: '#d9a812',
      lines: 'inline',
      alarm: true,
    },
  ],
  [
    {
      ...BASE,
      kind: 'milestones',
      title: 'Milestones',
      bg: '#84a5f8',
      icon: 'star',
      ic: '#5f82e0',
      lines: 'inline',
    },
  ],
  [
    {
      ...BASE,
      kind: 'bath',
      title: 'Bath',
      bg: '#2fbcc6',
      icon: 'bathtub',
      ic: '#1b97a0',
      lines: 'inline',
      alarm: true,
    },
  ],
];

/**
 * Pretend history shown on a tile until that thing is logged for the child
 * (prototype `LOG0`): [when, detail].
 */
export const SEED_LOG: Readonly<Record<LogKind, readonly [string, string]>> = {
  sleep: ['3 days ago', '1h 15m'],
  nursing: ['77 days ago', '(L) 5m, (R) 5m'],
  bottle: ['6 days ago', '4oz'],
  diaper: ['96 days ago', 'Poo'],
  bath: ['2 days ago', '15m'],
};

/** Header titles of the log screens. */
export const LOG_TITLES: Readonly<Record<LogScreen, string>> = {
  sleep: 'Add sleep',
  nursing: 'Add nursing',
  bottle: 'Add bottle',
  diaper: 'Add diaper',
  milestones: 'Milestones',
  bath: 'Add bath',
};

/** The bottom tab bar. */
export const TABS: readonly { id: Tab; icon: IconName; label: string }[] = [
  { id: 'home', icon: 'add_circle', label: 'Home' },
  { id: 'reports', icon: 'bar_chart', label: 'Reports' },
  { id: 'plans', icon: 'assignment', label: 'Sleep Plans' },
  { id: 'insights', icon: 'lightbulb', label: 'Insights' },
  { id: 'child', icon: 'face', label: 'Child' },
];
