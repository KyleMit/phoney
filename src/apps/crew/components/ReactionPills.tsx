import { useState, type ReactNode } from 'react';
import { Icon } from '@/shell/Icon';
import { reactionChips } from '../model';
import type { Message, ReactionEffect } from '../types';
import styles from './ReactionPills.module.css';

export function ReactionMotion({
  className = '',
  effect,
  children,
  onEnd,
}: {
  className?: string;
  effect?: ReactionEffect;
  children: ReactNode;
  onEnd?(): void;
}) {
  const motion = effect?.kind === 'add' ? styles.pop : styles.shrink;
  return (
    <span
      key={effect?.seq}
      className={effect ? `${className} ${motion}` : className}
      onAnimationEnd={onEnd}
    >
      {children}
    </span>
  );
}

interface Props {
  message: Message;
  mine: readonly string[] | undefined;
  effect?: ReactionEffect;
  dark?: boolean;
  onReact(mid: string, emoji: string): void;
  onPick(mid: string): void;
}

export function ReactionPills({ message, mine, effect, dark, onReact, onPick }: Props) {
  const [initialSeq] = useState(effect?.seq);
  const [exited, setExited] = useState<number>();
  const activeEffect = effect?.seq === initialSeq ? undefined : effect;
  const chips = reactionChips(message.reacts, mine);
  const exit =
    activeEffect?.kind === 'remove' &&
    activeEffect.previous &&
    !chips.some((chip) => chip.e === activeEffect.emoji)
      ? activeEffect
      : undefined;

  if (exit && exit.seq !== exited && exit.previous) {
    const { n, mine: wasMine, index } = exit.previous;
    chips.splice(index ?? chips.length, 0, { e: exit.emoji, n, mine: wasMine });
  }

  return (
    <div className={dark ? `${styles.pills} ${styles.dark}` : styles.pills}>
      {chips.map((chip) => {
        const motion = activeEffect?.emoji === chip.e ? activeEffect : undefined;
        const visual = (
          <>
            <span className={styles.emoji} aria-hidden="true">
              {chip.e}
              {motion?.kind === 'add' && <span className={styles.float}>{chip.e}</span>}
            </span>
            {chip.n}
          </>
        );
        const className = chip.mine ? `${styles.visual} ${styles.mine}` : styles.visual;
        if (exit?.emoji === chip.e) {
          return (
            <span key={`exit:${exit.seq}`} className={styles.exit} aria-hidden="true">
              <ReactionMotion className={className} effect={exit} onEnd={() => setExited(exit.seq)}>
                {visual}
              </ReactionMotion>
            </span>
          );
        }
        return (
          <button
            type="button"
            key={chip.e}
            className={styles.pill}
            onClick={() => onReact(message.id, chip.e)}
            aria-label={`${chip.e} ${chip.n}`}
            aria-pressed={chip.mine}
          >
            <ReactionMotion className={className} effect={motion}>
              {visual}
            </ReactionMotion>
          </button>
        );
      })}
      <button
        type="button"
        className={styles.add}
        onClick={() => onPick(message.id)}
        aria-label="Add reaction"
      >
        <span className={styles.addVisual}>
          <Icon name="add_reaction" size={26} />
        </span>
      </button>
    </div>
  );
}
