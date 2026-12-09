import { memo, useCallback, useMemo } from 'react';
import { useCallLog, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { useNow } from '@/lib/useNow';
import { SEED_LOG } from '../data/recents';
import { buildRecents, type RecentRow } from '../recents';
import type { CallDir, Contact } from '../types';
import { Avatar, HeaderButton } from './common';
import styles from './RecentsTab.module.css';

interface Props {
  contacts: readonly Contact[];
  onOpen(id: string): void;
  onMore(): void;
}

/** Recents: this session's calls (from the shell) on top of the pretend history. */
export const RecentsTab = memo(function RecentsTab({ contacts, onOpen, onMore }: Props) {
  const phone = usePhone();
  const log = useCallLog();
  // Minute clock: "Just now" becomes "1 min ago" without per-second renders.
  const now = useNow().getTime();
  const rows = useMemo(() => buildRecents(log, SEED_LOG, contacts, now), [log, contacts, now]);

  const info = useCallback(
    (r: RecentRow) => {
      if (r.contactId) onOpen(r.contactId);
      else phone.toast('Unknown number');
    },
    [phone, onOpen],
  );
  const redial = useCallback((r: RecentRow) => phone.call(r.redial), [phone]);

  return (
    <>
      <div className={styles.head}>
        <div className={styles.title}>Recents</div>
        <HeaderButton icon="more_vert" label="More options" onClick={onMore} />
      </div>
      <div className={styles.scroll}>
        <div className={styles.card}>
          {rows.map((r) => (
            <Row key={r.key} row={r} onInfo={info} onCall={redial} />
          ))}
        </div>
      </div>
    </>
  );
});

const DIR_ICON: Record<CallDir, IconName> = {
  missed: 'call_missed',
  in: 'call_received',
  out: 'call_made',
};
const DIR_CLASS: Record<CallDir, string | undefined> = {
  missed: styles.dirMissed,
  in: styles.dirIn,
  out: styles.dirOut,
};

const Row = memo(function Row(p: {
  row: RecentRow;
  onInfo(r: RecentRow): void;
  onCall(r: RecentRow): void;
}) {
  const { row } = p;
  const info = () => p.onInfo(row);
  return (
    <div className={row.dir === 'missed' ? `${styles.row} ${styles.rowMissed}` : styles.row}>
      <Avatar face={row.face} size={46} className={styles.av} onClick={info} />
      <div className={styles.text} onClick={info}>
        <div className={styles.name}>{row.name}</div>
        <div className={styles.sub}>
          <Icon name={DIR_ICON[row.dir]} size={16} className={DIR_CLASS[row.dir]} />
          <span>{row.sub}</span>
        </div>
      </div>
      <div
        className={styles.call}
        onClick={() => p.onCall(row)}
        aria-label={`${row.video ? 'Video call' : 'Call'} ${row.name}`}
      >
        <Icon name={row.video ? 'videocam' : 'call'} size={26} fill />
      </div>
    </div>
  );
});
