import { Fragment, type CSSProperties } from 'react';
import { Icon } from '@/shell/Icon';
import { BURST } from '../fx';
import type { BurstState } from '../hooks';
import styles from './Log.module.css';

const TURNED = { transform: 'rotate(180deg)' } as const;

/**
 * The `expand_less` chevron. @material-symbols/svg-400 doesn't ship that
 * name, so this is `expand_more` turned over (the same glyph).
 */
export function ExpandLess({ size }: { size: number }) {
  return <Icon name="expand_more" size={size} style={TURNED} />;
}

/** Emoji flying out from the middle of the screen (see useBurst). Re-keyed per burst. */
export function Burst({ burst }: { burst: BurstState | null }) {
  if (!burst) return null;
  return (
    <Fragment key={burst.id}>
      {BURST.map((b, i) => (
        <div
          key={i}
          className={styles.burst}
          style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px` } as CSSProperties}
          data-testid="ll-burst"
        >
          {burst.e}
        </div>
      ))}
    </Fragment>
  );
}
