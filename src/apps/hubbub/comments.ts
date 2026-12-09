/**
 * Comment threads (no React): each post's seed comments, the comments I post
 * (and the pretend replies to them), and how they nest for display.
 */
import { AVATARS, COMMENTERS } from './data/comments';
import { ME } from './data/profile';
import type { Comment, PostedComment } from './types';

/** Most posted comments kept (oldest are dropped first). */
export const MAX_COMMENTS = 200;

/** Every post shows this many seed comments. */
export const SEED_COMMENT_COUNT = 4;

/**
 * The four comments every post starts with, picked from the pool by post id
 * (prototype `seedComments`). The second one replies to the first.
 */
export function seedComments(postId: number): Comment[] {
  const n = COMMENTERS.length;
  const at = (k: number) => COMMENTERS[(postId * 3 + k) % n]!;
  const av = (k: number) => (postId + k) % AVATARS.length;
  // Seed posts have ids 1-9; my posts have timestamp ids, so their comment
  // scores use the last digit instead of growing into the billions.
  const k = postId % 10;
  const first = postId * 100 + 1;
  return [
    { id: first, parent: null, ...at(0), votes: 27 + k * 3, time: '1h', av: av(0) },
    { id: first + 1, parent: first, ...at(1), votes: 9, time: '16m', av: av(3) },
    { id: first + 2, parent: null, ...at(2), votes: 12 + k, time: '57m', av: av(5) },
    { id: first + 3, parent: null, ...at(5), votes: 4, time: '2h', av: av(7) },
  ];
}

export interface CommentRow {
  comment: Comment;
  /** 0 = top level; 1 = a reply (replies to replies are shown at the same depth). */
  depth: 0 | 1;
}

/**
 * The comment list as shown: my newest top-level comments first, then the
 * seed comments; each top-level comment followed by every reply in its thread,
 * oldest first. Replies whose thread is gone (dropped by the cap) are skipped.
 */
export function buildThread(
  seed: readonly Comment[],
  posted: readonly PostedComment[],
): CommentRow[] {
  const replies = new Map<number, Comment[]>();
  const rootOf = new Map<number, number>();
  const seedTops: Comment[] = [];
  const myTops: Comment[] = [];
  const add = (c: Comment, tops: Comment[], newestFirst: boolean) => {
    if (c.parent === null) {
      if (newestFirst) tops.unshift(c);
      else tops.push(c);
      rootOf.set(c.id, c.id);
      replies.set(c.id, []);
      return;
    }
    const root = rootOf.get(c.parent);
    if (root === undefined) return;
    rootOf.set(c.id, root);
    replies.get(root)!.push(c);
  };
  for (const c of seed) add(c, seedTops, false);
  for (const c of posted) add(c, myTops, true);
  const rows: CommentRow[] = [];
  for (const top of [...myTops, ...seedTops]) {
    rows.push({ comment: top, depth: 0 });
    for (const r of replies.get(top.id)!) rows.push({ comment: r, depth: 1 });
  }
  return rows;
}

/** The posted comments on one post, oldest first. */
export function commentsOn(all: readonly PostedComment[], postId: number): PostedComment[] {
  return all.filter((c) => c.postId === postId);
}

/** How many posted comments each post has. */
export function postedCounts(all: readonly PostedComment[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const c of all) counts.set(c.postId, (counts.get(c.postId) ?? 0) + 1);
  return counts;
}

/** A post's comment count: its seed comments plus the posted ones. */
export function commentCount(counts: ReadonlyMap<number, number>, postId: number): number {
  return SEED_COMMENT_COUNT + (counts.get(postId) ?? 0);
}

/** A fresh id: the time, bumped past the newest existing one if needed. */
export function nextId(now: number, existing: readonly { id: number }[]): number {
  const last = existing.reduce((m, x) => Math.max(m, x.id), 0);
  return Math.max(now, last + 1);
}

/** Appends a comment, keeping only the newest MAX_COMMENTS. */
export function addComment(
  list: readonly PostedComment[],
  c: PostedComment,
  cap = MAX_COMMENTS,
): PostedComment[] {
  return [...list, c].slice(-cap);
}

/** My comment on a post (a reply when `parent` is set). */
export function myComment(
  list: readonly PostedComment[],
  postId: number,
  text: string,
  parent: number | null,
  now: number,
): PostedComment {
  return {
    id: nextId(now, list),
    postId,
    parent,
    user: ME.user,
    text,
    votes: 1,
    av: ME.av,
    at: now,
    mine: true,
  };
}

/** Someone's pretend reply to my comment `to`. */
export function replyTo(
  list: readonly PostedComment[],
  to: PostedComment,
  text: string,
  user: string,
  av: number,
  now: number,
): PostedComment {
  return {
    id: nextId(now, list),
    postId: to.postId,
    parent: to.id,
    user,
    text,
    votes: 1,
    av,
    at: now,
    mine: false,
  };
}

/** What the composer starts with when replying to `user` ("u/sunnyday" -> "@sunnyday "). */
export function mention(user: string): string {
  return '@' + user.slice(2) + ' ';
}
