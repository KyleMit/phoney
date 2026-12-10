import { useMemo, useState } from 'react';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { fmtDuration } from '@/lib/time';
import { recordedSeconds, type Recording } from '../voiceRecorder';
import type { VoicePlayer } from '../voicePlayback';
import { wavePath } from '../voiceWaveform';
import { VoiceNote, VoiceWave } from './VoiceNote';
import styles from './VoiceRecording.module.css';

interface Props {
  recording: Recording;
  player: VoicePlayer;
  onStop(): void;
  onDiscard(): void;
  onSend(): void;
}

const DISCARD_MS = 180;

export function VoiceRecording({ recording, player, onStop, onDiscard, onSend }: Props) {
  const [discarding, setDiscarding] = useState(false);
  const timers = useTimeouts();
  const path = useMemo(() => wavePath(recording.seed), [recording.seed]);
  const discard = () => {
    player.clearPreview();
    setDiscarding(true);
    timers.set(onDiscard, DISCARD_MS);
  };

  return (
    <div className={styles.controls} inert={discarding} data-testid="voice-recording">
      <button
        type="button"
        className={styles.iconButton}
        onClick={discard}
        aria-label="Delete recording"
      >
        <Icon name="delete" size={27} fill />
      </button>
      <div className={`${styles.content} ${discarding ? styles.discarding : ''}`}>
        {recording.state === 'recording' ? (
          <div className={styles.recording} aria-label="Recording">
            <span className={styles.dot} aria-hidden="true" />
            <div className={styles.liveWave}>
              <VoiceWave path={path} className={styles.reveal} />
            </div>
            <span className={styles.elapsed}>
              {fmtDuration(Math.floor(recording.elapsedMs / 1000))}
            </span>
            <button
              type="button"
              className={styles.stop}
              onClick={onStop}
              aria-label="Stop recording"
            >
              <Icon name="stop" size={20} fill />
            </button>
          </div>
        ) : (
          <VoiceNote
            className={styles.preview}
            player={player}
            source={{ key: 'preview', durationMs: recordedSeconds(recording.elapsedMs) * 1000 }}
            seed={recording.seed}
            outgoing
          />
        )}
      </div>
      <button
        type="button"
        className={`${styles.iconButton} ${styles.send}`}
        onClick={onSend}
        aria-label="Send recording"
      >
        <Icon name="send" size={30} fill />
      </button>
    </div>
  );
}
