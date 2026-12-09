import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import { AD_ICON, AD_ICON_BG, COMMUNITIES } from '../data/communities';
import { useActions } from '../context';
import { postSource } from '../feed';
import type { Post, Vote } from '../types';
import { Age } from './common';
import { PostActions } from './PostActions';
import styles from './PostCard.module.css';

interface Props {
  post: Post;
  vote: Vote;
  awarded: boolean;
  ncom: number;
}

/** One post in a feed. Memoized: voting on one post re-renders only that card. */
export const PostCard = memo(function PostCard({ post: p, vote, awarded, ncom }: Props) {
  const actions = useActions();
  const cm = p.c ? COMMUNITIES[p.c] : undefined;
  const open = () => actions.openPost(p.id);
  const openComm = () => actions.openComm(p.c);

  return (
    <div className={styles.card} data-testid={`hb-post-${p.id}`}>
      <div className={styles.top}>
        <div
          className={styles.commIcon}
          style={{ background: cm ? cm.bg : AD_ICON_BG }}
          onClick={openComm}
        >
          {cm ? cm.icon : AD_ICON}
        </div>
        <div className={styles.commName} onClick={openComm}>
          {postSource(p)}
        </div>
        <div className={styles.meta}>
          {p.ad ? (
            'Ad'
          ) : (
            <>
              · <Age time={p.time} at={p.at} />
            </>
          )}
        </div>
        <div className={styles.spacer} />
        <div
          className={styles.more}
          onClick={() => actions.openSheet('more', p.id)}
          aria-label="More options"
        >
          <Icon name="more_vert" size={24} />
        </div>
      </div>
      <div className={styles.title} onClick={open}>
        {p.title}
      </div>
      <div className={styles.pic} style={{ background: p.bg }} onClick={open}>
        <span className={styles.picE}>{p.e}</span>
        <span className={styles.picE2}>{p.e2}</span>
        {awarded && <div className={styles.awarded}>🏅 Awarded</div>}
      </div>
      {p.ad && (
        <div className={styles.ad}>
          <div className={styles.site}>{p.site}</div>
          <div className={styles.shop} onClick={actions.shop}>
            Shop Now
          </div>
        </div>
      )}
      <PostActions postId={p.id} votes={p.votes} vote={vote} ncom={ncom} opensPost />
    </div>
  );
});
