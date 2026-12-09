import type { Community } from '../types';

/** Community ids, in the prototype's order (`COMM_KEYS`): drawer, picker cycle and search. */
export const COMMUNITY_IDS = [
  'puppies',
  'trucks',
  'space',
  'dinos',
  'snow',
  'kittens',
  'baking',
  'trains',
] as const;

export type CommunityId = (typeof COMMUNITY_IDS)[number];

export const COMMUNITIES: Record<CommunityId, Community> = {
  puppies: {
    name: 'puppies',
    icon: '🐶',
    bg: '#ffe3b3',
    color: '#e07b00',
    members: '2.1m',
    online: '4.2k',
  },
  trucks: {
    name: 'bigtrucks',
    icon: '🚛',
    bg: '#d6e6ff',
    color: '#2f6fed',
    members: '480k',
    online: '1.1k',
  },
  space: {
    name: 'space',
    icon: '🪐',
    bg: '#e3dcff',
    color: '#5b3fd9',
    members: '3.4m',
    online: '6.8k',
  },
  dinos: {
    name: 'dinosaurs',
    icon: '🦖',
    bg: '#d8f5d0',
    color: '#2e8b3a',
    members: '910k',
    online: '2.3k',
  },
  snow: {
    name: 'snowdays',
    icon: '⛄',
    bg: '#dff4ff',
    color: '#1d8fbf',
    members: '120k',
    online: '640',
  },
  kittens: {
    name: 'kittens',
    icon: '🐱',
    bg: '#ffe0ec',
    color: '#d43f7d',
    members: '1.8m',
    online: '3.9k',
  },
  baking: {
    name: 'baking',
    icon: '🧁',
    bg: '#ffe6d9',
    color: '#d9622b',
    members: '760k',
    online: '1.7k',
  },
  trains: {
    name: 'choochoo',
    icon: '🚂',
    bg: '#f1e4d8',
    color: '#8a5a2b',
    members: '300k',
    online: '820',
  },
};

/** Communities a new phone has already joined. */
export const DEFAULT_JOINED: Partial<Record<CommunityId, boolean>> = {
  puppies: true,
  trucks: true,
  space: true,
  dinos: true,
  kittens: true,
};

/** The create screen's community when not posting from a community page. */
export const DEFAULT_POST_COMMUNITY: CommunityId = 'puppies';

/** Header colour and icon for posts with no community (ads). */
export const BRAND_COLOR = '#ff5a1f';
export const AD_ICON = '🧸';
export const AD_ICON_BG = '#fff1a8';

export function isCommunityId(x: unknown): x is CommunityId {
  return typeof x === 'string' && Object.hasOwn(COMMUNITIES, x);
}
