import { useCallback, useEffect, useRef, useState } from 'react';
import type { PhoneServices, TuneId } from '@/shell/phone/types';
import { useTimeouts } from '@/lib/timers';
import type { Playing } from './types';

/** Slack after a tune's length before Clock assumes it is over. */
const END_SLACK_MS = 500;

/**
 * Clock's use of the shell's single tune player (alarm ringtone previews and
 * Sleep sounds). `playing` says what Clock started and is still playing.
 * Clock only ever stops a tune it started, so leaving Clock never cuts off
 * music another app is playing.
 */
export function useClockTune(phone: PhoneServices) {
  const [playing, setPlaying] = useState<Playing | null>(null);
  // Identifies the tune Clock started; null once it has ended or been stopped.
  const own = useRef<object | null>(null);
  const timeouts = useTimeouts();
  const fallback = useRef<ReturnType<typeof setTimeout>>(undefined);

  const play = useCallback(
    (tune: TuneId, what: Playing) => {
      const mine = {};
      const ended = () => {
        if (own.current !== mine) return;
        own.current = null;
        timeouts.clear(fallback.current);
        setPlaying(null);
      };
      own.current = mine;
      setPlaying(what);
      const secs = phone.playTune(tune, ended);
      // The shell drops onEnd when something else takes over the player (or
      // sound is muted), so also end by the clock rather than stay "playing".
      timeouts.clear(fallback.current);
      fallback.current = timeouts.set(ended, secs * 1000 + END_SLACK_MS);
    },
    [phone, timeouts],
  );

  const stop = useCallback(() => {
    timeouts.clear(fallback.current);
    if (own.current) phone.stopTune();
    own.current = null;
    setPlaying(null);
  }, [phone, timeouts]);

  useEffect(
    () => () => {
      if (own.current) phone.stopTune();
    },
    [phone],
  );

  return { playing, play, stop };
}
