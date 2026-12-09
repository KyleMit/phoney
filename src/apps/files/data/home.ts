import type { IconName } from '@/shell/iconNames';
import type { ListScreen } from '../types';

/** The category grid on Home. A category shows an icon, or `text` (APK). */
export interface Category {
  screen: ListScreen;
  label: string;
  color: string;
  icon?: IconName;
  text?: string;
}

export const CATEGORIES: readonly Category[] = [
  { screen: 'downloads', icon: 'download', label: 'Downloads', color: '#3ab0a2' },
  { screen: 'docs', icon: 'description', label: 'Docs', color: '#f2b705' },
  { screen: 'images', icon: 'image', label: 'Images', color: '#ef5f86' },
  { screen: 'audio', icon: 'music_note', label: 'Audio', color: '#7c6cf2' },
  { screen: 'videos', icon: 'smart_display', label: 'Videos', color: '#7d5fff' },
  { screen: 'apk', text: 'APK', label: 'Install files', color: '#6cbf2a' },
];

/** The pretend phone's storage, shown on the Internal storage row. */
export const DEVICE_STORAGE = { usedGB: 410.2, totalGB: 512 };

/** A row of the Storage card. Tapping toasts `toast`, or (Storage Share) looks for devices. */
export interface StorageRow {
  id: 'internal' | 'share' | 'cloud' | 'network';
  icon: IconName;
  color: string;
  title: string;
  /** Subtitle; the Internal storage row shows DEVICE_STORAGE usage and a bar instead. */
  sub?: string;
  subColor: string;
  toast?: string;
}

export const STORAGE_ROWS: readonly StorageRow[] = [
  {
    id: 'internal',
    icon: 'mobile',
    color: '#1c1b1f',
    title: 'Internal storage',
    subColor: '#3d7be0',
    toast: 'Plenty of room for fun 🎉',
  },
  {
    id: 'share',
    icon: 'cast',
    color: '#1c1b1f',
    title: 'Storage Share',
    sub: 'No devices connected. Tap to connect one.',
    subColor: '#6b6a70',
  },
  {
    id: 'cloud',
    icon: 'cloud',
    color: '#4a90e2',
    title: 'Cloud storage',
    sub: 'Not signed in',
    subColor: '#6b6a70',
    toast: 'Everything stays on this phone 😊',
  },
  {
    id: 'network',
    icon: 'dns',
    color: '#1c1b1f',
    title: 'Network storage',
    sub: 'Not connected',
    subColor: '#6b6a70',
    toast: 'No network needed here 📵',
  },
];

/** How long Storage Share "looks for nearby devices" before finding none. */
export const SHARE_SEARCH_MS = 2400;

/** The ⋮ menu. Trash puts deleted pictures back when there are any. */
export interface MenuItem {
  id: 'analysis' | 'trash' | 'settings';
  label: string;
  toast: string;
}

export const MENU: readonly MenuItem[] = [
  { id: 'analysis', label: 'Storage analysis', toast: 'Your phone is nice and tidy ✨' },
  { id: 'trash', label: 'Trash', toast: 'Trash is empty 🗑️' },
  { id: 'settings', label: 'Settings', toast: 'Settings are locked 🔒' },
];
