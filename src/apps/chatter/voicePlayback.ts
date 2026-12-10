import { useLayoutEffect, useState } from 'react';
import { useAppVisible, usePhone } from '@/shell/phone/context';

export type VoiceKey = number | 'preview';

export interface VoiceSource {
  key: VoiceKey;
  durationMs: number;
}

type Rate = 1 | 1.5 | 2;

interface Sweep {
  id: number;
  fromMs: number;
}

interface VoiceState {
  elapsedMs: number;
  rate: Rate;
  sweep: Sweep | null;
}

interface Playing {
  source: VoiceSource;
  startedAt: number;
  fromMs: number;
  nextBabble: number;
  rate: Rate;
}

const INITIAL: VoiceState = { elapsedMs: 0, rate: 1, sweep: null };
const BABBLE_MS = 1300;
const TICK_MS = 250;

function createVoicePlayer(babble: () => void) {
  const states = new Map<VoiceKey, VoiceState>();
  const listeners = new Set<() => void>();
  const get = (key: VoiceKey) => states.get(key) ?? INITIAL;
  const put = (key: VoiceKey, state: VoiceState) => {
    states.set(key, state);
    listeners.forEach((listener) => listener());
  };

  let timer: ReturnType<typeof setInterval> | undefined;
  let playing: Playing | null = null;
  let resume: VoiceSource | null = null;
  let visible = false;
  let sweepId = 0;

  const position = (play: Playing) =>
    Math.min(
      play.source.durationMs,
      play.fromMs + (performance.now() - play.startedAt) * play.rate,
    );

  const pause = () => {
    resume = null;
    if (!playing) return;
    clearInterval(timer);
    const { key } = playing.source;
    const elapsedMs = position(playing);
    playing = null;
    put(key, { ...get(key), elapsedMs, sweep: null });
  };

  const run = (source: VoiceSource, fromMs: number, rate: Rate, sound: boolean) => {
    clearInterval(timer);
    playing = {
      source,
      fromMs,
      rate,
      startedAt: performance.now(),
      nextBabble: fromMs + BABBLE_MS,
    };
    put(source.key, { elapsedMs: fromMs, rate, sweep: { id: ++sweepId, fromMs } });
    if (sound) babble();
    timer = setInterval(() => {
      if (!playing) return;
      const elapsedMs = position(playing);
      if (elapsedMs >= source.durationMs) {
        pause();
        return;
      }
      if (elapsedMs >= playing.nextBabble) {
        playing.nextBabble = elapsedMs + BABBLE_MS;
        babble();
      }
      put(source.key, { ...get(source.key), elapsedMs });
    }, TICK_MS);
  };

  const change = (source: VoiceSource, elapsedMs: number, rate: Rate) => {
    if (playing?.source.key === source.key) {
      if (elapsedMs < source.durationMs) {
        run(source, elapsedMs, rate, false);
        return;
      }
      pause();
    }
    put(source.key, { elapsedMs, rate, sweep: null });
  };

  return {
    get,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    toggle(source: VoiceSource) {
      if (!visible || source.durationMs <= 0) return;
      if (playing?.source.key === source.key) return pause();
      pause();
      const { rate, elapsedMs } = get(source.key);
      run(source, elapsedMs >= source.durationMs ? 0 : elapsedMs, rate, true);
    },
    seek(source: VoiceSource, fraction: number) {
      const elapsedMs = Math.min(1, Math.max(0, fraction)) * source.durationMs;
      change(source, elapsedMs, get(source.key).rate);
    },
    changeRate(source: VoiceSource) {
      const { rate, elapsedMs } = get(source.key);
      const next = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
      change(source, playing?.source.key === source.key ? position(playing) : elapsedMs, next);
    },
    pause,
    clearPreview() {
      if (playing?.source.key === 'preview') pause();
      if (resume?.key === 'preview') resume = null;
      states.delete('preview');
      listeners.forEach((listener) => listener());
    },
    setVisible(next: boolean) {
      if (visible === next) return;
      visible = next;
      if (!visible) {
        const source = playing?.source ?? null;
        pause();
        resume = source && get(source.key).elapsedMs < source.durationMs ? source : null;
      } else if (resume) {
        const source = resume;
        resume = null;
        const { rate, elapsedMs } = get(source.key);
        run(source, elapsedMs, rate, true);
      }
    },
  };
}

export type VoicePlayer = ReturnType<typeof createVoicePlayer>;

/** One active pretend voice track per thread, shared by messages and a recording preview. */
export function useChatterVoicePlayer(): VoicePlayer {
  const phone = usePhone();
  const visible = useAppVisible();
  const [player] = useState(() => createVoicePlayer(() => phone.sound('babble')));

  useLayoutEffect(() => {
    const syncVisibility = () => player.setVisible(visible && !document.hidden);
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      player.setVisible(false);
    };
  }, [player, visible]);

  return player;
}
