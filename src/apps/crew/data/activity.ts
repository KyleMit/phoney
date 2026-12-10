import type { ActivityItem } from '../types';

export const ACTIVITY_SEED: readonly ActivityItem[] = [
  {
    id: 'seed:snacks:1',
    kind: 'post',
    who: 'panda',
    chan: 'snacks',
    msg: 'snacks:1',
    text: 'Today’s snack: apple slices and cheese 🍎🧀',
    at: 0,
    seen: true,
  },
  {
    id: 'seed:art-club:1',
    kind: 'post',
    who: 'bunny',
    chan: 'art-club',
    msg: 'art-club:1',
    text: 'Look at my rainbow painting!',
    at: 0,
    seen: true,
  },
];
