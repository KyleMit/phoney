import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import type { TuneId } from '@/shell/phone/types';
import { useTimeouts } from '@/lib/timers';
import { SONGS } from './data/songs';
import { nextSong } from './playback';

/** Grace after a tune's length before assuming it ended without telling us. */
const END_GRACE_MS = 500;

/**
 * Files' use of the phone's one shared tune player (Clock plays on it too):
 * songs, with the now-playing state, and video soundtracks ("clips").
 *
 * Files only stops a tune it started that may still be playing, so it never
 * cuts off another app's tune. A song keeps playing while Files is in the
 * background, like a real phone's music; it stops when Files is closed.
 */
export function useAudio() {
  const phone = usePhone();
  const timeouts = useTimeouts();
  const [song, setSong] = useState<TuneId | null>(null);
  // The tune Files started, while it may still be playing (`song` null for a clip).
  const current = useRef<{ token: number; song: TuneId | null } | null>(null);
  const tokens = useRef(0);
  const fallback = useRef<ReturnType<typeof setTimeout>>(undefined);

  const start = useCallback(
    (tune: TuneId, asSong: boolean) => {
      const token = ++tokens.current;
      const ended = () => {
        if (current.current?.token !== token) return;
        current.current = null;
        timeouts.clear(fallback.current);
        setSong(null);
      };
      current.current = { token, song: asSong ? tune : null };
      setSong(asSong ? tune : null);
      timeouts.clear(fallback.current);
      const secs = phone.playTune(tune, ended);
      // The shell drops `onEnd` when another app's tune replaces ours; this
      // still clears the now-playing bar once the song would have finished.
      if (secs > 0) fallback.current = timeouts.set(ended, secs * 1000 + END_GRACE_MS);
    },
    [phone, timeouts],
  );

  const stop = useCallback(() => {
    timeouts.clear(fallback.current);
    if (current.current) {
      current.current = null;
      phone.stopTune();
    }
    setSong(null);
  }, [phone, timeouts]);

  /** Audio rows: play a song, or stop it if it's the one playing. */
  const toggleSong = useCallback(
    (id: TuneId) => {
      phone.sound('tap');
      if (current.current?.song === id) stop();
      else start(id, true);
    },
    [phone, start, stop],
  );

  /** Now-playing bar ⏭. */
  const skipSong = useCallback(() => {
    const id = nextSong(SONGS, current.current?.song ?? null);
    if (!id) return;
    phone.sound('tap');
    start(id, true);
  }, [phone, start]);

  /** Now-playing bar ⏹. */
  const stopSong = useCallback(() => {
    phone.sound('tap');
    stop();
  }, [phone, stop]);

  /** A video's soundtrack (replaces any song: the phone has one player). */
  const playClip = useCallback((tune: TuneId) => start(tune, false), [start]);

  /** Stops the video soundtrack; never a song. */
  const stopClip = useCallback(() => {
    if (current.current && current.current.song === null) stop();
  }, [stop]);

  // Closing Files (swiped away in Recents) stops what it was playing.
  useEffect(
    () => () => {
      if (current.current) phone.stopTune();
    },
    [phone],
  );

  return useMemo(
    () => ({ song, toggleSong, skipSong, stopSong, playClip, stopClip }),
    [song, toggleSong, skipSong, stopSong, playClip, stopClip],
  );
}

export type FilesAudio = ReturnType<typeof useAudio>;
