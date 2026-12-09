import type { PersonId } from './people';

/** Auto-reply content. Picked by replies.ts. */

export const REPLIES: readonly string[] = [
  'Aww I love you!! 💕',
  'Hi sweetie! 👋',
  'Wow!! 🤩',
  'Haha so silly 😂',
  'Are you having fun? 🎈',
  'Miss you! 😘',
  'Yay!! 🎉',
  'What are you up to? 🧐',
  '😍😍😍',
  'Ooh tell me more!',
  'Big hugs 🤗',
  "You're the best! ⭐",
  'Hehe 🙈',
  'Love that! 💖',
  'Good job!! 👏',
];

/** Toy friends answer in character (mixed with the first few REPLIES). */
export const ANIMAL_REPLIES: Partial<Record<PersonId, readonly string[]>> = {
  bear: ['Grrr-eat! 🐻', 'Honey time? 🍯', 'Bear hug! 🤗'],
  bunny: ['Hop hop! 🐰', 'Carrots? 🥕', '*wiggles nose* 🐰'],
  puppy: ['Woof woof! 🐶', 'Wanna play fetch? 🎾', '*wags tail* 🐕'],
  kitty: ['Meow! 🐱', 'Purrrr 😺', 'Nap time? 😴'],
};

/** How many of REPLIES are mixed into an animal's own lines. */
export const ANIMAL_MIX = 5;

/** Answers to an emoji-only message (plus the same emoji twice). */
export const EMOJI_REPLIES: readonly string[] = ['😍', '🥰', '😂😂', '💕', '🤗'];

export const REPLY_STICKERS: readonly string[] = [
  '🐶',
  '🦄',
  '🐻',
  '🌈',
  '🥳',
  '🦖',
  '💖',
  '🐸',
  '🍦',
  '⭐',
];

export interface ReplyGif {
  emoji: string;
  /** CSS animation using the global kb-* keyframes (src/styles/animations.css). */
  anim: string;
  bg: string;
}

export const REPLY_GIFS: readonly ReplyGif[] = [
  { emoji: '🐶', anim: 'kb-bounce .8s ease-in-out infinite', bg: '#ffe0b2' },
  { emoji: '🎉', anim: 'kb-wiggle .5s ease-in-out infinite', bg: '#e1bee7' },
  { emoji: '❤️', anim: 'kb-pulse .8s ease-in-out infinite', bg: '#f8bbd0' },
  { emoji: '⭐', anim: 'kb-spin 2s linear infinite', bg: '#fff9c4' },
  { emoji: '👋', anim: 'kb-wiggle .4s ease-in-out infinite', bg: '#b2ebf2' },
];

/** Reactions they sometimes leave on my last message. */
export const AUTO_REACTS: readonly string[] = ['❤️', '😆', '😮', '👍', '🥰'];

/** The tap-a-bubble reaction picker. */
export const REACTS: readonly string[] = ['❤️', '😆', '😮', '😢', '😠', '👍'];
