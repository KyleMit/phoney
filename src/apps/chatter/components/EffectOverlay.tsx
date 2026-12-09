import { memo } from 'react';
import type { EffectState } from '../actions';
import styles from './Effects.module.css';

/** Full-screen balloons (rising) or confetti (falling), over everything but sheets. */
export const EffectOverlay = memo(function EffectOverlay({ effect }: { effect: EffectState }) {
  const kind = effect.kind === 'balloons' ? styles.rise : styles.fall;
  return (
    <div className={styles.overlay} data-testid="effect">
      {effect.items.map((f, i) => (
        <div
          key={i}
          className={`${styles.particle} ${kind}`}
          style={{
            left: `${f.x}%`,
            fontSize: f.s,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          {f.e}
        </div>
      ))}
    </div>
  );
});
