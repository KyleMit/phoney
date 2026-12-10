import { beforeEach, describe, expect, it } from 'vitest';
import { LAUNCHER_DOCK, LAUNCHER_GRID } from '@/apps/registry';
import { launcherLayoutStore, moveLauncherTile } from './layoutStore';

const defaults = { grid: [...LAUNCHER_GRID], dock: [...LAUNCHER_DOCK] };
const grid = (index: number) => ({ zone: 'grid', index }) as const;
const dock = (index: number) => ({ zone: 'dock', index }) as const;

beforeEach(() => launcherLayoutStore.reset());

describe('launcherLayoutStore', () => {
  it('saves a moved tile through a fresh read', () => {
    const layout = moveLauncherTile(launcherLayoutStore.get(), grid(2), grid(0));
    launcherLayoutStore.set(layout);
    expect(launcherLayoutStore.get()).toEqual(layout);
    expect(launcherLayoutStore.get().grid[0]).toBe('mochi');
  });

  it.each([
    { v: 0, d: { ...defaults, dock: ['chatter', 'drawer', 'phone'] } },
    { v: 1, d: { grid: defaults.grid } },
    { v: 1, d: { ...defaults, grid: defaults.grid.slice(1) } },
    { v: 1, d: { ...defaults, grid: ['puzzles', ...defaults.grid.slice(2), 'puzzles'] } },
    { v: 1, d: { ...defaults, grid: ['unknown', ...defaults.grid.slice(1)] } },
    { v: 1, d: { ...defaults, dock: ['drawer', 'phone', 'chatter'] } },
    { v: 1, d: { ...defaults, dock: ['phone', 'drawer'] } },
  ])('returns the default order for invalid saved data (%#)', (saved) => {
    localStorage.setItem(launcherLayoutStore.key, JSON.stringify(saved));
    expect(launcherLayoutStore.get()).toEqual(defaults);
  });

  it('returns the default order for malformed JSON', () => {
    localStorage.setItem(launcherLayoutStore.key, '{');
    expect(launcherLayoutStore.get()).toEqual(defaults);
  });
});

describe('moveLauncherTile', () => {
  it('inserts into the grid in either direction, shifting the intervening apps', () => {
    const layout = launcherLayoutStore.get();
    const moved = moveLauncherTile(layout, grid(2), grid(0));
    expect(moved.grid.slice(0, 4)).toEqual(['mochi', 'puzzles', 'littlelog', 'hubbub']);
    expect(moveLauncherTile(moved, grid(0), grid(2))).toEqual(defaults);
    expect(layout).toEqual(defaults);
  });

  it('swaps tiles between the grid and dock in either direction', () => {
    const layout = launcherLayoutStore.get();
    const moved = moveLauncherTile(layout, grid(2), dock(0));
    expect(moved.grid[2]).toBe('phone');
    expect(moved.dock).toEqual(['mochi', 'drawer', 'chatter']);
    expect(moveLauncherTile(moved, dock(0), grid(2))).toEqual(defaults);
    expect(layout).toEqual(defaults);
  });

  it('swaps the dock sides and keeps the middle slot pinned', () => {
    const layout = launcherLayoutStore.get();
    expect(moveLauncherTile(layout, dock(0), dock(2)).dock).toEqual(['chatter', 'drawer', 'phone']);
    expect(moveLauncherTile(layout, dock(1), grid(0))).toBe(layout);
    expect(moveLauncherTile(layout, grid(0), dock(1))).toBe(layout);
  });

  it('returns the original layout for missing slots or the same slot', () => {
    const layout = launcherLayoutStore.get();
    expect(moveLauncherTile(layout, grid(-1), dock(0))).toBe(layout);
    expect(moveLauncherTile(layout, grid(0), grid(layout.grid.length))).toBe(layout);
    expect(moveLauncherTile(layout, grid(0), grid(0))).toBe(layout);
  });
});
