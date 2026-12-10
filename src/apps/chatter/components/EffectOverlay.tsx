import { memo, type CSSProperties } from 'react';
import type { EffectState } from '../actions';
import type { Particle } from '../effects';
import styles from './Effects.module.css';

function particleStyle(p: Particle): CSSProperties {
  const timing = {
    animationDuration: `${p.dur}ms`,
    animationDelay: `${p.delay}ms`,
  };
  if (p.kind === 'balloon') {
    return {
      ...timing,
      left: `${p.x}%`,
      fontSize: p.size,
      '--fx-sway': `${p.sway}px`,
      '--fx-hue': `${p.hue}deg`,
    } as CSSProperties;
  }
  return {
    ...timing,
    width: p.width,
    height: p.height,
    borderRadius: p.round ? '50%' : 1,
    background: p.color,
    '--fx-dx': `${p.dx}px`,
    '--fx-peak': `${p.peak}px`,
    '--fx-drift': `${p.drift}px`,
    '--fx-tail': `${p.tail}px`,
    '--fx-rx': `${p.rx}deg`,
    '--fx-ry': `${p.ry}deg`,
    '--fx-rz': `${p.rz}deg`,
  } as CSSProperties;
}

export const EffectOverlay = memo(function EffectOverlay({
  effect,
  accent,
}: {
  effect: EffectState;
  accent: string;
}) {
  const symbol = effect.kind === 'balloons' ? '🎈' : '🎉';
  return (
    <div
      className={styles.overlay}
      data-testid="effect"
      aria-hidden="true"
      style={{ '--fx-accent': accent } as CSSProperties}
    >
      {!effect.items.length && <div className={styles.staticBurst}>{symbol}</div>}
      {effect.items.map((p, i) => (
        <div
          key={i}
          className={p.kind === 'balloon' ? styles.balloon : styles.confetto}
          style={particleStyle(p)}
        >
          {p.kind === 'balloon' && <span className={styles.sway}>🎈</span>}
        </div>
      ))}
    </div>
  );
});
