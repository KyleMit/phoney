import { memo, useMemo, useRef } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { INBOX, INBOX_BADGE_ITEMS } from './data/inbox';
import { commentsOn, postedCounts } from './comments';
import { ActionsContext } from './context';
import { feedPosts, findPost, visiblePosts } from './feed';
import { topScreen } from './nav';
import type { HubbubIntent } from './types';
import { useHubbub } from './useHubbub';
import { CommunityHeader, FeedHeader, FeedList } from './components/Feed';
import { NavBar } from './components/NavBar';
import { InboxTab, YouTab } from './components/Tabs';
import { PostDetail } from './components/PostDetail';
import { CreatePost } from './components/CreatePost';
import { SearchScreen } from './components/SearchScreen';
import { Drawer, Sheet } from './components/Overlays';
import styles from './Hubbub.module.css';

/** A community forum. Ported from Hubbub.dc.html. */
function Hubbub({ phone, sb, intent }: AppProps<HubbubIntent>) {
  const { nav, activity, posts, myPosts, comments, actions } = useHubbub(phone, intent);
  const scrollMemory = useRef(new Map<string, number>());

  const visible = useMemo(() => visiblePosts(posts, activity.hidden), [posts, activity.hidden]);
  const feed = useMemo(
    () => feedPosts(visible, nav.comm, nav.feedTab, activity.joined),
    [visible, nav.comm, nav.feedTab, activity.joined],
  );
  const counts = useMemo(() => postedCounts(comments), [comments]);
  const myCommentCount = useMemo(() => comments.filter((c) => c.mine).length, [comments]);
  const unread = INBOX.slice(0, INBOX_BADGE_ITEMS).filter((n) => !activity.read[n.id]).length;

  const top = topScreen(nav);
  const detailPost = top?.name === 'detail' ? findPost(posts, top.postId) : undefined;
  const detailId = detailPost?.id;
  const posted = useMemo(
    () => (detailId === undefined ? [] : commentsOn(comments, detailId)),
    [comments, detailId],
  );
  const sheetPost = nav.sheet ? findPost(posts, nav.sheet.postId) : undefined;

  return (
    <ActionsContext.Provider value={actions}>
      <div className={styles.root}>
        {!top && nav.tab === 'home' && (
          <>
            {nav.comm ? (
              <CommunityHeader sb={sb} comm={nav.comm} />
            ) : (
              <FeedHeader sb={sb} feedTab={nav.feedTab} />
            )}
            <FeedList
              posts={feed}
              activity={activity}
              counts={counts}
              comm={nav.comm}
              scrollKey={nav.comm ? `h/${nav.comm}` : nav.feedTab}
              scrollMemory={scrollMemory}
            />
          </>
        )}
        {!top && nav.tab === 'inbox' && <InboxTab sb={sb} read={activity.read} />}
        {!top && nav.tab === 'you' && (
          <YouTab sb={sb} myPosts={myPosts} myComments={myCommentCount} />
        )}
        {!top && <NavBar tab={nav.tab} unread={unread} />}

        {top?.name === 'detail' && detailPost && (
          <PostDetail
            key={detailPost.id}
            sb={sb}
            post={detailPost}
            activity={activity}
            posted={posted}
            openedAt={top.openedAt}
          />
        )}
        {top?.name === 'create' && <CreatePost sb={sb} initialComm={top.comm} />}
        {top?.name === 'search' && <SearchScreen sb={sb} q={top.q} posts={visible} />}

        {nav.drawer && <Drawer sb={sb} joined={activity.joined} />}
        {nav.sheet && sheetPost && (
          <Sheet
            kind={nav.sheet.kind}
            postId={sheetPost.id}
            saved={!!activity.saved[sheetPost.id]}
          />
        )}
      </div>
    </ActionsContext.Provider>
  );
}

export default memo(Hubbub);
