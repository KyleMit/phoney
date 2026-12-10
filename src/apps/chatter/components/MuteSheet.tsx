import type { ChatId } from '../data/people';
import { useChatterActions } from '../context';
import { BottomSheet } from './BottomSheet';
import styles from './MuteSheet.module.css';

const durations = [
  ['15 minutes', 15 * 60_000],
  ['1 hour', 60 * 60_000],
  ['8 hours', 8 * 60 * 60_000],
  ['Until I turn it back on', 'forever'],
] as const;

export function MuteSheet({
  chat,
  onClose,
  returnFocus,
}: {
  chat: ChatId;
  onClose(): void;
  returnFocus?: HTMLElement | null;
}) {
  const act = useChatterActions();
  return (
    <BottomSheet title="Mute notifications" onClose={onClose} returnFocus={returnFocus}>
      <p className={styles.muteExplainer}>You’ll still get messages. This chat will stay quiet.</p>
      {durations.map(([label, duration]) => (
        <button
          key={duration}
          type="button"
          className={styles.muteOption}
          onClick={() => {
            act.setMute(chat, duration);
            onClose();
          }}
        >
          {label}
        </button>
      ))}
    </BottomSheet>
  );
}
