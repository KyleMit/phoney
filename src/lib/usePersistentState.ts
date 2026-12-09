import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Store } from './storage';

/** useState backed by a versioned store (see storage.ts). Writes after each change. */
export function usePersistentState<T>(store: Store<T>): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => store.get());
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    store.set(value);
  }, [store, value]);
  return [value, setValue];
}
