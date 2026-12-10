import { useCallback } from 'react';
import { createStore } from '@/lib/storage';
import { usePersistentState } from '@/lib/usePersistentState';

export interface QuickSettings {
  wifi: boolean;
  /** Saved on entry to Airplane mode, until it is turned off again. */
  wifiBeforeAirplane?: boolean;
  sound: boolean;
  bt: boolean;
  airplane: boolean;
  flash: boolean;
  eye: boolean;
  dnd: boolean;
  saver: boolean;
  /** 0.35..1 */
  brightness: number;
}

export type QuickToggle = Exclude<keyof QuickSettings, 'brightness' | 'wifiBeforeAirplane'>;

export const quickStore = createStore<QuickSettings>('shell.quick', {
  version: 1,
  defaults: {
    wifi: true,
    sound: true,
    bt: false,
    airplane: false,
    flash: false,
    eye: false,
    dnd: false,
    saver: false,
    brightness: 1,
  },
});

export const MIN_BRIGHTNESS = 0.35;

export function toggleQuick(q: QuickSettings, key: QuickToggle): QuickSettings {
  const next = { ...q, [key]: !q[key] };
  if (key === 'airplane') {
    if (next.airplane) {
      next.wifiBeforeAirplane = q.wifi;
      next.wifi = false;
    } else {
      next.wifi = q.wifiBeforeAirplane ?? true;
      delete next.wifiBeforeAirplane;
    }
  }
  return next;
}

/** Quick-settings state, persisted so Sound off / brightness survive a restart. */
export function useQuickSettings() {
  const [quick, setQuick] = usePersistentState(quickStore);
  /** Flips a tile and returns its new value. */
  const toggle = useCallback(
    (key: QuickToggle): boolean => {
      const next = toggleQuick(quick, key);
      setQuick(next);
      return next[key];
    },
    [quick, setQuick],
  );
  const setBrightness = useCallback(
    (b: number) =>
      setQuick((q) => ({ ...q, brightness: Math.max(MIN_BRIGHTNESS, Math.min(1, b)) })),
    [setQuick],
  );
  return { quick, toggle, setBrightness };
}
