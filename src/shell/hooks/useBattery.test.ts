import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useBattery } from './useBattery';

const MINUTE_MS = 60_000;
const START = Date.UTC(2026, 11, 9, 12);
const KEY = 'phoney:shell.battery';

function startClock() {
  vi.useFakeTimers();
  vi.setSystemTime(START);
}

function advanceMinutes(minutes: number) {
  act(() => vi.advanceTimersByTime(minutes * MINUTE_MS));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('carries elapsed time and the current level across reloads', () => {
  startClock();
  const first = renderHook(useBattery);
  expect(first.result.current).toEqual({ level: 87, charging: false });
  first.unmount();

  vi.setSystemTime(START + 3 * MINUTE_MS);
  const reload = renderHook(useBattery);
  expect(reload.result.current.level).toBe(87);
  advanceMinutes(1);
  expect(reload.result.current.level).toBe(86);
  reload.unmount();

  const nextReload = renderHook(useBattery);
  expect(nextReload.result.current.level).toBe(86);
});

it('charges from 15 percent and resumes discharging after reaching 100', () => {
  startClock();
  const { result } = renderHook(useBattery);

  advanceMinutes((87 - 15) * 4);
  expect(result.current).toEqual({ level: 15, charging: true });
  advanceMinutes(1);
  expect(result.current).toEqual({ level: 16, charging: true });
  advanceMinutes(84);
  expect(result.current).toEqual({ level: 100, charging: false });
  advanceMinutes(4);
  expect(result.current).toEqual({ level: 99, charging: false });
});

it('applies at most 24 hours of catch-up and keeps the remaining minute', () => {
  startClock();
  renderHook(useBattery).unmount();
  vi.setSystemTime(START + 3 * 24 * 60 * MINUTE_MS);
  const { result } = renderHook(useBattery);

  expect(result.current).toEqual({ level: 46, charging: false });
  advanceMinutes(3);
  expect(result.current.level).toBe(45);
});

it('tolerates corrupt storage and reanchors after the clock moves backwards', () => {
  startClock();
  localStorage.setItem(KEY, JSON.stringify({ v: 1, d: { level: 800, charging: true, at: START } }));
  const first = renderHook(useBattery);
  expect(first.result.current).toEqual({ level: 87, charging: false });
  first.unmount();

  vi.setSystemTime(START - 2 * MINUTE_MS);
  const { result } = renderHook(useBattery);
  advanceMinutes(4);
  expect(result.current).toEqual({ level: 86, charging: false });
});

it('uses the real battery, observes both events, and detaches without persisting it', async () => {
  const manager = Object.assign(new EventTarget(), { level: 0.614, charging: true });
  const getBattery = vi.fn().mockResolvedValue(manager);
  vi.stubGlobal('navigator', { getBattery });
  const remove = vi.spyOn(manager, 'removeEventListener');
  const { result, unmount } = renderHook(useBattery);

  await act(async () => Promise.resolve());
  expect(getBattery.mock.contexts[0]).toBe(navigator);
  expect(result.current).toEqual({ level: 61, charging: true });

  manager.level = 0.629;
  act(() => manager.dispatchEvent(new Event('levelchange')));
  expect(result.current).toEqual({ level: 63, charging: true });
  manager.charging = false;
  act(() => manager.dispatchEvent(new Event('chargingchange')));
  expect(result.current).toEqual({ level: 63, charging: false });

  unmount();
  expect(remove).toHaveBeenCalledWith('levelchange', expect.any(Function));
  expect(remove).toHaveBeenCalledWith('chargingchange', expect.any(Function));
  expect(localStorage.getItem(KEY)).toBeNull();
});

it('runs the simulation if the browser rejects the battery API', async () => {
  startClock();
  vi.stubGlobal('navigator', {
    getBattery: vi.fn().mockRejectedValue(new Error('Battery unavailable')),
  });
  const { result } = renderHook(useBattery);
  await act(async () => Promise.resolve());
  advanceMinutes(4);
  expect(result.current).toEqual({ level: 86, charging: false });
});
