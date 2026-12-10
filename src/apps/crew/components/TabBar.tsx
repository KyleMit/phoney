import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { MEMBERS } from '../data/members';
import type { Tab } from '../types';
import styles from '../Crew.module.css';

type TabItem =
  { k: Exclude<Tab, 'you'>; icon: IconName; label: string } | { k: 'you'; label: string };

const TAB_ITEMS: readonly TabItem[] = [
  { k: 'home', icon: 'home', label: 'Home' },
  { k: 'dms', icon: 'forum', label: 'DMs' },
  { k: 'activity', icon: 'notifications', label: 'Activity' },
  { k: 'search', icon: 'search', label: 'Search' },
  { k: 'you', label: 'You' },
];

export const TabBar = memo(function TabBar({
  tab,
  dmUnread,
  activityUnread,
  onTab,
}: {
  tab: Tab;
  dmUnread: number;
  activityUnread: number;
  onTab(t: Tab): void;
}) {
  return (
    <nav className={styles.tabs} aria-label="Crew tabs">
      {TAB_ITEMS.map((t) => {
        const count = t.k === 'dms' ? dmUnread : t.k === 'activity' ? activityUnread : 0;
        return (
          <button
            type="button"
            aria-current={t.k === tab ? 'page' : undefined}
            key={t.k}
            className={t.k === tab ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => onTab(t.k)}
          >
            <span className={styles.tabPill}>
              {t.k === 'you' ? (
                <span className={styles.tabAvatar} aria-hidden="true">
                  {MEMBERS.me.e}
                </span>
              ) : (
                <Icon name={t.icon} size={28} fill={t.k === tab} />
              )}
              {count > 0 && (
                <span className={styles.tabBadge} aria-label={`${count} unread`}>
                  {count}
                </span>
              )}
            </span>
            <span className={styles.tabLabel}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
});
