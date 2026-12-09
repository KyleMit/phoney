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

export const TabBar = memo(function TabBar({ tab, onTab }: { tab: Tab; onTab(t: Tab): void }) {
  return (
    <div className={styles.tabs}>
      {TAB_ITEMS.map((t) => (
        <div
          key={t.k}
          className={t.k === tab ? `${styles.tab} ${styles.tabOn}` : styles.tab}
          onClick={() => onTab(t.k)}
        >
          <div className={styles.tabPill}>
            <Icon name={t.icon} size={27} fill={t.k === tab} />
          </div>
          <span className={styles.tabLabel}>{t.label}</span>
        </div>
      ))}
    </div>
  );
});
