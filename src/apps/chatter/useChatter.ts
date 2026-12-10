/**
 * Chatter's app state (persisted and in-memory) plus its actions object,
 * created once so memoized screens never re-render for a new handler.
 */
import { useEffect, useState } from 'react';
import type { PhoneServices } from '@/shell/phone/types';
import { usePersistentState } from '@/lib/usePersistentState';
import { useTimeouts } from '@/lib/timers';
import { lastIds, purgeSeenVanish } from './threads';
import { menuStore, mutedStore, threadsStore, wavedStore } from './store';
import {
  CAM_START,
  LIST_START,
  createActions,
  type CamState,
  type EffectState,
  type ListState,
  type Route,
  type Seen,
  type StoryState,
  type Typing,
} from './actions';

/** All of Chatter's state, for the root to hand to its screens. */
export function useChatter(phone: PhoneServices) {
  const [threads, setThreads] = usePersistentState(threadsStore);
  const [muted, setMuted] = usePersistentState(mutedStore);
  const [menu, setMenu] = usePersistentState(menuStore);
  const [freshAfter] = useState(() => lastIds(threads));
  const [route, setRoute] = useState<Route>({ screen: 'list' });
  const [list, setList] = useState<ListState>(LIST_START);
  const [typing, setTyping] = useState<Typing>({});
  const [story, setStory] = useState<StoryState | null>(null);
  const [seen, setSeen] = useState<Seen>({});
  const [waved, setWaved] = usePersistentState(wavedStore);
  const [alertsRead, setAlertsRead] = useState(false);
  const [effect, setEffect] = useState<EffectState | null>(null);
  const [cam, setCam] = useState<CamState>(CAM_START);
  const timers = useTimeouts();
  const [actions] = useState(() =>
    createActions(phone, timers, muted, menu, waved, {
      setThreads,
      setMuted,
      setMenu,
      setRoute,
      setList,
      setTyping,
      setStory,
      setSeen,
      setWaved,
      setAlertsRead,
      setEffect,
      setCam,
    }),
  );
  useEffect(() => {
    setThreads(purgeSeenVanish);
  }, [setThreads]);
  useEffect(() => {
    window.addEventListener('pagehide', actions.flushDrafts);
    document.addEventListener('visibilitychange', actions.flushDrafts);
    return () => {
      window.removeEventListener('pagehide', actions.flushDrafts);
      document.removeEventListener('visibilitychange', actions.flushDrafts);
      actions.flushDrafts();
    };
  }, [actions]);
  return {
    actions,
    threads,
    muted,
    menu,
    freshAfter,
    route,
    list,
    typing,
    story,
    seen,
    waved,
    alertsRead,
    effect,
    cam,
  };
}
