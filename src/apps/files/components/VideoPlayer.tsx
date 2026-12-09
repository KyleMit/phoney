import { memo, useEffect, useRef, useState } from 'react';
import { useAppVisible } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { TuneId } from '@/shell/phone/types';
import type { Video } from '../data/videos';
import {
  NEW_CLOCK,
  VIDEO_MS,
  fmtVideoTime,
  nextTickMs,
  pauseClock,
  position,
  resumeClock,
} from '../playback';
import { Overlay } from './common';
import styles from './VideoPlayer.module.css';

interface Props {
  sb: number;
  video: Video;
  /** Plays / stops the soundtrack on the phone's tune player. */
  onPlay(tune: TuneId): void;
  onStop(): void;
  onClose(): void;
}

type Phase = 'playing' | 'paused' | 'ended';

const TOTAL = fmtVideoTime(VIDEO_MS);

/**
 * An emoji "video": 12 s of animation and its nursery tune. Opens playing,
 * and pauses when Files goes to the background, like a real phone.
 *
 * Time is kept as timestamps (playback.ts) and the progress bar is one CSS
 * animation paused and resumed with the video, so nothing drifts and
 * nothing renders per frame: the player re-renders once a second, for the time label.
 */
export const VideoPlayer = memo(function VideoPlayer({
  sb,
  video,
  onPlay,
  onStop,
  onClose,
}: Props) {
  const visible = useAppVisible();
  const [phase, setPhase] = useState<Phase>('playing');
  const [sec, setSec] = useState(0);
  const clock = useRef(NEW_CLOCK);

  // Hidden while playing: pause (the effect below then stops the tune and clock).
  if (!visible && phase === 'playing') setPhase('paused');

  const running = phase === 'playing' && visible;

  useEffect(() => {
    if (!running) return;
    clock.current = resumeClock(clock.current, Date.now());
    onPlay(video.tune);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const at = position(clock.current, Date.now());
      setSec(Math.floor(at / 1000));
      if (at >= VIDEO_MS) setPhase('ended');
      else timer = setTimeout(tick, nextTickMs(at));
    };
    timer = setTimeout(tick, nextTickMs(position(clock.current, Date.now())));
    return () => {
      clearTimeout(timer);
      clock.current = pauseClock(clock.current, Date.now());
      onStop();
    };
  }, [running, video.tune, onPlay, onStop]);

  const toggle = () => {
    if (phase === 'playing') {
      setSec(Math.floor(position(clock.current, Date.now()) / 1000));
      setPhase('paused');
    } else {
      if (phase === 'ended') setSec(0);
      setPhase('playing');
    }
  };

  const ended = phase === 'ended';
  const icon = running ? 'pause' : ended ? 'replay' : 'play_arrow';
  const playState = running ? 'running' : 'paused';

  return (
    <Overlay
      sb={sb}
      title={`${video.title}.mp4`}
      className={styles.player}
      onBack={onClose}
      testId="files-video"
    >
      <div className={styles.stage} onClick={toggle}>
        <div className={styles.screen} style={{ background: video.bg }}>
          <div
            className={`${styles.actor} ${styles[video.anim]}`}
            style={{ animationPlayState: playState }}
          >
            {video.e}
          </div>
          {!running && (
            <div className={styles.bigPlay}>
              <Icon name={ended ? 'replay' : 'play_arrow'} size={56} fill />
            </div>
          )}
        </div>
      </div>
      <div className={styles.controls}>
        <div className={styles.track}>
          {ended ? (
            <div className={`${styles.fill} ${styles.full}`} />
          ) : (
            <div
              className={`${styles.fill} ${styles.running}`}
              style={{ animationDuration: `${VIDEO_MS}ms`, animationPlayState: playState }}
            />
          )}
        </div>
        <div className={styles.row}>
          <span data-testid="files-video-time">{fmtVideoTime(sec * 1000)}</span>
          <div
            className={styles.playBtn}
            onClick={toggle}
            aria-label={running ? 'Pause' : ended ? 'Replay' : 'Play'}
          >
            <Icon name={icon} size={36} fill />
          </div>
          <span>{TOTAL}</span>
        </div>
      </div>
    </Overlay>
  );
});
