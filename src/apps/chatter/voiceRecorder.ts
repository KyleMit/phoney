import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useAppVisible } from '@/shell/phone/context';
import { useInterval } from '@/lib/timers';
import { MAX_RECORDING_SECS } from './data/media';

const MAX_MS = MAX_RECORDING_SECS * 1000;

export interface Recording {
  state: 'recording' | 'preview';
  seed: number;
  elapsedMs: number;
}

function elapsedSince(startedAt: number) {
  return Math.min(MAX_MS, performance.now() - startedAt);
}

export function recordedSeconds(elapsedMs: number): number {
  return Math.max(1, Math.floor(elapsedMs / 1000));
}

/** Chatter simulates recording locally. Hiding the app or reaching the limit only stops it. */
export function useVoiceRecorder() {
  const visible = useAppVisible();
  const [recording, setRecording] = useState<Recording | null>(null);
  const clock = useRef<number | null>(null);
  const stop = useCallback(() => {
    if (clock.current === null) return;
    const elapsedMs = elapsedSince(clock.current);
    clock.current = null;
    setRecording((current) => current && { ...current, state: 'preview', elapsedMs });
  }, []);

  useLayoutEffect(() => {
    const stopWhenHidden = () => {
      if (!visible || document.hidden) stop();
    };
    stopWhenHidden();
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => document.removeEventListener('visibilitychange', stopWhenHidden);
  }, [stop, visible]);

  useInterval(
    () => {
      if (clock.current === null) return;
      const elapsedMs = elapsedSince(clock.current);
      if (elapsedMs >= MAX_MS) stop();
      else setRecording((current) => current && { ...current, elapsedMs });
    },
    recording?.state === 'recording' && visible ? 250 : null,
  );

  const start = useCallback(() => {
    if (clock.current !== null || !visible || document.hidden) return;
    clock.current = performance.now();
    setRecording({ state: 'recording', seed: Date.now(), elapsedMs: 0 });
  }, [visible]);

  const discard = useCallback(() => {
    clock.current = null;
    setRecording(null);
  }, []);

  const take = () => {
    if (!recording) return null;
    const elapsedMs = clock.current === null ? recording.elapsedMs : elapsedSince(clock.current);
    discard();
    return recordedSeconds(elapsedMs);
  };

  return { recording, start, stop, discard, take };
}
