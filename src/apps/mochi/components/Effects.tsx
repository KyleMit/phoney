import { memo } from 'react';
import type { Burst, Drop, Sparkle } from '../types';
import styles from './Effects.module.css';

/** The 🧹 cleaning sparkles, in room coordinates. */
export const Sparkles = memo(function Sparkles({ burst }: { burst: Burst<Sparkle> | null }) {
  if (!burst) return null;
  return (
    <>
      {burst.items.map((s, i) => (
        <div
          key={`${burst.id}-${i}`}
          className={styles.sparkle}
          style={{ left: s.x, top: s.y, fontSize: s.size, animationDelay: `${s.delay}s` }}
        >
          ✨
        </div>
      ))}
    </>
  );
});

/** Socks and stars raining down the whole screen after a focus session. */
export const Rain = memo(function Rain({ burst }: { burst: Burst<Drop> | null }) {
  if (!burst) return null;
  return (
    <>
      {burst.items.map((d, i) => (
        <div
          key={`${burst.id}-${i}`}
          className={styles.rain}
          style={{
            left: `${d.x}%`,
            fontSize: d.size,
            animationDuration: `${d.dur}s`,
            animationDelay: `${d.delay}s`,
          }}
          data-testid="mochi-drop"
        >
          {d.emoji}
        </div>
      ))}
    </>
  );
});
