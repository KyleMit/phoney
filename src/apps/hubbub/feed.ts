/** Posts (no React): which ones a feed shows, making and growing my posts. */
import { COMMUNITIES, type CommunityId } from './data/communities';
import { MY_POST_E2, SCENES, SEED_POSTS } from './data/posts';
import { ME } from './data/profile';
import type { FlagMap, JoinMap } from './activity';
import type { Post } from './types';

/** Most of my posts kept (oldest are dropped first). */
export const MAX_POSTS = 50;

export type FeedTab = 'foryou' | 'following';

/** My posts (newest first) above the seed posts, hidden ones included. */
export function allPosts(mine: readonly Post[]): Post[] {
  return [...mine, ...SEED_POSTS];
}

export function visiblePosts(posts: readonly Post[], hidden: FlagMap): Post[] {
  return posts.filter((p) => !hidden[p.id]);
}

/**
 * The posts a list shows: one community's (on its page), or the home feed:
 * everything on For You, only joined communities (so no ads) on Following.
 */
export function feedPosts(
  visible: readonly Post[],
  comm: CommunityId | null,
  tab: FeedTab,
  joined: JoinMap,
): Post[] {
  if (comm) return visible.filter((p) => p.c === comm);
  if (tab === 'following') return visible.filter((p) => p.c !== undefined && !!joined[p.c]);
  return [...visible];
}

export function findPost(posts: readonly Post[], id: number): Post | undefined {
  return posts.find((p) => p.id === id);
}

export interface PostDraft {
  c: CommunityId;
  title: string;
  body: string;
  /** Index into SCENES, or null for a random picture. */
  scene: number | null;
}

/** A new post of mine. `rand` (0..1) picks the picture when none was chosen. */
export function makePost(
  d: PostDraft,
  id: number,
  now: number,
  rand: () => number = Math.random,
): Post {
  const sc = SCENES[d.scene ?? Math.floor(rand() * SCENES.length)] ?? SCENES[0]!;
  return {
    id,
    c: d.c,
    user: ME.user,
    at: now,
    title: d.title.trim(),
    body: d.body,
    bg: sc.bg,
    e: sc.e,
    e2: MY_POST_E2,
    votes: 1,
    mine: true,
  };
}

/** Puts a new post of mine on top, keeping only the newest MAX_POSTS. */
export function addPost(mine: readonly Post[], post: Post, cap = MAX_POSTS): Post[] {
  return [post, ...mine].slice(0, cap);
}

/** Adds `by` upvotes to my post `id` (other posts keep their identity). */
export function growPost(mine: readonly Post[], id: number, by: number): Post[] {
  return mine.map((p) => (p.id === id ? { ...p, votes: p.votes + by } : p));
}

/** "h/puppies" for a community post, the poster for an ad. */
export function postSource(p: Post): string {
  return p.c ? 'h/' + COMMUNITIES[p.c].name : p.user;
}

/** Karma and contributions on the You tab. */
export function profileStats(myPosts: number, myComments: number) {
  return {
    karma: ME.karmaBase + myPosts * ME.karmaPerPost,
    contributions: myPosts + myComments,
  };
}
