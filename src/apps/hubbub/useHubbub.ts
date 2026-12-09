import { useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Intent, PhoneServices } from '@/shell/phone/types';
import { useAppVisible, useBackHandler, useIntent, useStatusTone } from '@/shell/phone/context';
import { usePersistentState } from '@/lib/usePersistentState';
import { useInterval, useTimeouts } from '@/lib/timers';
import { pick, randInt } from '@/lib/random';
import { activityReducer, toggleVote, voteOf, type ActivityAction } from './activity';
import { COMMUNITIES, DEFAULT_POST_COMMUNITY } from './data/communities';
import { AVATARS, COMMENTERS, REPLY_AFTER_MS, REPLY_LINES } from './data/comments';
import { addComment, myComment, nextId, replyTo } from './comments';
import { addPost, allPosts, findPost, growPost, makePost } from './feed';
import { INITIAL_NAV, backStep, navReducer, statusTone, topScreen } from './nav';
import { activityStore, commentsStore, postsStore } from './store';
import type { HubbubActions } from './context';
import type { HubbubIntent, PostedComment } from './types';

/** After I post, my post gains 1–3 upvotes this often, this many times. */
const GROW_MS = 1800;
const GROW_TICKS = 13;

/**
 * All of Hubbub's state and behaviour: where the app is (`nav`), what I did
 * (`activity`, persisted), my posts and comments (persisted), the pretend
 * reply to my latest comment and the upvotes my new post collects.
 */
