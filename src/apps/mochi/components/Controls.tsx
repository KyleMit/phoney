import { memo } from 'react';
import type { SheetKind } from '../types';
import { cx } from '../cx';
import styles from './Controls.module.css';

interface Props {
  unlocked: boolean;
  /** Bumped per tap on the locked door: each one shakes it. */
  doorShakes: number;
  focusing: boolean;
  onDoor(): void;
  onOpen(sheet: SheetKind): void;
  onClean(): void;
  onFocus(): void;
}

/** The bottom row: door / stats / shop, the FOCUS! sign, clean / dress up / settings. */
export const Controls = memo(function Controls(p: Props) {
  // Two identical keyframes, alternated, so every tap restarts the shake.
  const shake = p.doorShakes > 0 && (p.doorShakes % 2 ? styles.shake : styles.shake2);
  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <div
          className={cx(styles.btn, p.unlocked ? styles.doorOpen : styles.door, shake)}
          onClick={p.onDoor}
          aria-label="Door"
        >
          🚪
          <span className={styles.badge}>{p.unlocked ? '✨' : '🔒'}</span>
        </div>
        <div
          className={cx(styles.btn, styles.statsBtn)}
          onClick={() => p.onOpen('stats')}
          aria-label="Stats"
        >
          📊
        </div>
        <div
          className={cx(styles.btn, styles.shopBtn)}
          onClick={() => p.onOpen('shop')}
          aria-label="Shop"
        >
          🏪
        </div>
      </div>

      <div className={styles.signArea}>
        <div
          className={cx(styles.sign, p.focusing && styles.signFocusing)}
          onClick={p.onFocus}
          data-testid="mochi-sign"
        >
          <div className={cx(styles.leaf, styles.leafL)}>🌿</div>
          <div className={cx(styles.leaf, styles.leafR)}>🌿</div>
          <div className={styles.signText}>{p.focusing ? 'GIVE UP' : 'FOCUS!'}</div>
        </div>
      </div>

      <div className={styles.buttons}>
        <div className={cx(styles.btn, styles.cleanBtn)} onClick={p.onClean} aria-label="Clean">
          🧹
        </div>
        <div
          className={cx(styles.btn, styles.styleBtn)}
          onClick={() => p.onOpen('style')}
          aria-label="Dress up"
        >
          🎀
        </div>
        <div
          className={cx(styles.btn, styles.settingsBtn)}
          onClick={() => p.onOpen('settings')}
          aria-label="Settings"
        >
          ⚙️
        </div>
      </div>
    </div>
  );
});
