import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastState {
  text: string;
  key: number;
}

export function useToast(durationMs = 2300) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback(
    (text: string) => {
      clearTimeout(timer.current);
      setToast({ text, key: Date.now() });
      timer.current = setTimeout(() => setToast(null), durationMs);
    },
    [durationMs],
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  return { toast, show };
}