export function useHubbub(phone: PhoneServices, intent: Intent<HubbubIntent> | undefined) {
  const [nav, dispatch] = useReducer(navReducer, INITIAL_NAV);
  const [activity, setActivity] = usePersistentState(activityStore);
  const [myPosts, setMyPosts] = usePersistentState(postsStore);
  const [comments, setComments] = usePersistentState(commentsStore);
  const [growing, setGrowing] = useState<number | null>(null);
  const growLeft = useRef(0);
  const replyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const timeouts = useTimeouts();
  const visible = useAppVisible();
  const posts = useMemo(() => allPosts(myPosts), [myPosts]);

  // Actions are created once and read the current state from here.
  const live = useRef({ nav, activity, posts, comments });
  useLayoutEffect(() => {
    live.current = { nav, activity, posts, comments };
  });

  const actions = useMemo((): HubbubActions => {
    const act = (a: ActivityAction) => setActivity((s) => activityReducer(s, a));
    const closeSheet = () => dispatch({ type: 'sheet', sheet: null });
    const tapToast = (text: string) => {
      phone.sound('tap');
      phone.toast(text);
    };

    const back = () => {
      const { nav } = live.current;
      if (!backStep(nav)) return false;
      if (!nav.sheet && !nav.drawer && nav.stack.length) phone.closeKeyboard();
      dispatch({ type: 'back' });
      return true;
    };

    const openPost = (id: number) => {
      phone.sound('tap');
      phone.closeKeyboard();
      dispatch({ type: 'openPost', postId: id, at: Date.now() });
    };

    /** Someone answers my comment; I hear it if I'm looking at that post, else get a notification. */
    const landReply = (mine: PostedComment) => {
      const user = pick(COMMENTERS).user;
      const text = pick(REPLY_LINES);
      const av = randInt(0, AVATARS.length - 1);
      const now = Date.now();
      setComments((list) => addComment(list, replyTo(list, mine, text, user, av, now)));
      const top = topScreen(live.current.nav);
      if (top?.name === 'detail' && top.postId === mine.postId && phone.isActive('hubbub')) {
        phone.sound('recv');
      } else {
        phone.notify({
          app: 'hubbub',
          title: user + ' replied to you',
          text,
          intent: { post: mine.postId } satisfies HubbubIntent,
        });
      }
    };

    return {
      back,
      goBack() {
        phone.sound('nav');
        back();
      },
      setTab(tab) {
        phone.sound('tap');
        phone.closeKeyboard();
        dispatch({ type: 'tab', tab });
      },
      setFeedTab(feedTab) {
        phone.sound('tap');
        dispatch({ type: 'feedTab', feedTab });
      },
      openDrawer() {
        phone.sound('swipe');
        dispatch({ type: 'drawer', open: true });
      },
      closeDrawer: () => dispatch({ type: 'drawer', open: false }),
      openSearch() {
        phone.sound('tap');
        phone.closeKeyboard();
        dispatch({ type: 'openSearch' });
      },
      setQuery: (q) => dispatch({ type: 'query', q }),
      openPost,
      openComm(comm) {
        if (!comm) {
          phone.toast('Sponsored post');
          return;
        }
        phone.sound('tap');
        phone.closeKeyboard();
        dispatch({ type: 'openComm', comm });
      },
      toggleJoin(comm) {
        const on = !live.current.activity.joined[comm];
        const name = COMMUNITIES[comm].name;
        phone.sound(on ? 'success' : 'tap');
        phone.toast(on ? `Joined h/${name} 🎉` : `Left h/${name}`);
        act({ type: 'join', comm, on });
      },
      openCreate() {
        phone.sound('tap');
        phone.closeKeyboard();
        dispatch({ type: 'openCreate', comm: live.current.nav.comm ?? DEFAULT_POST_COMMUNITY });
      },
      submitPost(draft) {
        const now = Date.now();
        const post = makePost(draft, nextId(now, live.current.posts), now);
        phone.closeKeyboard();
        phone.sound('success');
        phone.toast(`Posted to h/${COMMUNITIES[draft.c].name}! 🎉`);
        setMyPosts((list) => addPost(list, post));
        dispatch({ type: 'posted' });
        growLeft.current = GROW_TICKS;
        setGrowing(post.id);
      },
      vote(id, dir) {
        const v = toggleVote(voteOf(live.current.activity.votes, id), dir);
        phone.sound(v === 1 ? 'pop' : 'tap');
        phone.vibrate(12);
        act({ type: 'vote', id, dir });
      },
      award(id) {
        if (live.current.activity.awards[id]) {
          phone.toast('Already awarded 🏅');
          return;
        }
        phone.sound('success');
        phone.vibrate(30);
        phone.toast('You gave an award! 🏅');
        act({ type: 'award', id });
      },
      openSheet(kind, postId) {
        phone.sound('tap');
        phone.closeKeyboard();
        dispatch({ type: 'sheet', sheet: { kind, postId } });
      },
      closeSheet,
      shareWith(name) {
        phone.sound('pop');
        phone.toast(`Shared with ${name} 💬`);
        closeSheet();
      },
      copyLink() {
        phone.sound('pop');
        phone.toast('Link copied 🔗');
        closeSheet();
      },
      save(id, on) {
        phone.sound('pop');
        phone.toast(on ? 'Saved ⭐' : 'Removed from saved');
        act({ type: 'save', id, on });
        closeSheet();
      },
      hide(id) {
        phone.sound('swipe');
        phone.toast('Post hidden 🙈');
        act({ type: 'hide', id });
        dispatch({ type: 'hidden', postId: id });
      },
      report() {
        tapToast('Thanks for letting us know 💛');
        closeSheet();
      },
      shop: () => tapToast('This is a pretend store 🧸'),
      sort: () => tapToast('Sorted by Best ⭐'),
      editProfile: () => tapToast('Looking great! 🦊'),
      openInbox(item) {
        act({ type: 'read', id: item.id });
        if (item.post !== null) {
          openPost(item.post);
        } else {
          phone.sound('tap');
          dispatch({ type: 'drawer', open: true });
        }
      },
      cvote(id, dir) {
        const v = toggleVote(voteOf(live.current.activity.cvotes, id), dir);
        phone.sound(v ? 'pop' : 'tap');
        act({ type: 'cvote', id, dir });
      },
      caward(id) {
        if (live.current.activity.cawards[id]) return;
        phone.sound('success');
        phone.toast('Award given! 🏅');
        act({ type: 'caward', id });
      },
      saveComment: () => tapToast('Comment saved ⭐'),
      postComment(postId, text, parent) {
        const mine = myComment(live.current.comments, postId, text, parent, Date.now());
        setComments((list) => addComment(list, mine));
        phone.toast('Comment posted 💬');
        // One reply at a time: a newer comment gets the reply instead.
        timeouts.clear(replyTimer.current);
        replyTimer.current = timeouts.set(() => landReply(mine), REPLY_AFTER_MS);
      },
    };
  }, [phone, setActivity, setMyPosts, setComments, timeouts]);

  // My new post collects upvotes while Hubbub is on screen.
  useInterval(
    () => {
      if (growing === null || growLeft.current <= 0) return;
      growLeft.current -= 1;
      const by = randInt(1, 3);
      setMyPosts((list) => growPost(list, growing, by));
      if (growLeft.current === 0) setGrowing(null);
    },
    growing !== null && visible ? GROW_MS : null,
  );

  useBackHandler('hubbub', actions.back);
  useStatusTone('hubbub', statusTone(nav));
  useIntent(intent, (it) => {
    if (typeof it.post !== 'number' || !findPost(live.current.posts, it.post)) return;
    phone.closeKeyboard();
    dispatch({ type: 'openPost', postId: it.post, at: Date.now() });
  });

  return { nav, activity, posts, myPosts, comments, actions };
}
