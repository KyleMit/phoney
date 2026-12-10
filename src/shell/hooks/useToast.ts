import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastState {
  text: string;
  key: number;
  leaving: boolean;
}

const TOAST_EXIT_MS = 220;

export function useToast(durationMs = 2300) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextKey = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback(
    (text: string) => {
      clearTimeout(timer.current);
      const next = { text, key: ++nextKey.current, leaving: false };
      setToast(next);
      timer.current = setTimeout(
        () => setToast((current) => (current === next ? { ...next, leaving: true } : current)),
        durationMs,
      );
    },
    [durationMs],
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!toast?.leaving) return;
    const timeout = setTimeout(
      () => setToast((current) => (current === toast ? null : current)),
      TOAST_EXIT_MS,
    );
    return () => clearTimeout(timeout);
  }, [toast]);
  return { toast, show };
}
