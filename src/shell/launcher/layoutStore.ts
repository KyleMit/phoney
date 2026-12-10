import { LAUNCHER_DOCK, LAUNCHER_GRID } from '@/apps/registry';
import { createStore } from '@/lib/storage';
import { APP_IDS, type LauncherId } from '../phone/types';

export interface LauncherLayout {
  grid: LauncherId[];
  dock: LauncherId[];
}

export interface LauncherSlot {
  zone: 'grid' | 'dock';
  index: number;
}

const launcherIds = new Set<unknown>([...APP_IDS, 'drawer']);

function validateLayout(value: unknown): value is LauncherLayout {
  if (value === null || typeof value !== 'object' || !('grid' in value) || !('dock' in value)) {
    return false;
  }
  const { grid, dock } = value;
  if (!Array.isArray(grid) || !Array.isArray(dock) || dock.length !== 3 || dock[1] !== 'drawer') {
    return false;
  }
  const ids: unknown[] = [...grid, ...dock];
  return (
    ids.length === launcherIds.size &&
    new Set(ids).size === ids.length &&
    ids.every((id) => launcherIds.has(id))
  );
}

export const launcherLayoutStore = createStore<LauncherLayout>('shell.layout', {
  version: 1,
  defaults: { grid: [...LAUNCHER_GRID], dock: [...LAUNCHER_DOCK] },
  validate: validateLayout,
});

export function moveLauncherTile(
  layout: LauncherLayout,
  from: LauncherSlot,
  to: LauncherSlot,
): LauncherLayout {
  const source = layout[from.zone][from.index];
  const target = layout[to.zone][to.index];
  if (!source || !target || source === target || source === 'drawer' || target === 'drawer') {
    return layout;
  }

  const grid = [...layout.grid];
  if (from.zone === 'grid' && to.zone === 'grid') {
    grid.splice(from.index, 1);
    grid.splice(to.index, 0, source);
    return { ...layout, grid };
  }

  const next = { grid, dock: [...layout.dock] };
  next[from.zone][from.index] = target;
  next[to.zone][to.index] = source;
  return next;
}
