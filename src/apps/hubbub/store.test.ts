import { describe, expect, it } from 'vitest';
import { DEFAULT_ACTIVITY } from './activity';
import { makePost } from './feed';
import { myComment } from './comments';
import {
  activityStore,
  commentsStore,
  isActivity,
  isMyPostList,
  isPostedCommentList,
  postsStore,
} from './store';

const put = (key: string, d: unknown, v = 1) =>
  localStorage.setItem(`phoney:${key}`, JSON.stringify({ v, d }));

const post = makePost({ c: 'puppies', title: 'Hi', body: '', scene: 0 }, 5000, 5000);
const comment = myComment([], 1, 'Hello', null, 6000);

describe('validators', () => {
  it('accepts well-formed activity, with fields missing', () => {
    expect(isActivity(DEFAULT_ACTIVITY)).toBe(true);
    expect(isActivity({ votes: { 1: 1, 2: -1 } })).toBe(true);
    expect(isActivity({ votes: { 1: 2 } })).toBe(false);
    expect(isActivity({ hidden: { 1: false } })).toBe(false);
    expect(isActivity({ joined: { puppies: 'yes' } })).toBe(false);
    expect(isActivity([])).toBe(false);
  });

  it('accepts my posts only', () => {
    expect(isMyPostList([post])).toBe(true);
    expect(isMyPostList([{ ...post, c: 'nowhere' }])).toBe(false);
    expect(isMyPostList([{ ...post, title: ' ' }])).toBe(false);
    expect(isMyPostList([post, post])).toBe(false);
    expect(isMyPostList([{ ...post, mine: undefined }])).toBe(false);
  });

  it('accepts posted comments with a known avatar', () => {
    expect(isPostedCommentList([comment])).toBe(true);
    expect(isPostedCommentList([{ ...comment, av: 99 }])).toBe(false);
    expect(isPostedCommentList([{ ...comment, parent: 'x' }])).toBe(false);
    expect(isPostedCommentList([comment, comment])).toBe(false);
  });
});

describe('stores', () => {
  it('fill in missing activity fields from the defaults', () => {
    put('hubbub.activity', { votes: { 1: 1 } });
    expect(activityStore.get()).toEqual({ ...DEFAULT_ACTIVITY, votes: { 1: 1 } });
  });

  it('fall back to defaults for corrupt or old data', () => {
    put('hubbub.activity', { votes: 'lots' });
    expect(activityStore.get()).toEqual(DEFAULT_ACTIVITY);
    put('hubbub.posts', [post], 0);
    expect(postsStore.get()).toEqual([]);
    localStorage.setItem('phoney:hubbub.comments', '{oops');
    expect(commentsStore.get()).toEqual([]);
  });
});
