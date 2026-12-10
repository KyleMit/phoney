import { useEffect, useState } from 'react';
import { createStore } from '@/lib/storage';

interface BatteryStatus {
  level: number;
  charging: boolean;
}

interface SimulatedBattery extends BatteryStatus {
  /** The last level change, in wall-clock milliseconds. */
  at: number;
}

interface BatteryManager extends EventTarget, BatteryStatus {}

const MIN_LEVEL = 15;
const MAX_LEVEL = 100;
const MINUTE_MS = 60_000;
const MAX_ELAPSED_MS = 24 * 60 * MINUTE_MS;

const batteryStore = createStore<SimulatedBattery>('shell.battery', {
  version: 1,
  defaults: { level: 87, charging: false, at: 0 },
  validate(value) {
    if (!value || typeof value !== 'object') return false;
    const { level, charging, at } = value as Partial<SimulatedBattery>;
    return (
      typeof level === 'number' &&
      Number.isInteger(level) &&
      level >= MIN_LEVEL &&
      level <= MAX_LEVEL &&
      typeof charging === 'boolean' &&
      typeof at === 'number' &&
      Number.isFinite(at) &&
      at >= 0
    );
  },
});

const stepDuration = (charging: boolean) => (charging ? MINUTE_MS : 4 * MINUTE_MS);

function advanceSimulation(saved: SimulatedBattery, now: number): SimulatedBattery {
  let { level, charging } = saved;
  if (level === MIN_LEVEL) charging = true;
  if (level === MAX_LEVEL) charging = false;

  let elapsed = saved.at === 0 ? 0 : Math.max(0, Math.min(now - saved.at, MAX_ELAPSED_MS));
  let duration = stepDuration(charging);
  while (elapsed >= duration) {
    elapsed -= duration;
    level += charging ? 1 : -1;
    if (level === MIN_LEVEL) charging = true;
    if (level === MAX_LEVEL) charging = false;
    duration = stepDuration(charging);
  }
  // Any partial step still counts toward the next change after a reload.
  return { level, charging, at: now - elapsed };
}

function watchSimulation(onChange: (battery: BatteryStatus) => void): () => void {
  let saved = batteryStore.get();
  let timer: ReturnType<typeof setTimeout>;

  const tick = () => {
    clearTimeout(timer);
    const now = Date.now();
    saved = advanceSimulation(saved, now);
    const { level, charging, at } = saved;
    batteryStore.set(saved);
    onChange({ level, charging });
    timer = setTimeout(tick, at + stepDuration(charging) - now);
  };
  const onVisibility = () => {
    if (!document.hidden) tick();
  };

  tick();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

/** Reflects the device battery when supported, or a persistent pretend day. */
export function useBattery(): BatteryStatus {
  const [battery, setBattery] = useState<BatteryStatus>(() => {
    const { level, charging } = advanceSimulation(batteryStore.get(), Date.now());
    return { level, charging };
  });

  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    const update = (next: BatteryStatus) => {
      setBattery((current) =>
        current.level === next.level && current.charging === next.charging ? current : next,
      );
    };
    const fallback = () => {
      if (!disposed) stop = watchSimulation(update);
    };
    const { getBattery } = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManager>;
    };

    if (typeof getBattery !== 'function') {
      fallback();
    } else {
      void Promise.resolve()
        .then(() => getBattery.call(navigator))
        .then((manager) => {
          if (disposed) return;
          const refresh = () =>
            update({ level: Math.round(manager.level * 100), charging: manager.charging });
          refresh();
          manager.addEventListener('levelchange', refresh);
          manager.addEventListener('chargingchange', refresh);
          stop = () => {
            manager.removeEventListener('levelchange', refresh);
            manager.removeEventListener('chargingchange', refresh);
          };
        }, fallback);
    }

    return () => {
      disposed = true;
      stop?.();
    };
  }, []);

  return battery;
}
