import { useEffect, useState } from 'react';

const RELOCK_MS = 30_000;
const EXIT_MS = 300;

type Phase = 'locked' | 'leaving' | 'unlocked';

export function useLockScreen(enabled: boolean) {
  const [phase, setPhase] = useState<Phase>(() => (enabled ? 'locked' : 'unlocked'));
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let hiddenAt = document.visibilityState === 'hidden' ? Date.now() : undefined;

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt ??= Date.now();
        return;
      }
      if (hiddenAt !== undefined && Date.now() - hiddenAt >= RELOCK_MS) {
        setCycle((n) => n + 1);
        setPhase('locked');
      }
      hiddenAt = undefined;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [enabled]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const timer = setTimeout(
      () => setPhase((current) => (current === 'leaving' ? 'unlocked' : current)),
      EXIT_MS,
    );
    return () => clearTimeout(timer);
  }, [phase]);

  return {
    cycle,
    locked: phase === 'locked',
    leaving: phase === 'leaving',
    unlock: () => setPhase((current) => (current === 'locked' ? 'leaving' : current)),
  };
}
