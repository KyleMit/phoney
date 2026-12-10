/** The stories row and the full-screen story viewer. */
import type { PersonId } from './people';

export interface StoryCard {
  bg: string;
  e: string;
  t: string;
  time: string;
  viewers?: readonly PersonId[];
}

export const STORY_OWNERS = ['me', 'dad', 'grandma', 'auntie', 'bunny'] as const;
export type StoryOwner = (typeof STORY_OWNERS)[number];

/** Viewing order: the viewer moves on to the next person after someone's last card. */
export const STORY_ORDER: readonly StoryOwner[] = STORY_OWNERS;

export const STORIES: Record<StoryOwner, readonly StoryCard[]> = {
  me: [
    {
      bg: 'linear-gradient(160deg,#89f7fe,#66a6ff)',
      e: '❄️',
      t: 'First snow!',
      time: '2h',
      viewers: ['mom', 'dad', 'grandma'],
    },
  ],
  dad: [
    { bg: 'linear-gradient(160deg,#a1c4fd,#c2e9fb)', e: '🏔️', t: 'Big hike today', time: '3h' },
    { bg: 'linear-gradient(160deg,#fbc2eb,#a6c1ee)', e: '🤸', t: 'Handstand!', time: '2h' },
  ],
  grandma: [
    { bg: 'linear-gradient(160deg,#fddb92,#b6f0d8)', e: '🌻', t: 'My garden', time: '1h' },
    { bg: 'linear-gradient(160deg,#f6d365,#fda085)', e: '🍪', t: 'Fresh cookies', time: '40m' },
  ],
  auntie: [
    { bg: 'linear-gradient(160deg,#84fab0,#8fd3f4)', e: '🐦', t: 'Bird friends', time: '5h' },
  ],
  bunny: [{ bg: 'linear-gradient(160deg,#ffecd2,#fcb69f)', e: '🥕', t: 'Snack time', time: '6h' }],
};

/** How long each card shows before moving on (the prototype's 40 ticks × 100 ms). */
export const STORY_CARD_MS = 4000;

/** Like-button hearts. */
export const STORY_HEARTS: readonly string[] = ['❤️', '💖', '😍', '🥰'];

export const STORY_REACTIONS = ['😂', '😮', '😍', '😢', '👏', '🔥'] as const;
