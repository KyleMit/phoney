import { memo, useEffect, useMemo, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { MEMBERS } from '../data/members';
import { MORE_ITEMS, type MoreAction } from '../data/workspace';
import { dmRows, findMessage, fmtTime, type Directory } from '../model';
import type { ActivityItem, SentMap, SheetId, UnreadMap } from '../types';
import activity from './ActivityTab.module.css';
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

function activityLabel(item: ActivityItem, dm: boolean): string {
  const person = MEMBERS[item.who].name;
  const room = dm ? '' : ` in #${item.chan}`;
  const action = { reply: 'replied', react: 'reacted', post: 'posted' }[item.kind];
  const emoji = item.kind === 'react' && item.emoji ? ` ${item.emoji}` : '';
  return `${person} ${action}${emoji}${room}`;
}

function ActivityTime({ at }: { at: number }) {
  const [now, setNow] = useState(() => Date.now());
  const age = now - at;
  const recent = age >= 0 && age < 60_000;
  useEffect(() => {
    if (!recent) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, at + 60_000 - Date.now()));
    return () => clearTimeout(timer);
  }, [at, now, recent]);
  return recent ? 'now' : fmtTime(new Date(at));
}

export const ActivityTab = memo(function ActivityTab({
  dir,
  items,
  onMessage,
}: {
  dir: Directory;
  items: readonly ActivityItem[];
  onMessage(id: string, msg: string): void;
}) {
  return (
    <>
      {items.map((item) => {
        const channel = dir.byId[item.chan];
        if (!channel) return null;
        const member = MEMBERS[item.who];
        const badge = item.kind === 'reply' ? '💬' : item.kind === 'react' ? item.emoji : undefined;
        return (
          <button
            type="button"
            key={item.id}
            className={item.seen ? activity.row : `${activity.row} ${activity.unseen}`}
            onClick={() => onMessage(item.chan, item.msg)}
          >
            <span
              className={activity.avatar}
              style={{ backgroundColor: member.bg }}
              aria-hidden="true"
            >
              {member.e}
              {badge && <span className={activity.badge}>{badge}</span>}
            </span>
            <span className={activity.text}>
              <span className={activity.title}>{activityLabel(item, Boolean(channel.dm))}</span>
              <span className={activity.preview}>
                {item.kind === 'react' ? `You: ${item.text}` : item.text}
              </span>
            </span>
            <span className={activity.meta}>
              {item.at ? <ActivityTime at={item.at} /> : findMessage(channel, {}, item.msg)?.time}
              {!item.seen && <span className={activity.dot} role="img" aria-label="Unseen" />}
            </span>
          </button>
        );
      })}
    </>
  );
});

export const MoreTab = memo(function MoreTab(p: {
  notif: boolean;
  savedCount: number;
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
          sub={
            m.action === 'notifications'
              ? p.notif
                ? 'On'
                : 'Off'
              : typeof m.action === 'object' && 'sheet' in m.action
                ? p.savedCount
                  ? `${p.savedCount} saved`
                  : 'None yet'
                : m.sub
          }
          onClick={() => run(m.action)}
        />
      ))}
    </>
  );
});
