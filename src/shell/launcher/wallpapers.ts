import { createStore } from '@/lib/storage';

export interface Wallpaper {
  a: string;
  b: string;
  line: string;
  c: string;
}

export const WALLPAPERS = {
  Geometric: { a: '#37474f', b: '#a1887f', line: '#b2ebf2', c: '#26c6da' },
  Berry: { a: '#4a2c4f', b: '#c97b8e', line: '#ffe0cc', c: '#f4a88c' },
  Forest: { a: '#2e3d35', b: '#8c9a5b', line: '#f1f8e0', c: '#8bc34a' },
  Night: { a: '#121a2c', b: '#2c3a6b', line: '#a5b4fc', c: '#5262b8' },
} as const satisfies Record<string, Wallpaper>;

export type WallpaperName = keyof typeof WALLPAPERS;

export function isWallpaperName(x: unknown): x is WallpaperName {
  return typeof x === 'string' && Object.hasOwn(WALLPAPERS, x);
}
export const wallpaperStore = createStore<WallpaperName>('shell.wallpaper', {
  version: 1,
  defaults: 'Geometric',
  validate: isWallpaperName,
});
