import { describe, expect, it } from 'vitest';
import { COMMENTERS } from './data/comments';
import { ME } from './data/profile';
import {
  MAX_COMMENTS,
  addComment,
  buildThread,
  commentCount,
  commentsOn,
  mention,
  myComment,
  nextId,
  postedCounts,
  replyTo,
  seedComments,
} from './comments';
import type { PostedComment } from './types';

const posted = (over: Partial<PostedComment> & { id: number }): PostedComment => ({
  postId: 1,
  parent: null,
  user: 'u/x',
  text: 'hi',
  votes: 1,
  av: 0,
  at: 0,
  mine: true,
  ...over,
});

const ids = (rows: ReturnType<typeof buildThread>) => rows.map((r) => [r.comment.id, r.depth]);

describe('seedComments', () => {
  it('gives every post the prototype’s four comments, the second a reply', () => {
    const c = seedComments(1);
    expect(c.map((x) => x.id)).toEqual([101, 102, 103, 104]);
    expect(c.map((x) => x.parent)).toEqual([null, 101, null, null]);
    expect(c.map((x) => x.user)).toEqual([
      COMMENTERS[3]!.user,
      COMMENTERS[4]!.user,
      COMMENTERS[5]!.user,
      COMMENTERS[8]!.user,
    ]);
    expect(c.map((x) => x.votes)).toEqual([30, 9, 13, 4]);
    expect(c.map((x) => x.av)).toEqual([1, 4, 6, 8]);
    expect(c.map((x) => x.time)).toEqual(['1h', '16m', '57m', '2h']);
  });

  it('keeps scores small on my posts (timestamp ids)', () => {
    const c = seedComments(1_765_000_000_123);
    expect(c.every((x) => x.votes < 100)).toBe(true);
    expect(new Set(c.map((x) => x.id)).size).toBe(4);
  });
});

describe('buildThread', () => {
  const seed = seedComments(1);

  it('shows the seed comments with the reply nested', () => {
    expect(ids(buildThread(seed, []))).toEqual([
      [101, 0],
      [102, 1],
      [103, 0],
      [104, 0],
    ]);
  });

  it('puts my newest comments on top and replies at the end of their thread', () => {
    const rows = buildThread(seed, [
      posted({ id: 1000 }),
      posted({ id: 1001, parent: 1000 }), // a reply to mine
      posted({ id: 1002, parent: 101 }), // my reply to a seed comment
      posted({ id: 1003 }),
      posted({ id: 1004, parent: 102 }), // a reply to a reply joins the same thread
    ]);
    expect(ids(rows)).toEqual([
      [1003, 0],
      [1000, 0],
      [1001, 1],
      [101, 0],
      [102, 1],
      [1002, 1],
      [1004, 1],
      [103, 0],
      [104, 0],
    ]);
  });

  it('skips replies whose thread is gone', () => {
    expect(buildThread([], [posted({ id: 5, parent: 4 })])).toEqual([]);
  });
});

describe('counting', () => {
  it('counts posted comments per post on top of the four seed ones', () => {
    const all = [posted({ id: 1 }), posted({ id: 2, postId: 7 }), posted({ id: 3 })];
    const counts = postedCounts(all);
    expect(commentCount(counts, 1)).toBe(6);
    expect(commentCount(counts, 7)).toBe(5);
    expect(commentCount(counts, 9)).toBe(4);
    expect(commentsOn(all, 1).map((c) => c.id)).toEqual([1, 3]);
  });
});

describe('making comments', () => {
  it('uses the time as id, bumped past existing ids', () => {
    expect(nextId(500, [])).toBe(500);
    expect(nextId(500, [{ id: 500 }, { id: 3 }])).toBe(501);
  });

  it('writes my comment and someone’s reply to it', () => {
    const mine = myComment([], 4, 'Hello', 103, 1000);
    expect(mine).toEqual({
      id: 1000,
      postId: 4,
      parent: 103,
      user: ME.user,
      text: 'Hello',
      votes: 1,
      av: ME.av,
      at: 1000,
      mine: true,
    });
    const r = replyTo([mine], mine, 'So true! 😂', 'u/bubbles', 3, 1000);
    expect(r).toMatchObject({ id: 1001, postId: 4, parent: 1000, user: 'u/bubbles', mine: false });
  });

  it('keeps only the newest comments', () => {
    let list: PostedComment[] = [];
    for (let i = 1; i <= MAX_COMMENTS + 5; i++) list = addComment(list, posted({ id: i }));
    expect(list).toHaveLength(MAX_COMMENTS);
    expect(list[0]!.id).toBe(6);
  });

  it('starts a reply with an @mention', () => {
    expect(mention('u/sunnyday')).toBe('@sunnyday ');
  });
});
