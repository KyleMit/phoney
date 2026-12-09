import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import { useInterval, useTimeouts } from '@/lib/timers';
import type { VoiceMsg } from './model';

/** A babble plays this often while a voice note plays. */
export const BABBLE_MS = 1300;
const TICK_MS = 120;

/**
 * Voice-note playback: which message is playing, a babble every 1.3 s, and
 * stop at the end. Only counts time while the app is visible; the waveform
 * progress itself is a CSS animation (paused with the app).
 */
export function useVoicePlayer() {
  const phone = usePhone();
  const visible = useAppVisible();
  const [playing, setPlaying] = useState<{ id: number; ms: number } | null>(null);
  // Mirrors `playing` synchronously, so `toggle` can stay stable for memoized rows.
  const playingId = useRef<number | null>(null);
  const clock = useRef({ last: 0, elapsed: 0, nextBabble: BABBLE_MS });

  const stop = useCallback(() => {
    playingId.current = null;
    setPlaying(null);
  }, []);

  const toggle = useCallback(
    (m: VoiceMsg) => {
      if (playingId.current === m.id) return stop();
      playingId.current = m.id;
      clock.current = { last: Date.now(), elapsed: 0, nextBabble: BABBLE_MS };
      setPlaying({ id: m.id, ms: m.dur * 1000 });
      phone.sound('babble');
    },
    [phone, stop],
  );

  useInterval(
    () => {
      const c = clock.current;
      const now = Date.now();
      // Clamped so time spent hidden (interval paused) doesn't count.
      c.elapsed += Math.min(now - c.last, 4 * TICK_MS);
      c.last = now;
      if (!playing || c.elapsed >= playing.ms) return stop();
      if (c.elapsed >= c.nextBabble) {
        c.nextBabble += BABBLE_MS;
        phone.sound('babble');
      }
    },
    playing && visible ? TICK_MS : null,
  );

  return { playingId: playing?.id ?? null, toggle };
}

/**
 * Scrolls `ref` to the bottom on the next frame and again after 260 ms
 * (once the keyboard/tray has finished resizing the layer).
 */
export function useStickToBottom(ref: RefObject<HTMLElement | null>) {
  const timers = useTimeouts();
  const frame = useRef({ id: 0 });
  useEffect(() => {
    const f = frame.current;
    return () => cancelAnimationFrame(f.id);
  }, []);
  return useCallback(() => {
    const toEnd = () => {
      const el = ref.current;
      if (el) el.scrollTop = el.scrollHeight;
    };
    cancelAnimationFrame(frame.current.id);
    frame.current.id = requestAnimationFrame(toEnd);
    timers.set(toEnd, 260);
  }, [ref, timers]);
}

/** Light status-bar icons while a dark/full-bleed overlay (camera, story) is up. */
export function useLightStatusBar() {
  const phone = usePhone();
  useEffect(() => {
    phone.setTone('chatter', 'light');
    return () => phone.setTone('chatter', 'dark');
  }, [phone]);
}
