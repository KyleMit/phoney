import { memo, useMemo } from 'react';
import { usePhone } from '@/shell/phone/context';
import { ACTIVITY, MORE_ITEMS, type MoreAction } from '../data/workspace';
import { dmRows, type Directory } from '../model';
import type { SentMap, SheetId, UnreadMap } from '../types';
import styles from './Lists.module.css';

function ListRow(p: {
  e: string;
  avBg?: string;
  title: string;
  sub: string;
  right?: string;
  unread?: boolean;
  onClick(): void;
}) {
  return (
    <div
      className={p.unread ? `${styles.row} ${styles.rowUnread}` : styles.row}
      onClick={p.onClick}
    >
      <div className={styles.av} style={p.avBg ? { background: p.avBg } : undefined}>
        {p.e}
      </div>
      <div className={styles.text}>
        <div className={styles.title}>{p.title}</div>
        <div className={styles.sub}>{p.sub}</div>
      </div>
      {p.right && <div className={styles.right}>{p.right}</div>}
    </div>
  );
}

/** Direct messages: each DM with its last message. */
export const DmsTab = memo(function DmsTab(p: {
  dir: Directory;
  sent: SentMap;
  unread: UnreadMap;
  onOpen(id: string): void;
}) {
  const { dir, sent, unread, onOpen } = p;
  const rows = useMemo(() => dmRows(dir, sent, unread), [dir, sent, unread]);
  return (
    <>
      {rows.map((r) => (
        <button
          type="button"
          key={r.id}
          className={`${styles.row} ${styles.dmRow} ${r.unread > 0 ? styles.rowUnread : ''}`}
          onClick={() => onOpen(r.id)}
        >
          <span className={styles.av} style={{ backgroundColor: r.member.bg }} aria-hidden="true">
            {r.member.e}
          </span>
          <span className={styles.text}>
            <span className={styles.title}>{r.member.name}</span>
            <span className={styles.sub}>{r.sub}</span>
          </span>
          {(r.time || r.unread > 0) && (
            <span className={styles.dmMeta}>
              {r.time}
              {r.unread > 0 && (
                <span className={styles.dmBadge} aria-label={`${r.unread} unread`}>
                  {r.unread}
                </span>
              )}
            </span>
          )}
        </button>
      ))}
    </>
  );
});

export const ActivityTab = memo(function ActivityTab({ onOpen }: { onOpen(id: string): void }) {
  return (
    <>
      {ACTIVITY.map((a) => (
        <ListRow key={a.label} e={a.e} title={a.label} sub={a.sub} onClick={() => onOpen(a.chan)} />
      ))}
    </>
  );
});

export const MoreTab = memo(function MoreTab(p: {
  notif: boolean;
  onSheet(id: SheetId): void;
  onToggleNotif(): void;
}) {
  const phone = usePhone();
  const run = (a: MoreAction) => {
    if (typeof a === 'object' && 'sheet' in a) {
      p.onSheet(a.sheet);
      return;
    }
    phone.sound('tap');
    if (a === 'notifications') p.onToggleNotif();
    else phone.toast(a.toast);
  };
  return (
    <>
      {MORE_ITEMS.map((m) => (
        <ListRow
          key={m.title}
          e={m.e}
          title={m.title}
          sub={m.action === 'notifications' ? (p.notif ? 'On' : 'Off') : m.sub}
          onClick={() => run(m.action)}
        />
      ))}
    </>
  );
});
