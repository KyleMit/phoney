import { describe, expect, it } from 'vitest';
import { STORY_ORDER } from './data/stories';
import {
  HEARTS_PER_LIKE,
  heartBurst,
  nextStory,
  prevStory,
  stepStoryOwner,
  storyOrder,
  type StoryPos,
} from './stories';

describe('nextStory', () => {
  it("steps through a person's cards, then on to the next person", () => {
    expect(nextStory({ owner: 'dad', idx: 0 })).toEqual({ owner: 'dad', idx: 1 });
    expect(nextStory({ owner: 'dad', idx: 1 })).toEqual({ owner: 'grandma', idx: 0 });
    expect(nextStory({ owner: 'me', idx: 0 })).toEqual({ owner: 'dad', idx: 0 });
  });

  it('ends after the last card of the last person', () => {
    expect(nextStory({ owner: 'bunny', idx: 0 })).toBeNull();
  });

  it('visits every card once from the start', () => {
    let p: StoryPos | null = { owner: STORY_ORDER[0]!, idx: 0 };
    let n = 0;
    while (p) {
      n++;
      p = nextStory(p);
    }
    expect(n).toBe(7);
  });
});

describe('prevStory', () => {
  it("goes back within a person's cards, then to the previous owner's last", () => {
    expect(prevStory({ owner: 'grandma', idx: 1 })).toEqual({ owner: 'grandma', idx: 0 });
    expect(prevStory({ owner: 'grandma', idx: 0 })).toEqual({ owner: 'dad', idx: 1 });
    expect(prevStory({ owner: 'me', idx: 0 })).toEqual({ owner: 'me', idx: 0 });
  });
});

it('uses an unseen-first snapshot for both card and owner navigation', () => {
  const order = storyOrder({ grandma: true, dad: true, me: true });
  expect(order).toEqual(['me', 'auntie', 'bunny', 'dad', 'grandma']);
  expect(nextStory({ owner: 'bunny', idx: 0 }, order)).toEqual({ owner: 'dad', idx: 0 });
  expect(prevStory({ owner: 'dad', idx: 0 }, order)).toEqual({ owner: 'bunny', idx: 0 });
  expect(stepStoryOwner('auntie', 1, order)).toBe('bunny');
});

describe('heartBurst', () => {
  it('makes a burst of hearts on the right with consecutive ids', () => {
    const hearts = heartBurst(12);
    expect(hearts.map((h) => h.id)).toEqual([12, 13, 14, 15, 16, 17]);
    expect(hearts).toHaveLength(HEARTS_PER_LIKE);
    expect(hearts.every((h) => h.x >= 55 && h.x <= 90)).toBe(true);
  });

  it('floats the chosen quick reaction instead of a random heart', () => {
    expect(heartBurst(12, '🔥')).toEqual([{ id: 12, x: 50, e: '🔥' }]);
  });
});
