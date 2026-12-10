import { useCallback, useEffect, useRef, useState } from 'react';
import type { NotificationRequest } from '../phone/types';
import { fmtClock } from '@/lib/time';

export interface PhoneNotification extends NotificationRequest {
  id: number;
  time: string;
}

const MAX_NOTIFICATIONS = 8;
const HEADS_UP_MS = 4500;
let nextId = 1;

/** Notification list (shown in the shade) + the transient heads-up card. */
export function useNotifications() {
  const [list, setList] = useState<PhoneNotification[]>([]);
  const [headsUp, setHeadsUp] = useState<PhoneNotification | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const push = useCallback((n: NotificationRequest, showHeadsUp: boolean) => {
    const item: PhoneNotification = { ...n, id: nextId++, time: fmtClock(new Date()) };
    setList((l) => [item, ...l].slice(0, MAX_NOTIFICATIONS));
    setHeadsUp(showHeadsUp ? item : null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHeadsUp(null), HEADS_UP_MS);
  }, []);

  const remove = useCallback((id: number) => {
    setList((l) => l.filter((x) => x.id !== id));
    setHeadsUp((current) => (current?.id === id ? null : current));
  }, []);

  const clear = useCallback(() => setList([]), []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { list, headsUp, push, remove, clear };
}
