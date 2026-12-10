import { Icon } from '@/shell/Icon';
import { MEMBERS } from '../data/members';
import { PICKS } from '../data/replies';
import { messagePreview } from '../model';
import type { Message } from '../types';
import styles from './ReactionSheet.module.css';

interface Props {
  message: Message;
  mine: readonly string[] | undefined;
  saved: boolean;
  onReact(emoji: string): void;
  onSave(): void;
}

export function ReactionSheet({ message, mine, saved, onReact, onSave }: Props) {
  const member = MEMBERS[message.who];
  return (
    <div className={styles.content} data-testid="crew-picker">
      <div className={styles.preview}>
        <span className={styles.avatar} style={{ backgroundColor: member.bg }} aria-hidden="true">
          {member.e}
        </span>
        <div className={styles.summary}>
          <div className={styles.name}>{member.name}</div>
          <div className={styles.text}>{messagePreview(message)}</div>
        </div>
      </div>
      <div className={styles.choices}>
        {PICKS.map((emoji) => (
          <button
            type="button"
            key={emoji}
            className={styles.pick}
            aria-pressed={mine?.includes(emoji) ?? false}
            onClick={() => onReact(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
      <button type="button" className={styles.save} onClick={onSave} aria-pressed={saved}>
        <Icon name="bookmark" size={28} fill={saved} className={styles.bookmark} />
        {saved ? 'Saved' : 'Save'}
      </button>
    </div>
  );
}
