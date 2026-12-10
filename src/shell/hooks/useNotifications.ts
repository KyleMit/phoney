import { useCallback, useEffect, useState } from 'react';
import type { NotificationRequest } from '../phone/types';
import { fmtClock } from '@/lib/time';

export interface PhoneNotification extends NotificationRequest {
  id: number;
  time: string;
}

const MAX_NOTIFICATIONS = 8;
const HEADS_UP_MS = 4500;
const HEADS_UP_EXIT_MS = 300;

interface HeadsUpState {
  notification: PhoneNotification;
  leaving: boolean;
}
let nextId = 1;

/** Notification list (shown in the shade) + the transient heads-up card. */
export function useNotifications() {
  const [list, setList] = useState<PhoneNotification[]>([]);
  const [headsUp, setHeadsUp] = useState<HeadsUpState | null>(null);

  const push = useCallback((n: NotificationRequest, showHeadsUp: boolean) => {
    const item: PhoneNotification = { ...n, id: nextId++, time: fmtClock(new Date()) };
    setList((l) => [item, ...l].slice(0, MAX_NOTIFICATIONS));
    setHeadsUp(showHeadsUp ? { notification: item, leaving: false } : null);
  }, []);

  const dismissHeadsUp = useCallback((id: number) => {
    setHeadsUp((current) =>
      current?.notification.id === id && !current.leaving ? { ...current, leaving: true } : current,
    );
  }, []);

  const remove = useCallback((id: number) => {
    setList((l) => l.filter((x) => x.id !== id));
    setHeadsUp((current) => (current?.notification.id === id ? null : current));
  }, []);

  const clear = useCallback(() => setList([]), []);

  useEffect(() => {
    if (!headsUp) return;
    const next = headsUp.leaving ? null : { ...headsUp, leaving: true };
    const timer = setTimeout(
      () => setHeadsUp((current) => (current === headsUp ? next : current)),
      headsUp.leaving ? HEADS_UP_EXIT_MS : HEADS_UP_MS,
    );
    return () => clearTimeout(timer);
  }, [headsUp]);

  return {
    list,
    headsUp: headsUp?.notification ?? null,
    headsUpLeaving: headsUp?.leaving ?? false,
    dismissHeadsUp,
    push,
    remove,
    clear,
  };
}
