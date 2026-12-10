import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import type { Tab } from '../types';
import styles from '../Crew.module.css';

const TAB_ITEMS: readonly { k: Tab; icon: IconName; label: string }[] = [
  { k: 'home', icon: 'home', label: 'Home' },
  { k: 'dms', icon: 'forum', label: 'DMs' },
  { k: 'activity', icon: 'notifications', label: 'Activity' },
  { k: 'search', icon: 'search', label: 'Search' },
  { k: 'more', icon: 'more_horiz', label: 'More' },
];

export const TabBar = memo(function TabBar({
  tab,
  dmUnread,
  onTab,
}: {
  tab: Tab;
  dmUnread: number;
  onTab(t: Tab): void;
}) {
  return (
    <nav className={styles.tabs} aria-label="Crew tabs">
      {TAB_ITEMS.map((t) => (
        <button
          type="button"
          aria-current={t.k === tab ? 'page' : undefined}
          key={t.k}
          className={t.k === tab ? `${styles.tab} ${styles.tabOn}` : styles.tab}
          onClick={() => onTab(t.k)}
        >
          <div className={styles.tabPill}>
            <Icon name={t.icon} size={28} fill={t.k === tab} />
            {t.k === 'dms' && dmUnread > 0 && (
              <span className={styles.tabBadge} aria-label={`${dmUnread} unread`}>
                {dmUnread}
              </span>
            )}
          </div>
          <span className={styles.tabLabel}>{t.label}</span>
        </button>
      ))}
    </nav>
  );
});
