import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { useActions } from '../context';
import type { Tab } from '../nav';
import styles from './NavBar.module.css';

type NavKey = Tab | 'create';

const NAV_TABS: readonly { key: NavKey; icon: IconName; label: string }[] = [
  { key: 'home', icon: 'home', label: 'Home' },
  { key: 'create', icon: 'add', label: 'Create' },
  { key: 'inbox', icon: 'notifications', label: 'Inbox' },
  { key: 'you', icon: 'account_circle', label: 'You' },
];

/** Home / Create / Inbox / You, with the unread badge on Inbox. */
export const NavBar = memo(function NavBar({ tab, unread }: { tab: Tab; unread: number }) {
  const actions = useActions();
  const go = (k: NavKey) => (k === 'create' ? actions.openCreate() : actions.setTab(k));
  return (
    <div className={styles.nav}>
      {NAV_TABS.map((t) => {
        const on = t.key === tab;
        return (
          <div
            key={t.key}
            className={on ? `${styles.tab} ${styles.on}` : styles.tab}
            onClick={() => go(t.key)}
          >
            <Icon name={t.icon} size={28} fill={on} />
            <span className={styles.label}>{t.label}</span>
            {t.key === 'inbox' && unread > 0 && <div className={styles.badge}>{unread}</div>}
          </div>
        );
      })}
    </div>
  );
});
