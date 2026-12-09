import { memo } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { MENU, TAB_INFO } from '../data/clock';
import { TABS, type Tab } from '../types';
import styles from '../Clock.module.css';

export const TabBar = memo(function TabBar({ tab, onTab }: { tab: Tab; onTab(t: Tab): void }) {
  return (
    <div className={styles.tabs}>
      {TABS.map((t) => {
        const on = t === tab;
        return (
          <div
            key={t}
            className={on ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => onTab(t)}
            data-testid={`clock-tab-${t}`}
          >
            <div className={styles.pill}>
              <Icon name={TAB_INFO[t].icon} size={27} fill={on} />
            </div>
            <div className={styles.tabLabel}>{TAB_INFO[t].label}</div>
          </div>
        );
      })}
    </div>
  );
});

/** The ⋮ menu, dropped from the top-right corner. Tapping outside closes it. */
export function MoreMenu({ top, onClose }: { top: number; onClose(): void }) {
  const phone = usePhone();
  return (
    <>
      <div className={styles.scrim} onClick={onClose} />
      <div className={styles.menu} style={{ top }} data-testid="clock-menu">
        {MENU.map((m) => (
          <div
            key={m.label}
            className={styles.menuItem}
            onClick={() => {
              phone.sound('tap');
              phone.toast(m.toast);
              onClose();
            }}
          >
            {m.label}
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * The on/off switch. With `onToggle` it handles its own taps (without
 * reaching the card under it); without, it just shows the state of a
 * tappable row.
 */
export function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle?(): void }) {
  return (
    <div
      className={on ? `${styles.switch} ${styles.switchOn}` : styles.switch}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={
        onToggle &&
        ((e) => {
          e.stopPropagation();
          onToggle();
        })
      }
    >
      <div className={styles.knob} />
    </div>
  );
}
