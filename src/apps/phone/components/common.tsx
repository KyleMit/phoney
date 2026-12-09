import { memo, type ReactNode } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { avatarFontSize } from '../contacts';
import { TABS, type Face, type Tab } from '../types';
import styles from '../Phone.module.css';

/** A round avatar: initial or emoji on a colour. Box size and shape come from `className`. */
export function Avatar(p: {
  face: Face;
  /** Circle size in px (sets the label size). */
  size: number;
  className?: string;
  onClick?: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      className={p.className}
      style={{ background: p.face.bg, fontSize: avatarFontSize(p.face, p.size) }}
      onClick={p.onClick}
    >
      {p.face.label}
      {p.children}
    </div>
  );
}

/** The 44px round icon button in every header. */
export function HeaderButton(p: {
  icon: IconName;
  label: string;
  onClick(): void;
  size?: number;
  fill?: boolean;
  color?: string;
}) {
  return (
    <div
      className={styles.btn}
      style={p.color ? { color: p.color } : undefined}
      onClick={p.onClick}
      aria-label={p.label}
    >
      <Icon name={p.icon} size={p.size ?? 26} fill={p.fill} />
    </div>
  );
}

const TAB_LABELS: Record<Tab, string> = {
  keypad: 'Keypad',
  recents: 'Recents',
  contacts: 'Contacts',
};

export const TabBar = memo(function TabBar({ tab, onTab }: { tab: Tab; onTab(t: Tab): void }) {
  return (
    <div className={styles.tabs}>
      {TABS.map((t) => (
        <div
          key={t}
          className={t === tab ? `${styles.tab} ${styles.tabOn}` : styles.tab}
          onClick={() => onTab(t)}
        >
          <span>{TAB_LABELS[t]}</span>
          <div className={styles.tabBar} />
        </div>
      ))}
    </div>
  );
});

export interface MenuItem {
  label: string;
  tap(): void;
}

/** The ⋮ menu, dropped from the top-right corner. Tapping outside closes it. */
export function MoreMenu(p: { items: readonly MenuItem[]; top: number; onClose(): void }) {
  return (
    <>
      <div className={styles.scrim} onClick={p.onClose} data-testid="phone-menu-scrim" />
      <div className={styles.menu} style={{ top: p.top }} data-testid="phone-menu">
        {p.items.map((m) => (
          <div key={m.label} className={styles.menuItem} onClick={m.tap}>
            {m.label}
          </div>
        ))}
      </div>
    </>
  );
}
