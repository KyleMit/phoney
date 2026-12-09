import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * A callback with a stable identity that always runs the latest `fn`.
 * For memoized children (grid cells, cards) and for handlers the shell keeps
 * (the crossword keyboard's onKey).
 */
export function useStableCallback<A extends unknown[], R>(fn: (...args: A) => R) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A): R => ref.current(...args), []);
}

type BackFn = () => boolean;

/** Provided by the app root: the open game registers how Back closes its own sheet or win card. */
export const OverlayBackContext = createContext<(fn: BackFn | null) => void>(() => {});

/**
 * Lets a game screen handle Back first (close its sheet or win card) while
 * it's mounted. Return true when something was closed; otherwise the app
 * root takes Back (leaves the game).
 */
export function useOverlayBack(handler: BackFn): void {
  const register = useContext(OverlayBackContext);
  const latest = useStableCallback(handler);
  useEffect(() => {
    register(latest);
    return () => register(null);
  }, [register, latest]);
}
