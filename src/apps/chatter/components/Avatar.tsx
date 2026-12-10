import { memo, type ReactNode } from 'react';
import { PEOPLE, type PersonId } from '../data/people';
import { avatar } from '../model';
import styles from './Avatar.module.css';

interface Props {
  id: PersonId;
  as?: 'span' | 'div';
  /** Diameter in px (also sets the emoji / initial size). */
  size: number;
  className?: string;
  /** Fill the parent instead of being `size` px (the font size still follows `size`). */
  fit?: boolean;
  /** Badges (online dot, "+") positioned inside the circle. */
  children?: ReactNode;
}

/** A round avatar: emoji or initial on the person's colour. */
export const Avatar = memo(function Avatar({
  id,
  as: Tag = 'div',
  size,
  className,
  fit,
  children,
}: Props) {
  const a = avatar(id, size);
  const box = fit ? '100%' : size;
  return (
    <Tag
      className={className ? `${styles.av} ${className}` : styles.av}
      style={{ width: box, height: box, background: a.bg, fontSize: a.fs }}
    >
      {a.label}
      {children}
    </Tag>
  );
});

/** Groups use the first two members' faces in the same space as a single avatar. */
export const ChatAvatar = memo(function ChatAvatar({ id, size, children }: Props) {
  const group = PEOPLE[id].group;
  if (!group?.length)
    return (
      <Avatar id={id} as="span" size={size}>
        {children}
      </Avatar>
    );
  const faceSize = Math.round((size * 2) / 3);
  return (
    <span
      className={styles.group}
      style={{ width: size, height: size }}
      aria-hidden="true"
      data-testid="group-avatar"
    >
      {group.slice(0, 2).map((member) => (
        <Avatar key={member} id={member} as="span" size={faceSize} className={styles.pair} />
      ))}
    </span>
  );
});
