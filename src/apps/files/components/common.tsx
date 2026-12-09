import type { ReactNode } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import styles from '../Files.module.css';

/** The 46px icon button in every header. */
export function IconButton(p: { icon: IconName; size?: number; label: string; onClick(): void }) {
  return (
    <div className={styles.btn} onClick={p.onClick} aria-label={p.label}>
      <Icon name={p.icon} size={p.size ?? 28} />
    </div>
  );
}

/**
 * A full-screen viewer over the file lists: header with ← and the file
 * name, then the content. `className` sets the background.
 */
export function Overlay(p: {
  sb: number;
  title: string;
  titleClassName?: string;
  className?: string;
  onBack(): void;
  /** Extra header buttons, after the title. */
  actions?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div
      className={p.className ? `${styles.overlay} ${p.className}` : styles.overlay}
      style={{ paddingTop: p.sb }}
      data-testid={p.testId}
    >
      <div className={styles.overlayHead}>
        <IconButton icon="arrow_back" label="Back" onClick={p.onBack} />
        <div
          className={
            p.titleClassName ? `${styles.overlayTitle} ${p.titleClassName}` : styles.overlayTitle
          }
        >
          {p.title}
        </div>
        {p.actions}
      </div>
      {p.children}
    </div>
  );
}
