/** Story viewer navigation and like-hearts. Pure. */
import { pick, randInt } from '@/lib/random';
import { STORIES, STORY_HEARTS, STORY_ORDER, type StoryOwner } from './data/stories';

export interface StoryPos {
  owner: StoryOwner;
  idx: number;
}

export function storyOrder(seen: Readonly<Partial<Record<StoryOwner, true>>>): StoryOwner[] {
  const friends = STORY_ORDER.filter((owner) => owner !== 'me');
  return [
    'me',
    ...friends.filter((owner) => !seen[owner]),
    ...friends.filter((owner) => seen[owner]),
  ];
}

export function stepStoryOwner(
  owner: StoryOwner,
  step: -1 | 1,
  order: readonly StoryOwner[] = STORY_ORDER,
): StoryOwner | undefined {
  const i = order.indexOf(owner);
  return i < 0 ? undefined : order[i + step];
}

/** The next card: this person's next one, else the next person's first; null at the very end. */
export function nextStory(p: StoryPos, order = STORY_ORDER): StoryPos | null {
  if (p.idx < STORIES[p.owner].length - 1) return { owner: p.owner, idx: p.idx + 1 };
  const next = stepStoryOwner(p.owner, 1, order);
  return next ? { owner: next, idx: 0 } : null;
}

/** The previous card, crossing to the last card of the previous person when needed. */
export function prevStory(p: StoryPos, order = STORY_ORDER): StoryPos {
  if (p.idx > 0) return { owner: p.owner, idx: p.idx - 1 };
  const prev = stepStoryOwner(p.owner, -1, order);
  return prev ? { owner: prev, idx: STORIES[prev].length - 1 } : p;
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
export function heartBurst(firstId: number, reaction?: string): Heart[] {
  return Array.from({ length: reaction ? 1 : HEARTS_PER_LIKE }, (_, i) => ({
    id: firstId + i,
    x: reaction ? 50 : randInt(55, 90),
    e: reaction ?? pick(STORY_HEARTS),
  }));
}
