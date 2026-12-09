import { describe, expect, it } from 'vitest';
import { PICS, TRY_WORDS, findPic, picFor, relatedPics } from './searchData';

describe('findPic', () => {
  it('matches exact words, prefixes, and words inside the query', () => {
    expect(findPic('Puppy')!.emoji).toBe('🐶');
    expect(findPic('dino')!.word).toBe('dinosaur');
    expect(findPic('a big fire truck')!.word).toBe('fire truck');
    expect(findPic('  ')).toBeNull();
  });

  it('always finds something for gibberish, starting with the same letter when possible', () => {
    const hit = findPic('bzzzt')!;
    expect(hit.word[0]).toBe('b');
    expect(findPic('bzzzt')).toEqual(hit);
    expect(findPic('qqq')).not.toBeNull();
  });
});

describe('relatedPics', () => {
  it('returns up to 8 distinct emoji from the same category', () => {
    const hit = findPic('dog')!;
    const rel = relatedPics(hit);
    expect(rel.length).toBe(8);
    expect(rel.every((p) => p.cat === 'animals' && p.emoji !== hit.emoji)).toBe(true);
    expect(new Set(rel.map((p) => p.emoji)).size).toBe(8);
  });
});

it('every "try searching" word has a picture', () => {
  for (const w of TRY_WORDS) expect(PICS.some((p) => p.word === w)).toBe(true);
  expect(picFor('rocket').emoji).toBe('🚀');
});
