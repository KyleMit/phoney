import { memo, useMemo } from 'react';
import { Icon } from '@/shell/Icon';
import { QUICK_CARDS } from '../data/quick';
import { WORKSPACE } from '../data/workspace';
import {
  allIds,
  homeSections,
  unreadCount,
  type Directory,
  type Section,
  type SidebarItem,
} from '../model';
import type { QuickLabel, SectionKey, SectionsOpen, SheetId, UnreadMap } from '../types';
import styles from './Home.module.css';

/** Workspace, recent places and your status. */
export const HomeHeader = memo(function HomeHeader(p: {
  sb: number;
  status: string;
  onSheet(id: SheetId): void;
}) {
  return (
    <div className={styles.head} style={{ paddingTop: p.sb }}>
      <div className={styles.bar}>
        <button type="button" className={styles.ws} onClick={() => p.onSheet('ws')}>
          <span className={styles.wsIcon} aria-hidden="true">
            {WORKSPACE.e}
          </span>
          <span className={styles.wsName}>{WORKSPACE.name}</span>
          <Icon name="expand_more" size={28} />
        </button>
        <button
          type="button"
          className={styles.headBtn}
          onClick={() => p.onSheet('recent')}
          aria-label="Recent"
        >
          <Icon name="history" size={30} />
        </button>
        <button
          type="button"
          className={styles.me}
          onClick={() => p.onSheet('status')}
          aria-label="Set a status"
        >
          😊
          <span className={styles.statusBadge}>{p.status}</span>
        </button>
      </div>
    </div>
  );
});

interface Props {
  dir: Directory;
  starred: readonly string[];
  open: SectionsOpen;
  unread: UnreadMap;
  muted: readonly string[];
  todoCount: number;
  savedCount: number;
  onOpen(id: string): void;
  onToggle(k: SectionKey): void;
  onSheet(id: SheetId): void;
}

/** Home: quick cards and the collapsible Starred / Channels / Direct messages lists. */
export const HomeTab = memo(function HomeTab(p: Props) {
  const { dir, starred, open, unread } = p;
  const sections = useMemo(
    () => homeSections(dir, starred, open, unread),
    [dir, starred, open, unread],
  );
  const counts: Record<QuickLabel, number> = {
    'Catch up': allIds(dir).reduce((total, id) => total + unreadCount(unread, id), 0),
    'To-dos': p.todoCount,
    Saved: p.savedCount,
  };
  return (
    <div className={styles.card}>
      <div className={styles.quick}>
        {QUICK_CARDS.map((q) => {
          const count = counts[q.label];
          return (
            <button
              type="button"
              key={q.label}
              className={styles.q}
              onClick={() => p.onSheet(`q-${q.label}`)}
            >
              <span className={styles.qIcon} style={{ backgroundColor: q.bg, color: q.color }}>
                <Icon name={q.icon} size={28} fill />
              </span>
              <span>
                <span className={styles.qLabel}>{q.label}</span>
                <span className={styles.qSub}>{count > 0 ? `${count} ${q.suffix}` : q.empty}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className={styles.rule} />
      {sections.map((s) => (
        <SectionList
          key={s.key}
          section={s}
          muted={p.muted}
          onOpen={p.onOpen}
          onToggle={p.onToggle}
          onAdd={() => p.onSheet('add')}
        />
      ))}
      <div className={styles.spacer} />
    </div>
  );
});

function SectionList(p: {
  section: Section;
  muted: readonly string[];
  onOpen(id: string): void;
  onToggle(k: SectionKey): void;
  onAdd(): void;
}) {
  const s = p.section;
  const rowsId = `crew-section-${s.key}-rows`;
  return (
    <div className={styles.section} data-testid={`crew-section-${s.key}`}>
      <div className={styles.secHead}>
        <button
          type="button"
          className={styles.secTitle}
          onClick={() => p.onToggle(s.key)}
          aria-label={s.open ? `Collapse ${s.title}` : `Expand ${s.title}`}
          aria-expanded={s.open}
          aria-controls={rowsId}
        >
          <span className={styles.secChevron}>
            <Icon name="chevron_right" size={28} className={styles.chevron} />
          </span>
          <span>{s.title}</span>
        </button>
        {s.canAdd && (
          <button
            type="button"
            className={styles.secBtn}
            onClick={p.onAdd}
            aria-label="Add channel"
          >
            <Icon name="add" size={28} />
          </button>
        )}
      </div>
      <div id={rowsId}>
        {s.items.map((c) => (
          <div key={c.id} className={styles.sectionRow} aria-hidden={!c.visible} inert={!c.visible}>
            <div className={styles.sectionClip}>
              <SidebarRow item={c} muted={p.muted.includes(c.id)} onOpen={p.onOpen} />
            </div>
          </div>
        ))}
        {s.canAdd && (
          <div className={styles.sectionRow} aria-hidden={!s.open} inert={!s.open}>
            <div className={styles.sectionClip}>
              <button type="button" className={styles.addRow} onClick={p.onAdd}>
                <span className={styles.addTile}>
                  <Icon name="add" size={24} />
                </span>
                <span>Add channel</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SidebarRow({
  item: c,
  muted,
  onOpen,
}: {
  item: SidebarItem;
  muted: boolean;
  onOpen(id: string): void;
}) {
  const label = [c.name, c.unread ? `${c.unread} unread` : '', muted ? 'Muted' : '']
    .filter(Boolean)
    .join(', ');
  return (
    <button
      type="button"
      className={`${styles.item}${c.unread ? ` ${styles.unread}` : ''}${muted ? ` ${styles.muted}` : ''}`}
      onClick={() => onOpen(c.id)}
      aria-label={label}
    >
      <span className={styles.tile} style={{ backgroundColor: c.bg }} aria-hidden="true">
        {c.e}
      </span>
      <span className={styles.name}>{c.name}</span>
      {c.unread > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {c.unread}
        </span>
      )}
      {muted && (
        <span className={styles.muteIcon} aria-label="Muted">
          🔕
        </span>
      )}
    </button>
  );
}
