import anim from '../animations.module.css';
import styles from './Sheet.module.css';

export type SheetRow =
  | { head: string }
  | {
      label: string;
      /** Clue number, shown bold on the left. */
      num?: string;
      /** Highlighted (the current clue). */
      selected?: boolean;
      /** Shows a switch in this state. */
      toggle?: boolean;
      tap(): void;
    };

interface Props {
  title?: string;
  rows: readonly SheetRow[];
  onClose(): void;
}

/** A bottom sheet over a scrim; tapping the scrim closes it. */
export function Sheet({ title, rows, onClose }: Props) {
  return (
    <>
      <div className={styles.scrim} onClick={onClose} data-testid="pz-scrim" />
      <div className={`${styles.sheet} ${anim.popSheet}`} data-testid="pz-sheet">
        <div className={styles.handle} />
        {title && <div className={styles.title}>{title}</div>}
        {rows.map((r, i) =>
          'head' in r ? (
            <div key={i} className={styles.head}>
              {r.head}
            </div>
          ) : (
            <div
              key={i}
              className={r.selected ? `${styles.row} ${styles.rowOn}` : styles.row}
              onClick={r.tap}
            >
              {r.num && <span className={styles.num}>{r.num}</span>}
              <div className={styles.label}>{r.label}</div>
              {r.toggle !== undefined && (
                <div
                  className={r.toggle ? `${styles.track} ${styles.trackOn}` : styles.track}
                  role="switch"
                  aria-checked={r.toggle}
                >
                  <div className={styles.knob} />
                </div>
              )}
            </div>
          ),
        )}
      </div>
    </>
  );
}
