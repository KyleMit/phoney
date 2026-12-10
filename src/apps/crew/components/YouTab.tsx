import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import { MEMBERS } from '../data/members';
import { STATUSES } from '../data/workspace';
import { CrewSwitch } from './CrewSwitch';
import styles from './YouTab.module.css';

interface Props {
  sb: number;
  status: string;
  notif: boolean;
  savedCount: number;
  filesCount: number;
  onStatus(): void;
  onSaved(): void;
  onFiles(trigger: HTMLButtonElement): void;
  onToggleNotif(): void;
}

const rows = {
  saved: { name: 'Saved', e: '🔖', bg: '#fdecd8' },
  files: { name: 'Files', e: '📁', bg: '#dfe9ff' },
} as const;

export const YouTab = memo(function YouTab(p: Props) {
  const status = STATUSES.find((item) => item.e === p.status) ?? STATUSES[0]!;
  return (
    <section className={styles.screen} aria-label="You">
      <header className={styles.profile} style={{ paddingTop: p.sb + 24 }}>
        <div className={styles.avatar} aria-hidden="true">
          {MEMBERS.me.e}
          <span className={styles.avatarBadge}>{status.e}</span>
        </div>
        <h1 className={styles.name}>{MEMBERS.me.name}</h1>
        <button
          type="button"
          className={styles.editStatus}
          onClick={p.onStatus}
          aria-label={`Set a status, ${status.label}`}
        >
          <span className={styles.statusPill}>
            {status.e} {status.label}
            <Icon className={styles.editIcon} name="edit" size={20} />
          </span>
        </button>
      </header>
      <div className={styles.rows}>
        <CountRow item={rows.saved} count={p.savedCount} onOpen={p.onSaved} />
        <CountRow item={rows.files} count={p.filesCount} onOpen={p.onFiles} />
        <button
          type="button"
          className={styles.row}
          role="switch"
          aria-checked={p.notif}
          onClick={p.onToggleNotif}
        >
          <span className={styles.notificationTile} aria-hidden="true">
            {p.notif ? '🔔' : '🔕'}
          </span>
          <span className={styles.rowTitle}>Notifications</span>
          <CrewSwitch checked={p.notif} />
        </button>
      </div>
    </section>
  );
});

function CountRow({
  item,
  count,
  onOpen,
}: {
  item: (typeof rows)[keyof typeof rows];
  count: number;
  onOpen(trigger: HTMLButtonElement): void;
}) {
  return (
    <button type="button" className={styles.row} onClick={(event) => onOpen(event.currentTarget)}>
      <span className={styles.tile} style={{ backgroundColor: item.bg }} aria-hidden="true">
        {item.e}
      </span>
      <span className={styles.rowTitle}>{item.name}</span>
      <span className={styles.count}>{count}</span>
      <Icon className={styles.chevron} name="chevron_right" size={24} />
    </button>
  );
}
