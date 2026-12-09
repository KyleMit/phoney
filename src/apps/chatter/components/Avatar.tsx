import { memo, type ReactNode } from 'react';
import type { PersonId } from '../data/people';
import { avatar } from '../model';
import styles from './Avatar.module.css';

interface Props {
  id: PersonId;
  /** Diameter in px (also sets the emoji / initial size). */
  size: number;
  className?: string;
  /** Fill the parent instead of being `size` px (the font size still follows `size`). */
  fit?: boolean;
  /** Badges (online dot, "+") positioned inside the circle. */
  children?: ReactNode;
}

/** A round avatar: emoji or initial on the person's colour. */
export const Avatar = memo(function Avatar({ id, size, className, fit, children }: Props) {
  const a = avatar(id, size);
  const box = fit ? '100%' : size;
  return (
    <div
      className={className ? `${styles.av} ${className}` : styles.av}
      style={{ width: box, height: box, background: a.bg, fontSize: a.fs }}
    >
      {a.label}
      {children}
    </div>
  );
});
