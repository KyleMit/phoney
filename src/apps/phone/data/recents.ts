import type { SeedCall } from '../types';

/** Pretend call history, listed under the shell's real call log (prototype `SEED_LOG`). */
export const SEED_LOG: readonly SeedCall[] = [
  { id: 'grandma', dir: 'in', time: 'Yesterday' },
  { id: 'mom', dir: 'out', time: 'Yesterday' },
  { id: 'dad', dir: 'missed', time: 'Monday' },
  { id: 'auntie', dir: 'in', time: 'Sunday', video: true },
  { id: 'pizza', dir: 'out', time: 'Saturday' },
  { id: 'puppy', dir: 'out', time: 'Friday' },
  { id: 'grandpa', dir: 'missed', time: 'Thursday' },
];
