import type { Member, MemberId } from '../types';

/** Everyone in the workspace (prototype `M`). */
export const MEMBERS: Readonly<Record<MemberId, Member>> = {
  bear: { name: 'Bear', e: '🐻', bg: '#ffe2b8' },
  bunny: { name: 'Bunny', e: '🐰', bg: '#ffe0ec' },
  owl: { name: 'Owl', e: '🦉', bg: '#efe3d4' },
  fox: { name: 'Fox', e: '🦊', bg: '#ffe1cc' },
  frog: { name: 'Froggy', e: '🐸', bg: '#dcf5d4' },
  panda: { name: 'Panda', e: '🐼', bg: '#ececec' },
  me: { name: 'Me', e: '😊', bg: '#cfe2ff' },
};

/** Who answers in a channel (a DM is always answered by its member). */
export const REPLIERS: readonly MemberId[] = ['bear', 'bunny', 'owl', 'fox', 'frog', 'panda'];
