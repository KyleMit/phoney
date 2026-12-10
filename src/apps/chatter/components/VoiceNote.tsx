import {
  memo,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Icon } from '@/shell/Icon';
import { fmtDuration } from '@/lib/time';
import type { VoicePlayer, VoiceSource } from '../voicePlayback';
import { wavePath } from '../voiceWaveform';
import styles from './VoiceNote.module.css';

/** Two thin SVG layers share a shape. A clip reveals the played part continuously. */
export function VoiceWave({
  path,
  className,
  style,
}: {
  path: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={`${styles.waveLayer} ${className ?? ''}`}
      viewBox="0 0 142 30"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      <path d={path} />
    </svg>
  );
}

interface SeekProps {
  fraction: number;
  elapsedMs: number;
  durationMs: number;
  onSeek(fraction: number): void;
}

const SEEK_SLOP = 6;

function SeekControl({ fraction, elapsedMs, durationMs, onSeek }: SeekProps) {
  const drag = useRef<{ id: number; x: number; y: number; seeking: boolean } | null>(null);
  const seekAt = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (width) onSeek((event.clientX - left) / width);
  };
  const start = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (drag.current || event.button !== 0) return;
    const seeking = event.pointerType !== 'touch';
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, seeking };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (seeking) seekAt(event);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    const dx = Math.abs(event.clientX - current.x);
    const dy = Math.abs(event.clientY - current.y);
    if (dx > SEEK_SLOP && dx > dy) current.seeking = true;
    if (current.seeking) seekAt(event);
  };
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || event.pointerId !== current.id) return;
    drag.current = null;
    if (current.seeking || Math.abs(event.clientY - current.y) <= SEEK_SLOP) seekAt(event);
  };
  const cancel = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = Math.min(0.2, 1000 / durationMs);
    const positions: Partial<Record<string, number>> = {
      ArrowLeft: fraction - step,
      ArrowDown: fraction - step,
      ArrowRight: fraction + step,
      ArrowUp: fraction + step,
      Home: 0,
      End: 1,
    };
    const position = positions[event.key];
    if (typeof position !== 'number') return;
    event.preventDefault();
    event.stopPropagation();
    onSeek(position);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      className={styles.seek}
      aria-label="Voice message position"
      aria-valuetext={`${fmtDuration(Math.floor(elapsedMs / 1000))} elapsed`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction * 100)}
      data-voice-control=""
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={key}
    />
  );
}

interface Props {
  player: VoicePlayer;
  source: VoiceSource;
  seed: number;
  outgoing: boolean;
  gradient?: boolean;
  className?: string;
}

export const VoiceNote = memo(function VoiceNote({
  player,
  source,
  seed,
  outgoing,
  gradient,
  className,
}: Props) {
  const { durationMs, key } = source;
  const { elapsedMs, rate, sweep } = useSyncExternalStore(player.subscribe, () => player.get(key));
  const path = useMemo(() => wavePath(seed), [seed]);
  const fraction = Math.min(1, elapsedMs / durationMs);
  const remaining = fmtDuration(Math.ceil((durationMs - elapsedMs) / 1000));
  const sweepStyle = sweep
    ? {
        animationDuration: `${durationMs / rate}ms`,
        animationDelay: `${-sweep.fromMs / rate}ms`,
      }
    : { clipPath: `inset(0 ${(1 - fraction) * 100}% 0 0)` };

  return (
    <div
      className={`${styles.note} ${outgoing ? styles.outgoing : ''} ${className ?? ''}`}
      data-bubble-gradient={gradient || undefined}
    >
      <button
        type="button"
        className={styles.play}
        aria-label={sweep ? 'Pause voice message' : 'Play voice message'}
        data-voice-control=""
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          player.toggle(source);
        }}
      >
        <span className={styles.playIcon}>
          <Icon name={sweep ? 'pause' : 'play_arrow'} size={24} fill />
        </span>
      </button>
      <div className={styles.track}>
        <VoiceWave path={path} className={styles.unplayed} />
        <VoiceWave
          key={sweep?.id ?? 0}
          path={path}
          style={sweepStyle}
          className={sweep ? `${styles.played} ${styles.sweep}` : styles.played}
        />
        <SeekControl
          durationMs={durationMs}
          elapsedMs={elapsedMs}
          fraction={fraction}
          onSeek={(next) => player.seek(source, next)}
        />
      </div>
      <div className={styles.details}>
        <span className={styles.duration}>{remaining}</span>
        <button
          type="button"
          className={styles.speed}
          aria-label={`Playback speed ${rate}×`}
          data-voice-control=""
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            player.changeRate(source);
          }}
        >
          {rate}×
        </button>
      </div>
    </div>
  );
});
