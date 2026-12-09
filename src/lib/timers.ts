import { useEffect, useRef } from 'react';

/** setInterval that always calls the latest `fn`. Pass `null` to pause (e.g. when the app is hidden). */
export function useInterval(fn: () => void, ms: number | null): void {
  const saved = useRef(fn);
  useEffect(() => {
    saved.current = fn;
  });
  useEffect(() => {
    if (ms === null) return;
    const id = setInterval(() => saved.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}

/**
 * A bag of timeouts owned by a component: everything still pending is
 * cleared on unmount, so delayed callbacks never touch an unmounted app.
 */
export function useTimeouts() {
  const ids = useRef(new Set<ReturnType<typeof setTimeout>>());
  const api = useRef({
    set(fn: () => void, ms: number) {
      const id = setTimeout(() => {
        ids.current.delete(id);
        fn();
      }, ms);
      ids.current.add(id);
      return id;
    },
    clear(id: ReturnType<typeof setTimeout> | undefined) {
      if (id === undefined) return;
      clearTimeout(id);
      ids.current.delete(id);
    },
    clearAll() {
      ids.current.forEach(clearTimeout);
      ids.current.clear();
    },
  });
  useEffect(() => {
    const set = ids.current;
    return () => {
      set.forEach(clearTimeout);
      set.clear();
    };
  }, []);
  return api.current;
}
