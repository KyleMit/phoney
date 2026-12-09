import { memo, useLayoutEffect, useRef, type RefObject, type UIEvent } from 'react';
import { Icon } from '@/shell/Icon';
import { COMMUNITIES, type CommunityId } from '../data/communities';
import { voteOf, type Activity } from '../activity';
import { commentCount } from '../comments';
import { useActions } from '../context';
import type { FeedTab } from '../feed';
import type { Post } from '../types';
import { PostCard } from './PostCard';
import shared from '../Hubbub.module.css';
import styles from './Feed.module.css';

const FEED_TABS: readonly { key: FeedTab; label: string }[] = [
  { key: 'foryou', label: 'For You' },
  { key: 'following', label: 'Following' },
];

/** Home: ☰, the search pill, For You / Following. */
export const FeedHeader = memo(function FeedHeader(p: { sb: number; feedTab: FeedTab }) {
  const actions = useActions();
  return (
    <div className={styles.feedHead} style={{ paddingTop: p.sb }}>
      <div className={styles.feedBar}>
        <div className={shared.btn} onClick={actions.openDrawer} aria-label="Communities">
          <Icon name="menu" size={30} />
        </div>
        <div className={styles.searchPill} onClick={actions.openSearch}>
          <div className={styles.logo}>
            <Icon name="forum" size={22} fill />
          </div>
          <div className={styles.searchText}>Search Hubbub</div>
        </div>
      </div>
      <div className={styles.feedTabs}>
        {FEED_TABS.map((t) => (
          <div
            key={t.key}
            className={
              t.key === p.feedTab ? `${styles.feedTab} ${styles.feedTabOn}` : styles.feedTab
            }
            onClick={() => actions.setFeedTab(t.key)}
          >
            {t.label}
          </div>
        ))}
      </div>
    </div>
  );
});

/** A community page's coloured header. */
export const CommunityHeader = memo(function CommunityHeader(p: { sb: number; comm: CommunityId }) {
  const actions = useActions();
  const cm = COMMUNITIES[p.comm];
  return (
    <div className={styles.commHead} style={{ background: cm.color, paddingTop: p.sb }}>
      <div className={styles.commBar}>
        <div className={shared.btn} onClick={actions.goBack} aria-label="Back">
          <Icon name="arrow_back" size={26} />
        </div>
        <div className={styles.commTitle}>h/{cm.name}</div>
        <div className={shared.btn} onClick={actions.openSearch} aria-label="Search">
          <Icon name="search" size={26} />
        </div>
      </div>
    </div>
  );
});

interface ListProps {
  posts: readonly Post[];
  activity: Activity;
  counts: ReadonlyMap<number, number>;
  /** A community page (with its banner), or null for the home feed. */
  comm: CommunityId | null;
  /** Which feed this is; each remembers its scroll position. */
  scrollKey: string;
  scrollMemory: RefObject<Map<string, number>>;
}

/** The scrolling list of post cards (home feed or a community page). */
export const FeedList = memo(function FeedList(p: ListProps) {
  const { scrollKey, scrollMemory } = p;
  const ref = useRef<HTMLDivElement>(null);

  // Coming back to a feed (from a post, another tab...) puts it where it was.
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = scrollMemory.current.get(scrollKey) ?? 0;
  }, [scrollKey, scrollMemory]);
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    scrollMemory.current.set(scrollKey, e.currentTarget.scrollTop);
  };

  return (
    <div
      ref={ref}
      className={p.comm ? styles.list : `${styles.list} ${styles.listHome}`}
      onScroll={onScroll}
      data-testid="hb-feed"
    >
      {p.comm && <CommunityBanner comm={p.comm} joined={!!p.activity.joined[p.comm]} />}
      {p.posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          vote={voteOf(p.activity.votes, post.id)}
          awarded={!!p.activity.awards[post.id]}
          ncom={commentCount(p.counts, post.id)}
        />
      ))}
      {p.posts.length === 0 && (
        <div className={styles.empty}>Nothing here yet. Join some communities! 🌱</div>
      )}
    </div>
  );
});

const CommunityBanner = memo(function CommunityBanner(p: { comm: CommunityId; joined: boolean }) {
  const actions = useActions();
  const cm = COMMUNITIES[p.comm];
  return (
    <div className={styles.banner}>
      <div className={styles.bannerIcon} style={{ background: cm.bg }}>
        {cm.icon}
      </div>
      <div className={styles.bannerInfo}>
        <div className={styles.bannerName}>h/{cm.name}</div>
        <div className={styles.bannerMeta}>
          {cm.members} members · {cm.online} online
        </div>
      </div>
      <div
        className={styles.join}
        style={{
          background: p.joined ? '#ffffff' : cm.color,
          color: p.joined ? cm.color : '#ffffff',
          borderColor: cm.color,
        }}
        onClick={() => actions.toggleJoin(p.comm)}
      >
        {p.joined ? 'Joined' : 'Join'}
      </div>
    </div>
  );
});
