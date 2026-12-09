/**
 * What Hubbub remembers across reloads: my votes, awards, saved / hidden
 * posts, joined communities and read inbox items (`activity`), my posts, and
 * my comments with the replies they got. Everything is shape-checked on load,
 * so old or corrupt data falls back to the defaults.
 */
import { createStore } from '@/lib/storage';
import { DEFAULT_ACTIVITY, type Activity } from './activity';
import { isCommunityId } from './data/communities';
import { AVATARS } from './data/comments';
import { MAX_COMMENTS } from './comments';
import { MAX_POSTS } from './feed';
import type { Post, PostedComment } from './types';

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isMap = (x: unknown, ok: (v: unknown) => boolean) => isObj(x) && Object.values(x).every(ok);

const isVote = (v: unknown) => v === 1 || v === -1;
const isTrue = (v: unknown) => v === true;
const isBool = (v: unknown) => typeof v === 'boolean';

/** Every field is optional (missing ones come from the defaults) but must be well-formed. */
export function isActivity(x: unknown): x is Partial<Activity> {
  if (!isObj(x)) return false;
  const ok = (key: keyof Activity, val: (v: unknown) => boolean) =>
    x[key] === undefined || isMap(x[key], val);
  return (
    ok('votes', isVote) &&
    ok('cvotes', isVote) &&
    ok('awards', isTrue) &&
    ok('cawards', isTrue) &&
    ok('saved', isTrue) &&
    ok('hidden', isTrue) &&
    ok('joined', isBool) &&
    ok('read', isTrue)
  );
}

const uniqueIds = (list: readonly { id: number }[]) =>
  new Set(list.map((x) => x.id)).size === list.length;

export function isMyPost(x: unknown): x is Post {
  return (
    isObj(x) &&
    isNum(x.id) &&
    isCommunityId(x.c) &&
    isStr(x.user) &&
    isNum(x.at) &&
    isStr(x.title) &&
    x.title.trim() !== '' &&
    isStr(x.body) &&
    isStr(x.bg) &&
    isStr(x.e) &&
    isStr(x.e2) &&
    isNum(x.votes) &&
    x.mine === true
  );
}

export function isMyPostList(x: unknown): x is Post[] {
  return Array.isArray(x) && x.length <= MAX_POSTS && x.every(isMyPost) && uniqueIds(x);
}

export function isPostedComment(x: unknown): x is PostedComment {
  return (
    isObj(x) &&
    isNum(x.id) &&
    isNum(x.postId) &&
    (x.parent === null || isNum(x.parent)) &&
    isStr(x.user) &&
    isStr(x.text) &&
    isNum(x.votes) &&
    Number.isInteger(x.av) &&
    (x.av as number) >= 0 &&
    (x.av as number) < AVATARS.length &&
    isNum(x.at) &&
    typeof x.mine === 'boolean'
  );
}

export function isPostedCommentList(x: unknown): x is PostedComment[] {
  return Array.isArray(x) && x.length <= MAX_COMMENTS && x.every(isPostedComment) && uniqueIds(x);
}

export const activityStore = createStore<Activity>('hubbub.activity', {
  version: 1,
  defaults: DEFAULT_ACTIVITY,
  validate: isActivity,
});

export const postsStore = createStore<Post[]>('hubbub.posts', {
  version: 1,
  defaults: [],
  validate: isMyPostList,
});

export const commentsStore = createStore<PostedComment[]>('hubbub.comments', {
  version: 1,
  defaults: [],
  validate: isPostedCommentList,
});
