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
        <ListRow
          key={r.id}
          e={r.member.e}
          avBg={r.member.bg}
          title={r.member.name}
          sub={r.sub}
          right={r.time}
          unread={r.unread}
          onClick={() => onOpen(r.id)}
        />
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
