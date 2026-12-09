import { describe, expect, it } from 'vitest';
import { STORY_ORDER } from './data/stories';
import { HEARTS_PER_LIKE, heartBurst, nextStory, prevStory, type StoryPos } from './stories';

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
  it("goes back within a person's cards and restarts the first", () => {
    expect(prevStory({ owner: 'grandma', idx: 1 })).toEqual({ owner: 'grandma', idx: 0 });
    expect(prevStory({ owner: 'grandma', idx: 0 })).toEqual({ owner: 'grandma', idx: 0 });
  });
});

describe('heartBurst', () => {
  it('makes a burst of hearts on the right with consecutive ids', () => {
    const hearts = heartBurst(12);
    expect(hearts.map((h) => h.id)).toEqual([12, 13, 14, 15, 16, 17]);
    expect(hearts).toHaveLength(HEARTS_PER_LIKE);
    expect(hearts.every((h) => h.x >= 55 && h.x <= 90)).toBe(true);
  });
});
