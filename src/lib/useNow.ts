import { useSyncExternalStore } from 'react';

/**
 * A shared wall clock that ticks once per minute, aligned to the minute
 * boundary. Only components that display the time re-render.
 */
let now = new Date();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function schedule() {
  const ms = 60_000 - (Date.now() % 60_000) + 50;
  timer = setTimeout(() => {
    now = new Date();
    listeners.forEach((l) => l());
    schedule();
  }, ms);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    now = new Date();
    schedule();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearTimeout(timer);
  };
}

const getSnapshot = () => now;

export function useNow(): Date {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
