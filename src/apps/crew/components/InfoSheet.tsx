import { useState } from 'react';
import { Icon } from '@/shell/Icon';
import { MEMBERS } from '../data/members';
import { channelTitle } from '../model';
import type { Channel } from '../types';
import type { CrewActions } from '../useCrew';
import { CrewSwitch } from './CrewSwitch';
import styles from './InfoSheet.module.css';

interface Props {
  channel: Channel;
  canLeave: boolean;
  muted: boolean;
  starred: boolean;
  actions: CrewActions;
}

export function InfoSheet({ channel, canLeave, muted, starred, actions }: Props) {
  const [confirm, setConfirm] = useState(false);
  const title = channelTitle(channel);
  const starLabel = channel.dm ? 'Star conversation' : 'Star';
  return (
    <>
      <h2 className={styles.head}>
        <span className={styles.tile} style={{ backgroundColor: channel.bg }} aria-hidden="true">
          {channel.e}
        </span>
        <span>{title}</span>
      </h2>
      <div className={styles.faces} aria-label="Members">
        {channel.memberIds.map((id) => {
          const member = MEMBERS[id];
          return (
            <button
              type="button"
              className={styles.face}
              key={id}
              style={{ backgroundColor: member.bg }}
              onClick={() =>
                id === 'me' ? actions.openSheet('status') : actions.openChan(`dm-${id}`)
              }
            >
              <span aria-hidden="true">{member.e}</span>
              {member.name}
            </button>
          );
        })}
      </div>
      <div className={styles.rule} />
      <button
        type="button"
        role="switch"
        aria-checked={muted}
        className={styles.row}
        onClick={() => actions.toggleMute(channel.id)}
      >
        <span className={styles.mark} aria-hidden="true">
          {muted ? '🔕' : '🔔'}
        </span>
        <span className={styles.label}>Mute</span>
        <CrewSwitch checked={muted} />
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={starred}
        className={styles.row}
        onClick={() => actions.toggleStar(channel.id)}
      >
        <span className={styles.mark} aria-hidden="true">
          {starred ? '⭐' : '☆'}
        </span>
        <span className={styles.label}>{starLabel}</span>
        <CrewSwitch checked={starred} />
      </button>
      {canLeave &&
        (confirm ? (
          <div className={`${styles.row} ${styles.leave}`}>
            <Icon name="logout" size={26} />
            <span className={styles.label}>Leave {title}?</span>
            <button
              type="button"
              className={styles.confirm}
              onClick={() => actions.leaveChannel(channel.id)}
            >
              Leave
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={`${styles.row} ${styles.leave}`}
            onClick={() => setConfirm(true)}
          >
            <Icon name="logout" size={26} />
            <span className={styles.label}>Leave channel</span>
          </button>
        ))}
    </>
  );
}
