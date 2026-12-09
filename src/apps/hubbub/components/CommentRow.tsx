import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import { AVATARS } from '../data/comments';
import { useActions } from '../context';
import { score } from '../format';
import type { Comment, Vote } from '../types';
import { Age } from './common';
import styles from './CommentRow.module.css';

interface Props {
  comment: Comment;
  depth: 0 | 1;
  vote: Vote;
  awarded: boolean;
  /** Posted since the screen opened: pops in. */
  fresh: boolean;
  onReply(c: Comment): void;
}

const VOTE_CLASS: Record<Vote, string | undefined> = {
  1: styles.up,
  0: undefined,
  [-1]: styles.down,
};

/** One comment. Memoized: voting on one comment re-renders only that row. */
export const CommentRow = memo(function CommentRow({
  comment: c,
  depth,
  vote,
  awarded,
  fresh,
  onReply,
}: Props) {
  const actions = useActions();
  const av = AVATARS[c.av] ?? AVATARS[0]!;
  const cls = [styles.comment, depth ? styles.reply : '', fresh ? styles.fresh : ''];

  return (
    <div className={cls.join(' ').trim()} data-testid={`hb-comment-${c.id}`}>
      <div className={styles.head}>
        <div className={styles.av} style={{ background: av.bg }}>
          {av.emoji}
        </div>
        <div className={styles.user}>{c.user}</div>
        <div className={styles.time}>
          <Age time={c.time} at={c.at} />
        </div>
      </div>
      <div className={styles.text}>{c.text}</div>
      <div className={VOTE_CLASS[vote] ? `${styles.bar} ${VOTE_CLASS[vote]}` : styles.bar}>
        <div className={styles.more} onClick={actions.saveComment} aria-label="Save comment">
          <Icon name="more_vert" size={22} />
        </div>
        <div className={styles.replyBtn} onClick={() => onReply(c)}>
          <Icon name="reply" size={21} />
          Reply
        </div>
        <div
          className={awarded ? `${styles.award} ${styles.awarded}` : styles.award}
          onClick={() => actions.caward(c.id)}
          aria-label="Award comment"
        >
          <Icon name="workspace_premium" size={21} fill={awarded} />
        </div>
        <div
          className={`${styles.arrow} ${styles.upBtn}`}
          onClick={() => actions.cvote(c.id, 1)}
          aria-label="Upvote"
        >
          <Icon name="shift" size={22} fill={vote === 1} />
        </div>
        <div className={styles.count}>{score(c.votes, vote)}</div>
        <div
          className={`${styles.arrow} ${styles.downBtn}`}
          onClick={() => actions.cvote(c.id, -1)}
          aria-label="Downvote"
        >
          <Icon name="shift" size={22} fill={vote === -1} className={styles.flip} />
        </div>
      </div>
    </div>
  );
});
