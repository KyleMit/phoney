import { describe, expect, it } from 'vitest';
import { COMMUNITIES, COMMUNITY_IDS, DEFAULT_JOINED } from './data/communities';
import { INBOX } from './data/inbox';
import { SCENES, SEED_POSTS } from './data/posts';
import { ME } from './data/profile';
import {
  MAX_POSTS,
  addPost,
  allPosts,
  feedPosts,
  findPost,
  growPost,
  makePost,
  postSource,
  profileStats,
  visiblePosts,
} from './feed';
import type { Post } from './types';

const ids = (posts: readonly Post[]) => posts.map((p) => p.id);
const draft = { c: 'snow' as const, title: '  Snow!  ', body: 'So cold', scene: 2 };

describe('seed data', () => {
  it('has unique post ids and known communities; inbox posts exist', () => {
    expect(new Set(ids(SEED_POSTS)).size).toBe(SEED_POSTS.length);
    for (const p of SEED_POSTS) {
      if (p.ad) expect(p.c).toBeUndefined();
      else expect(COMMUNITY_IDS).toContain(p.c);
    }
    for (const n of INBOX) if (n.post !== null) expect(findPost(SEED_POSTS, n.post)).toBeDefined();
    expect(Object.keys(COMMUNITIES)).toEqual([...COMMUNITY_IDS]);
  });
});

describe('feeds', () => {
  const visible = visiblePosts(allPosts([]), { 2: true });

  it('hides hidden posts', () => {
    expect(ids(visible)).toEqual([1, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('For You shows everything; Following only joined communities (no ads)', () => {
    expect(ids(feedPosts(visible, null, 'foryou', DEFAULT_JOINED))).toEqual(ids(visible));
    expect(ids(feedPosts(visible, null, 'following', DEFAULT_JOINED))).toEqual([1, 4, 5, 7]);
    expect(feedPosts(visible, null, 'following', {})).toEqual([]);
  });

  it('a community page shows only its posts', () => {
    expect(ids(feedPosts(visible, 'snow', 'following', {}))).toEqual([6]);
  });

  it('puts my posts first', () => {
    const mine = makePost(draft, 2000, 2000);
    expect(ids(allPosts([mine])).slice(0, 2)).toEqual([2000, 1]);
  });
});

describe('my posts', () => {
  it('makes a post from the draft with the chosen picture', () => {
    const p = makePost(draft, 7, 1234);
    expect(p).toEqual({
      id: 7,
      c: 'snow',
      user: ME.user,
      at: 1234,
      title: 'Snow!',
      body: 'So cold',
      bg: SCENES[2]!.bg,
      e: SCENES[2]!.e,
      e2: '✨',
      votes: 1,
      mine: true,
    });
  });

  it('picks a random picture when none was chosen', () => {
    const p = makePost({ ...draft, scene: null }, 7, 0, () => 0.99);
    expect(p.e).toBe(SCENES.at(-1)!.e);
  });

  it('keeps the newest posts and grows one post’s votes', () => {
    let mine: Post[] = [];
    for (let i = 1; i <= MAX_POSTS + 1; i++) mine = addPost(mine, makePost(draft, i, i));
    expect(mine).toHaveLength(MAX_POSTS);
    expect(mine[0]!.id).toBe(MAX_POSTS + 1);
    const grown = growPost(mine, mine[1]!.id, 3);
    expect(grown[1]!.votes).toBe(4);
    expect(grown[0]).toBe(mine[0]);
  });

  it('labels sources and profile stats', () => {
    expect(postSource(SEED_POSTS[0]!)).toBe('h/puppies');
    expect(postSource(SEED_POSTS[2]!)).toBe('u/ToyBarn');
    expect(profileStats(2, 3)).toEqual({ karma: 1264, contributions: 5 });
  });
});
