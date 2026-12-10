import { isWallpaperName, type WallpaperName } from './launcher/wallpapers';

/** Shell options (the prototype's props). Set via URL, e.g. `?wallpaper=Night&statusBar=0`. */
export interface ShellConfig {
  /** Show the fake status bar (always hidden when running as an iOS home-screen app). */
  statusBar: boolean;
  /** Master switch for all sound and vibration (the shade's Sound tile also mutes). */
  sounds: boolean;
  /** Show the lock screen on launch and after a long period in the background. */
  lock: boolean;
  /** A valid URL override, when supplied. */
  wallpaper?: WallpaperName;
}

export const DEFAULT_CONFIG: ShellConfig = {
  statusBar: true,
  sounds: true,
  lock: true,
};

const off = (v: string | null) => v === '0' || v === 'false' || v === 'off';

export function parseShellConfig(search: string): ShellConfig {
  const q = new URLSearchParams(search);
  const wp = q.get('wallpaper');
  return {
    statusBar: !off(q.get('statusBar')),
    sounds: !off(q.get('sounds')),
    lock: !off(q.get('lock')),
    ...(isWallpaperName(wp) && { wallpaper: wp }),
  };
}
