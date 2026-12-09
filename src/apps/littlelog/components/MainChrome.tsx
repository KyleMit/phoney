import { memo } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { TABS } from '../data/home';
import { useSnd } from '../context';
import type { Kid, SimpleSheet, Tab } from '../types';
import styles from '../LittleLog.module.css';

/** Main header: child switcher, logo, inbox and settings. */
export const Header = memo(function Header(p: {
  kid: Kid;
  sb: number;
  unread: boolean;
  onSheet(kind: SimpleSheet): void;
}) {
  const phone = usePhone();
  const snd = useSnd();
  const logoTap = () => {
    snd('boing');
    phone.toast('Sweet dreams 🌙');
  };
  return (
    <div className={styles.header} style={{ paddingTop: p.sb }}>
      <div className={styles.headBar}>
        <div className={styles.kidBtn} onClick={() => p.onSheet('kids')} aria-label="Switch child">
          <div className={styles.kidAv} style={{ background: p.kid.bg }}>
            {p.kid.e}
          </div>
          <div className={styles.kidName} data-testid="ll-kid">
            {p.kid.name}
          </div>
          <Icon name="expand_more" size={22} />
        </div>
        <div className={styles.logo} onClick={logoTap} aria-label="Little Log">
          <Icon name="bedtime" size={38} fill />
        </div>
        <div className={styles.headEnd}>
          <div className={styles.headBtn} onClick={() => p.onSheet('inbox')} aria-label="Inbox">
            <Icon name="mail" size={30} />
            {p.unread && <div className={styles.badge}>9+</div>}
          </div>
          <div
            className={styles.headBtn}
            onClick={() => p.onSheet('settings')}
            aria-label="Settings"
          >
            <Icon name="settings" size={30} />
          </div>
        </div>
      </div>
    </div>
  );
});

/** Bottom tabs plus the GET SLEEP pill (opens Nap Finder). */
export const TabBar = memo(function TabBar(p: { tab: Tab; onTab(t: Tab): void; onNap(): void }) {
  return (
    <div className={styles.tabs}>
      {TABS.map((t) => {
        const on = t.id === p.tab;
        return (
          <div
            key={t.id}
            className={on ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => p.onTab(t.id)}
          >
            <Icon name={t.icon} size={30} fill={on} />
            <span className={styles.tabLabel}>{t.label}</span>
          </div>
        );
      })}
      <div className={styles.getSleep} onClick={p.onNap}>
        GET SLEEP
      </div>
    </div>
  );
});
