import { useEffect, useState } from 'react';
import { SoundEngine } from '../phone/sound';

/**
 * One SoundEngine for the life of the shell. Unlocks audio on any user
 * gesture (required by browsers, iOS especially) and suspends it while the
 * page is hidden.
 */
export function useSoundEngine(enabled: boolean): SoundEngine {
  const [engine] = useState(() => new SoundEngine());

  useEffect(() => {
    engine.setEnabled(enabled);
  }, [engine, enabled]);

  useEffect(() => {
    const unlock = () => engine.unlock();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') engine.suspend();
    };
    const opts: AddEventListenerOptions = { capture: true, passive: true };
    const events = ['pointerdown', 'touchend', 'click', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, unlock, opts));
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock, opts));
      document.removeEventListener('visibilitychange', onVisibility);
      engine.stopTune();
    };
  }, [engine]);

  return engine;
}

export function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported (iOS) */
  }
}
