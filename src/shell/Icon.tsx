import { memo, type CSSProperties } from 'react';
import paths from 'virtual:material-symbols';
import type { IconName } from './iconNames';
import styles from './Icon.module.css';

export interface IconProps {
  name: IconName;
  /** Rendered size in px (the prototype's `font-size` on the symbol span). */
  size?: number;
  /** The prototype's `font-variation-settings: 'FILL' 1`. */
  fill?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * A Material Symbols Rounded glyph, inlined as SVG.
 * Prototype equivalent: `<span style="font-family:'Material Symbols Rounded'; font-size:{size}px">{name}</span>`.
 */
export const Icon = memo(function Icon({
  name,
  size = 24,
  fill = false,
  className,
  style,
}: IconProps) {
  const d = paths[name];
  return (
    <svg
      className={className ? `${styles.icon} ${className}` : styles.icon}
      width={size}
      height={size}
      viewBox="0 -960 960 960"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      {d && <path d={fill ? d[1] : d[0]} />}
    </svg>
  );
});
