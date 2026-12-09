import { describe, expect, it } from 'vitest';
import { IMAGES } from './data/images';
import { afterDelete, isIdList, stepImage, toggleId } from './gallery';
import { favoritesStore, trashStore } from './store';

const three = IMAGES.slice(0, 3); // IMG_1201..1203

describe('stepImage', () => {
  it('steps and wraps around', () => {
    expect(stepImage(three, 'IMG_1201', 1)).toBe('IMG_1202');
    expect(stepImage(three, 'IMG_1203', 1)).toBe('IMG_1201');
    expect(stepImage(three, 'IMG_1201', -1)).toBe('IMG_1203');
  });

  it('handles an empty gallery', () => {
    expect(stepImage([], 'IMG_1201', 1)).toBeNull();
  });
});

describe('afterDelete', () => {
  it('shows the next picture, or the previous one after the last', () => {
    expect(afterDelete(three, 'IMG_1202')).toBe('IMG_1203');
    expect(afterDelete(three, 'IMG_1203')).toBe('IMG_1202');
    expect(afterDelete(three, 'IMG_1201')).toBe('IMG_1202');
  });

  it('closes the viewer when nothing is left', () => {
    expect(afterDelete(three.slice(0, 1), 'IMG_1201')).toBeNull();
  });
});

describe('toggleId / isIdList', () => {
  it('adds or removes an id', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('accepts only string arrays', () => {
    expect(isIdList(['a'])).toBe(true);
    expect(isIdList([])).toBe(true);
    expect(isIdList([1])).toBe(false);
    expect(isIdList({ 0: 'a' })).toBe(false);
  });
});

describe('stores', () => {
  it('start with the unicorn drawing as a favorite and an empty trash', () => {
    expect(favoritesStore.get()).toEqual(['IMG_1208']);
    expect(trashStore.get()).toEqual([]);
  });

  it('fall back to defaults on old or corrupt data', () => {
    localStorage.setItem(favoritesStore.key, JSON.stringify({ v: 1, d: { IMG_1201: true } }));
    localStorage.setItem(trashStore.key, JSON.stringify({ v: 0, d: ['IMG_1201'] }));
    expect(favoritesStore.get()).toEqual(['IMG_1208']);
    expect(trashStore.get()).toEqual([]);
    localStorage.setItem(trashStore.key, '{not json');
    expect(trashStore.get()).toEqual([]);
  });
});
