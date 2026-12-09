import { describe, expect, it } from 'vitest';
import { SEED_POSTS } from './data/posts';
import { TRENDING } from './data/search';
import { search, trendingQuery } from './search';

const titles = (q: string) => search(q, SEED_POSTS).map((r) => r.title);

describe('search', () => {
  it('finds nothing for a blank query', () => {
    expect(search('  ', SEED_POSTS)).toEqual([]);
  });

  it('lists matching communities first, then posts by title or community', () => {
    expect(titles('dino')).toEqual(['h/dinosaurs', 'T-Rex vs Triceratops. Who wins?']);
    expect(search('Dino', SEED_POSTS)[0]).toMatchObject({
      kind: 'comm',
      comm: 'dinos',
      sub: '910k members',
    });
    expect(search('moon', SEED_POSTS)).toEqual([
      expect.objectContaining({ kind: 'post', postId: 4, sub: 'h/space' }),
    ]);
  });

  it('finds ads by title, labelled Sponsored', () => {
    expect(search('blocks', SEED_POSTS)).toEqual([
      expect.objectContaining({ postId: 3, sub: 'Sponsored' }),
    ]);
  });

  it('only searches the posts it is given', () => {
    expect(
      search(
        'moon',
        SEED_POSTS.filter((p) => p.id !== 4),
      ),
    ).toEqual([]);
  });
});

describe('trendingQuery', () => {
  it('searches the first word after the emoji', () => {
    expect(TRENDING.map(trendingQuery)).toEqual(['puppy', 'fire', 'dinosaur', 'the', 'cupcakes']);
  });
});
