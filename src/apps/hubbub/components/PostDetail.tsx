import { memo, useCallback, useMemo, useRef } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { BRAND_COLOR, COMMUNITIES } from '../data/communities';
import { voteOf, type Activity } from '../activity';
import { buildThread, seedComments, SEED_COMMENT_COUNT } from '../comments';
import { useActions } from '../context';
import { postSource } from '../feed';
import type { Comment, Post, PostedComment } from '../types';
import { Age } from './common';
import { CommentRow } from './CommentRow';
import { Composer, type ComposerHandle } from './Composer';
import { PostActions } from './PostActions';
import shared from '../Hubbub.module.css';
import styles from './PostDetail.module.css';

interface Props {
  sb: number;
  post: Post;
  activity: Activity;
  /** Comments posted on this post (mine and the replies to them), oldest first. */
  posted: readonly PostedComment[];
  /** When the screen opened: comments newer than this pop in. */
  openedAt: number;
}

/** A post with its comments, and the comment box. */
export const PostDetail = memo(function PostDetail({
  sb,
  post: p,
  activity,
  posted,
  openedAt,
}: Props) {
  const phone = usePhone();
  const actions = useActions();
  const scrollRef = useRef<HTMLDivElement>(null);
  const composer = useRef<ComposerHandle>(null);
  const rows = useMemo(() => buildThread(seedComments(p.id), posted), [p.id, posted]);
  const color = p.c ? COMMUNITIES[p.c].color : BRAND_COLOR;

  const reply = useCallback((c: Comment) => composer.current?.reply(c), []);
  const scrollDown = () => {
    phone.sound('tap');
    scrollRef.current?.scrollBy?.({ top: 320, behavior: 'smooth' });
  };

  return (
    <>
      <div className={styles.head} style={{ background: color, paddingTop: sb }}>
        <div className={styles.bar}>
          <div className={shared.btn} onClick={actions.goBack} aria-label="Close">
            <Icon name="close" size={28} />
          </div>
          <div className={styles.source} onClick={() => actions.openComm(p.c)}>
            {postSource(p)}
          </div>
          <div className={styles.headBtn} onClick={actions.openSearch} aria-label="Search">
            <Icon name="search" size={26} />
          </div>
          <div className={styles.headBtn} onClick={actions.sort} aria-label="Sort">
            <Icon name="tune" size={26} />
          </div>
          <div
            className={styles.headBtn}
            onClick={() => actions.openSheet('more', p.id)}
            aria-label="More options"
          >
            <Icon name="more_vert" size={26} />
          </div>
        </div>
      </div>
      <div ref={scrollRef} className={styles.scroll} data-testid="hb-detail">
        <div className={styles.post}>
          <div className={styles.byline}>
            <span className={styles.user}>{p.user}</span>
            <span className={styles.time}>
              · <Age time={p.time} at={p.at} />
            </span>
          </div>
          <div className={styles.title}>{p.title}</div>
          <div className={styles.pic} style={{ background: p.bg }}>
            <span className={styles.picE}>{p.e}</span>
            <span className={styles.picE2}>{p.e2}</span>
          </div>
          <PostActions
            postId={p.id}
            votes={p.votes}
            vote={voteOf(activity.votes, p.id)}
            ncom={SEED_COMMENT_COUNT + posted.length}
            className={styles.actions}
          />
        </div>
        {rows.map(({ comment: c, depth }) => (
          <CommentRow
            key={c.id}
            comment={c}
            depth={depth}
            vote={voteOf(activity.cvotes, c.id)}
            awarded={!!activity.cawards[c.id]}
            fresh={c.at !== undefined && c.at > openedAt}
            onReply={reply}
          />
        ))}
        <div className={styles.end} />
      </div>
      <div className={styles.fab} onClick={scrollDown} aria-label="Scroll down">
        <Icon name="expand_more" size={32} />
      </div>
      <Composer ref={composer} postId={p.id} />
    </>
  );
});
