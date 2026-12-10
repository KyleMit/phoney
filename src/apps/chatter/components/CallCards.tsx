import { Fragment } from 'react';
import { Icon } from '@/shell/Icon';
import { fmtDuration } from '@/lib/time';
import type { ChatterCall } from '../calls';
import { fmtTime } from '../model';
import { Avatar } from './Avatar';
import styles from './CallCards.module.css';

interface Props {
  calls?: readonly ChatterCall[];
  onCallBack(call: ChatterCall): void;
  formatTime?(at: number): string;
}

const timeLabel = (at: number) => fmtTime(new Date(at));

/** A finished pretend call stays beside the actual messages, without changing their IDs. */
export function CallCards({ calls, onCallBack, formatTime = timeLabel }: Props) {
  return calls?.map((call) => (
    <Fragment key={call.key}>
      <div className={styles.time}>{formatTime(call.at)}</div>
      <div
        className={`${styles.row} ${call.outgoing ? styles.outgoing : ''}`}
        data-testid="call-card"
      >
        {!call.outgoing && <Avatar id={call.chat} size={30} />}
        <div className={styles.card}>
          <div className={styles.summary}>
            <span className={styles.icon}>
              <Icon name={call.video ? 'videocam' : 'call'} size={21} fill />
            </span>
            <div>
              <strong>{call.video ? 'Video call' : 'Audio call'}</strong>
              {!call.video && call.durationSeconds !== null && (
                <div className={styles.duration}>{fmtDuration(call.durationSeconds)}</div>
              )}
            </div>
          </div>
          <button type="button" className={styles.back} onClick={() => onCallBack(call)}>
            Call back
          </button>
        </div>
      </div>
    </Fragment>
  ));
}
