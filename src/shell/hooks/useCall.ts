import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { CallLogEntry, CallRequest, DtmfKey, SoundName } from '../phone/types';
import { callReducer, logEntry, newCall, type CallToggle } from '../call/callState';

const MAX_LOG = 30;

interface Deps {
  sound(name: SoundName): void;
  vibrate(ms: number): void;
}

/**
 * Pretend calls: ringback -> "connected" after 3-4.5s -> ended.
 * State transitions are the pure callReducer; this hook owns the timers and sounds.
 */
export function useCall({ sound, vibrate }: Deps) {
  const [call, dispatch] = useReducer(callReducer, null);
  const [log, setLog] = useState<CallLogEntry[]>([]);
  const callRef = useRef(call);
  const currentLog = useRef<CallLogEntry | null>(null);
  useEffect(() => {
    callRef.current = call;
  });
  const timers = useRef<{
    ring?: ReturnType<typeof setInterval>;
    connect?: ReturnType<typeof setTimeout>;
    clear?: ReturnType<typeof setTimeout>;
  }>({});

  const stopTimers = useCallback(() => {
    clearInterval(timers.current.ring);
    clearTimeout(timers.current.connect);
  }, []);

  const start = useCallback(
    (req: CallRequest) => {
      if (callRef.current || currentLog.current) {
        dispatch({ type: 'start', req }); // restores a minimized call
        return;
      }
      const c = newCall(req);
      const entry = logEntry(c, Date.now());
      currentLog.current = entry;
      dispatch({ type: 'start', req });
      setLog((l) => [entry, ...l].slice(0, MAX_LOG));
      sound('ringback');
      stopTimers();
      timers.current.ring = setInterval(() => sound('ringback'), 2000);
      timers.current.connect = setTimeout(
        () => {
          clearInterval(timers.current.ring);
          if (callRef.current?.phase !== 'calling') return;
          sound('recv');
          vibrate(30);
          dispatch({ type: 'connect', now: Date.now() });
        },
        3000 + Math.random() * 1500,
      );
    },
    [sound, vibrate, stopTimers],
  );

  const end = useCallback(() => {
    stopTimers();
    const c = callRef.current;
    const entry = currentLog.current;
    if (!c || c.phase === 'ended' || !entry) return;
    currentLog.current = null;
    const at = Date.now();
    const durationSeconds =
      c.phase === 'connected' ? Math.max(0, Math.floor((at - c.t0) / 1000)) : null;
    setLog((log) =>
      log.map((item) =>
        item === entry ? { ...item, completed: { at, durationSeconds, video: c.video } } : item,
      ),
    );
    sound('end');
    vibrate(30);
    dispatch({ type: 'end' });
    clearTimeout(timers.current.clear);
    timers.current.clear = setTimeout(() => dispatch({ type: 'clear' }), 1200);
  }, [sound, vibrate, stopTimers]);

  const minimize = useCallback(() => dispatch({ type: 'minimize' }), []);
  const restore = useCallback(() => dispatch({ type: 'restore' }), []);
  const toggle = useCallback(
    (key: CallToggle) => {
      if (!callRef.current || callRef.current.phase === 'ended') return;
      sound('toggle');
      dispatch({ type: 'toggle', key });
    },
    [sound],
  );
  const dtmf = useCallback(
    (key: DtmfKey) => {
      sound(`dtmf-${key}`);
      dispatch({ type: 'dtmf', key });
    },
    [sound],
  );

  useEffect(() => {
    const t = timers.current;
    return () => {
      clearInterval(t.ring);
      clearTimeout(t.connect);
      clearTimeout(t.clear);
    };
  }, []);

  return { call, log, start, end, minimize, restore, toggle, dtmf };
}
