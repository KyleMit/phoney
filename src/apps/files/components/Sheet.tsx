import { memo } from 'react';
import { MENU, type MenuItem } from '../data/home';
import type { SheetKind } from '../types';
import styles from './Sheet.module.css';

interface Props {
  kind: SheetKind;
  onClose(): void;
  onMenu(item: MenuItem): void;
}

/** The bottom sheet: the ⋮ menu, or Storage Share looking for (and not finding) devices. */
export const Sheet = memo(function Sheet({ kind, onClose, onMenu }: Props) {
  return (
    <>
      <div className={styles.scrim} onClick={onClose} data-testid="files-scrim" />
      <div className={styles.sheet} data-testid="files-sheet">
        <div className={styles.grabber} />
        {kind === 'share' && (
          <div className={styles.searching}>
            <div className={styles.spinner} />
            <div className={styles.searchingText}>Looking for nearby devices…</div>
          </div>
        )}
        {kind === 'notFound' && (
          <div className={styles.notFound}>
            <div className={styles.notFoundIcon}>📡</div>
            <div className={styles.notFoundText}>No devices found</div>
            <div className={styles.ok} onClick={onClose}>
              OK
            </div>
          </div>
        )}
        {kind === 'menu' &&
          MENU.map((m) => (
            <div key={m.id} className={styles.item} onClick={() => onMenu(m)}>
              {m.label}
            </div>
          ))}
      </div>
    </>
  );
});
