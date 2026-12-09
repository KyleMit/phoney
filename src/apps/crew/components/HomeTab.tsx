import { memo, useMemo } from 'react';
import { Icon } from '@/shell/Icon';
import { QUICK_CARDS, WORKSPACE } from '../data/workspace';
import { homeSections, type Directory, type Section, type SidebarItem } from '../model';
import type { SectionKey, SectionsOpen, SheetId, UnreadMap } from '../types';
import styles from './Home.module.css';

/** The navy workspace header: workspace switcher, Recent, and the user's status. */
export const HomeHeader = memo(function HomeHeader(p: {
  sb: number;
  status: string;
  onSheet(id: SheetId): void;
}) {
  return (
    <div className={styles.head} style={{ paddingTop: p.sb }}>
      <div className={styles.bar}>
        <div className={styles.ws} onClick={() => p.onSheet('ws')}>
          <div className={styles.wsIcon}>{WORKSPACE.initials}</div>
          <div className={styles.wsName}>{WORKSPACE.name}</div>
          <Icon name="expand_more" size={26} />
        </div>
        <div className={styles.headBtn} onClick={() => p.onSheet('recent')} aria-label="Recent">
          <Icon name="history" size={26} />
        </div>
        <div className={styles.me} onClick={() => p.onSheet('status')} aria-label="Set a status">
          😊
          <div className={styles.statusBadge}>{p.status}</div>
        </div>
      </div>
    </div>
  );
});

interface Props {
  dir: Directory;
  starred: readonly string[];
  open: SectionsOpen;
  unread: UnreadMap;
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
  return (
    <div className={styles.card}>
      <div className={styles.quick}>
        {QUICK_CARDS.map((q) => (
          <div key={q.label} className={styles.q} onClick={() => p.onSheet(`q-${q.label}`)}>
            <Icon name={q.icon} size={26} />
            <div>
              <div className={styles.qLabel}>{q.label}</div>
              <div className={styles.qSub}>{q.sub}</div>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.rule} />
      {sections.map((s) => (
        <SectionList
          key={s.key}
          section={s}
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
  onOpen(id: string): void;
  onToggle(k: SectionKey): void;
  onAdd(): void;
}) {
  const s = p.section;
  const toggle = () => p.onToggle(s.key);
  return (
    <div className={styles.section} data-testid={`crew-section-${s.key}`}>
      <div className={styles.secHead}>
        <div className={styles.secTitle} onClick={toggle}>
          {s.title}
          <Icon name="chevron_right" size={22} />
        </div>
        {s.canAdd && (
          <div className={styles.secBtn} onClick={p.onAdd} aria-label="Add channel">
            <Icon name="add" size={28} />
          </div>
        )}
        <div
          className={styles.secBtn}
          onClick={toggle}
          aria-label={s.open ? `Collapse ${s.title}` : `Expand ${s.title}`}
        >
          {/* The prototype's expand_less (rotated when closed) is expand_more turned over. */}
          <Icon
            name="expand_more"
            size={30}
            className={styles.chevron}
            style={{ transform: s.open ? 'rotate(180deg)' : 'none' }}
          />
        </div>
      </div>
      {s.open && (
        <>
          {s.items.map((c) => (
            <SidebarRow key={c.id} item={c} onOpen={p.onOpen} />
          ))}
          {s.canAdd && (
            <div className={styles.addRow} onClick={p.onAdd}>
              <Icon name="add" size={26} />
              <span className={styles.addLabel}>Add channel</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SidebarRow({ item: c, onOpen }: { item: SidebarItem; onOpen(id: string): void }) {
  return (
    <div
      className={c.unread ? `${styles.item} ${styles.unread}` : styles.item}
      onClick={() => onOpen(c.id)}
    >
      {c.member ? (
        <div className={styles.dmAv} style={{ background: c.member.bg }}>
          {c.member.e}
        </div>
      ) : (
        <span className={styles.hash}>#</span>
      )}
      <div className={styles.name}>{c.name}</div>
      {c.member && c.unread > 0 && <div className={styles.badge}>{c.unread}</div>}
    </div>
  );
}
