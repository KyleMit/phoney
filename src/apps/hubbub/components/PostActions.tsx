import { memo, useState } from 'react';
import { Icon } from '@/shell/Icon';
import { useActions } from '../context';
import { score } from '../format';
import type { Vote, VoteDir } from '../types';
import styles from './PostActions.module.css';

interface Props {
  postId: number;
  votes: number;
  vote: Vote;
  ncom: number;
  /** Tapping the comment count opens the post (feed cards; the post screen is already there). */
  opensPost?: boolean;
  className?: string;
}

const VOTE_CLASS: Record<Vote, string | undefined> = {
  1: `${styles.vote} ${styles.voteUp}`,
  0: styles.vote,
  [-1]: `${styles.vote} ${styles.voteDown}`,
};

/** A post's action row: vote pill, comment count, award, share. */
export const PostActions = memo(function PostActions(p: Props) {
  const actions = useActions();
  // Each upvote replays the arrow's bounce (alternating two identical keyframes).
  const [kick, setKick] = useState(0);
  const vote = (dir: VoteDir) => {
    if (dir === 1 && p.vote !== 1) setKick((k) => k + 1);
    actions.vote(p.postId, dir);
  };
  const kickClass = kick === 0 ? undefined : kick % 2 ? styles.kick1 : styles.kick2;

  return (
    <div className={p.className ? `${styles.actions} ${p.className}` : styles.actions}>
      <div className={VOTE_CLASS[p.vote]} data-testid={`hb-vote-${p.postId}`}>
        <div className={styles.arrow} onClick={() => vote(1)} aria-label="Upvote">
          <Icon name="shift" size={22} fill={p.vote === 1} className={kickClass} />
        </div>
        <div className={styles.count}>{score(p.votes, p.vote)}</div>
        <div className={styles.divider} />
        <div className={styles.arrow} onClick={() => vote(-1)} aria-label="Downvote">
          <Icon name="shift" size={22} fill={p.vote === -1} className={styles.down} />
        </div>
      </div>
      <div
        className={styles.pill}
        onClick={p.opensPost ? () => actions.openPost(p.postId) : undefined}
      >
        <Icon name="chat_bubble" size={21} />
        {p.ncom}
      </div>
      <div className={styles.spacer} />
      <div className={styles.round} onClick={() => actions.award(p.postId)} aria-label="Award">
        <Icon name="workspace_premium" size={21} />
      </div>
      <div
        className={styles.round}
        onClick={() => actions.openSheet('share', p.postId)}
        aria-label="Share"
      >
        <Icon name="share" size={21} />
      </div>
    </div>
  );
});
