/** Story viewer navigation and like-hearts. Pure. */
import { pick, randInt } from '@/lib/random';
import { STORIES, STORY_HEARTS, STORY_ORDER, type StoryOwner } from './data/stories';

export interface StoryPos {
  owner: StoryOwner;
  idx: number;
}

/** The next card: this person's next one, else the next person's first; null at the very end. */
export function nextStory(p: StoryPos): StoryPos | null {
  if (p.idx < STORIES[p.owner].length - 1) return { owner: p.owner, idx: p.idx + 1 };
  const i = STORY_ORDER.indexOf(p.owner);
  const next = STORY_ORDER[i + 1];
  return i >= 0 && next ? { owner: next, idx: 0 } : null;
}

/** The previous card of the same person (the first card just restarts). */
export function prevStory(p: StoryPos): StoryPos {
  return { owner: p.owner, idx: Math.max(0, p.idx - 1) };
}

export interface Heart {
  id: number;
  /** Left position, %. */
  x: number;
  e: string;
}

export const HEARTS_PER_LIKE = 6;
export const MAX_HEARTS = 18;

/** One like: a burst of hearts with ids `firstId`, `firstId + 1`, ... */
export function heartBurst(firstId: number): Heart[] {
  return Array.from({ length: HEARTS_PER_LIKE }, (_, i) => ({
    id: firstId + i,
    x: randInt(55, 90),
    e: pick(STORY_HEARTS),
  }));
}
