import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { Song } from '../data/songs';
import styles from './NowPlaying.module.css';

interface Props {
  song: Song;
  onSkip(): void;
  onStop(): void;
}

/** The dark bar over song lists while a song plays: spinning art, ⏭ and ⏹. */
export const NowPlaying = memo(function NowPlaying({ song, onSkip, onStop }: Props) {
  return (
    <div className={styles.bar} data-testid="files-now-playing">
      <div className={styles.art} style={{ background: song.color }}>
        🎵
      </div>
      <div className={styles.text}>
        <div className={styles.title}>{song.title}</div>
        <div className={styles.sub}>Now playing</div>
      </div>
      <div className={styles.skip} onClick={onSkip} aria-label="Next song">
        <Icon name="skip_next" size={30} fill />
      </div>
      <div className={styles.stop} onClick={onStop} aria-label="Stop">
        <Icon name="stop" size={28} fill />
      </div>
    </div>
  );
});
