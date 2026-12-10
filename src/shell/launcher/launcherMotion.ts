import type { LauncherId } from '../phone/types';
import type { LauncherLayout, LauncherSlot } from './layoutStore';

interface Position {
  x: number;
  y: number;
}

interface Bounds extends Position {
  width: number;
  height: number;
}

interface ZoneBounds {
  bounds: Bounds;
  tiles: Bounds[];
}

export type LauncherGeometry = Record<LauncherSlot['zone'], ZoneBounds>;

const ZONES = ['grid', 'dock'] as const;

export function findLauncherSlot(layout: LauncherLayout, id: LauncherId): LauncherSlot | undefined {
  for (const zone of ZONES) {
    const index = layout[zone].indexOf(id);
    if (index !== -1) return { zone, index };
  }
}

export function measureLauncherGeometry(
  launcher: HTMLDivElement,
  scale: number,
): LauncherGeometry | undefined {
  const origin = launcher.getBoundingClientRect();
  const bounds = (element: Element): Bounds => {
    const rect = element.getBoundingClientRect();
    return {
      x: (rect.left - origin.left) / scale,
      y: (rect.top - origin.top) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    };
  };

  const measureZone = (zone: LauncherSlot['zone']): ZoneBounds | undefined => {
    const group = launcher.querySelector(`[data-launcher-zone="${zone}"]`);
    if (group) return { bounds: bounds(group), tiles: Array.from(group.children, bounds) };
  };

  const grid = measureZone('grid');
  const dock = measureZone('dock');
  return grid && dock ? { grid, dock } : undefined;
}

export function nearestLauncherSlot(
  geometry: LauncherGeometry,
  x: number,
  y: number,
): LauncherSlot | undefined {
  for (const zone of ZONES) {
    const { bounds, tiles } = geometry[zone];
    if (
      x < bounds.x ||
      x > bounds.x + bounds.width ||
      y < bounds.y ||
      y > bounds.y + bounds.height
    ) {
      continue;
    }

    let index = 0;
    let closest = Infinity;
    tiles.forEach((tile, i) => {
      const distance = Math.hypot(x - (tile.x + tile.width / 2), y - (tile.y + tile.height / 2));
      if (distance < closest) {
        closest = distance;
        index = i;
      }
    });
    return { zone, index };
  }
}
