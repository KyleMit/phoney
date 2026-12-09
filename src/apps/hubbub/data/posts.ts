import type { Post } from '../types';

/** The feed every phone starts with (prototype `POSTS`). My posts go on top. */
export const SEED_POSTS: readonly Post[] = [
  {
    id: 1,
    c: 'puppies',
    user: 'u/happyhippo',
    time: '1h',
    title: 'He finally learned to sit!! 🐶',
    bg: 'linear-gradient(160deg,#b9f6ca,#69c779)',
    e: '🐕',
    e2: '🎾',
    votes: 214,
  },
  {
    id: 2,
    c: 'trucks',
    user: 'u/dumpsterdan',
    time: '2h',
    title: 'Garbage truck day is the best day of the week',
    bg: 'linear-gradient(160deg,#cfd9df,#e2ebf0)',
    e: '🚛',
    e2: '🗑️',
    votes: 1203,
  },
  {
    id: 3,
    ad: true,
    user: 'u/ToyBarn',
    title: 'Building blocks sale — 20% off everything this week!',
    bg: 'linear-gradient(160deg,#fff1a8,#ffd166)',
    e: '🧱',
    e2: '🧸',
    votes: 12,
    site: 'toybarn.example',
  },
  {
    id: 4,
    c: 'space',
    user: 'u/stargazer',
    time: '3h',
    title: 'Saw the moon this morning 🌙',
    bg: 'linear-gradient(160deg,#141e30,#243b55)',
    e: '🌕',
    e2: '✨',
    votes: 532,
  },
  {
    id: 5,
    c: 'dinos',
    user: 'u/rawrrr',
    time: '4h',
    title: 'T-Rex vs Triceratops. Who wins?',
    bg: 'linear-gradient(160deg,#a8e063,#3c8d2f)',
    e: '🦖',
    e2: '🦕',
    votes: 87,
  },
  {
    id: 6,
    c: 'snow',
    user: 'u/mittens',
    time: '5h',
    title: 'First snowman of the year ☃️',
    bg: 'linear-gradient(160deg,#e0f2ff,#b3d9f2)',
    e: '☃️',
    e2: '❄️',
    votes: 341,
  },
  {
    id: 7,
    c: 'kittens',
    user: 'u/cozycat',
    time: '6h',
    title: 'Box > expensive cat bed',
    bg: 'linear-gradient(160deg,#f5e1c8,#e0b98f)',
    e: '🐱',
    e2: '📦',
    votes: 2890,
  },
  {
    id: 8,
    c: 'baking',
    user: 'u/flourpower',
    time: '8h',
    title: 'Made rainbow pancakes for breakfast 🥞🌈',
    bg: 'linear-gradient(160deg,#ffd3e0,#ffeaa7)',
    e: '🥞',
    e2: '🌈',
    votes: 456,
  },
  {
    id: 9,
    c: 'trains',
    user: 'u/conductor',
    time: '9h',
    title: 'The steam train came through town today!',
    bg: 'linear-gradient(160deg,#d7e1ec,#a3b8cc)',
    e: '🚂',
    e2: '💨',
    votes: 178,
  },
];

export interface Scene {
  bg: string;
  e: string;
}

/** Pictures for a new post ("Add picture" cycles through them; none picked = random). */
export const SCENES: readonly Scene[] = [
  { bg: 'linear-gradient(160deg,#a8e063,#56ab2f)', e: '🐶' },
  { bg: 'linear-gradient(160deg,#89f7fe,#66a6ff)', e: '🏖️' },
  { bg: 'linear-gradient(160deg,#fbc2eb,#a6c1ee)', e: '🎂' },
  { bg: 'linear-gradient(160deg,#e0eafc,#cfdef3)', e: '⛄' },
  { bg: 'linear-gradient(160deg,#fddb92,#d1fdff)', e: '🌻' },
  { bg: 'linear-gradient(160deg,#4facfe,#00f2fe)', e: '🐠' },
  { bg: 'linear-gradient(160deg,#ff9a9e,#fecfef)', e: '🦄' },
];

/** The small emoji on every post I make. */
export const MY_POST_E2 = '✨';
