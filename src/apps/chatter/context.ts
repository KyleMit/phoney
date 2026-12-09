import { createContext, useContext } from 'react';
import type { ChatterActions } from './actions';

/** Chatter's actions (stable for the life of the app), for the screens below the root. */
export const ChatterContext = createContext<ChatterActions | null>(null);

export function useChatterActions(): ChatterActions {
  const a = useContext(ChatterContext);
  if (!a) throw new Error('useChatterActions() must be used inside Chatter');
  return a;
}
