/** Who comments, what they say, and what they reply to my comments with. */

export interface Commenter {
  user: string;
  text: string;
}

/** Seed comments are picked from this pool per post (prototype `CPOOL`). Repliers too. */
export const COMMENTERS: readonly Commenter[] = [
  { user: 'u/sunnyday', text: 'This made my whole day 😄' },
  { user: 'u/bluberry', text: 'So cute!! I love it' },
  { user: 'u/rocketman', text: 'Wow, amazing! 🤩' },
  { user: 'u/tinytaco', text: 'Can we see more pictures?' },
  { user: 'u/puddlejumper', text: 'Haha this is the best thing I have seen all week' },
  { user: 'u/mapleleaf', text: 'Awww 🥺' },
  { user: 'u/dinodan', text: 'Absolutely legendary' },
  { user: 'u/cozycat', text: 'I want one!!' },
  { user: 'u/bubbles', text: 'Yay!!! 🎉' },
  { user: 'u/owlnight', text: 'Sending this to my grandma 😂' },
];

export interface Avatar {
  emoji: string;
  bg: string;
}

/** Comment avatars (prototype `AVS` + `AVB`). */
export const AVATARS: readonly Avatar[] = [
  { emoji: '🐻', bg: '#ffe2b8' },
  { emoji: '🐸', bg: '#dcf5d4' },
  { emoji: '🦉', bg: '#efe3d4' },
  { emoji: '🐙', bg: '#ffdde6' },
  { emoji: '🦄', bg: '#f3e5ff' },
  { emoji: '🐢', bg: '#dff3dc' },
  { emoji: '🐝', bg: '#fff3c2' },
  { emoji: '🦊', bg: '#ffe1cc' },
  { emoji: '🐼', bg: '#eeeeee' },
  { emoji: '🐧', bg: '#e3ecf7' },
];

/** What someone answers when they reply to my comment. */
export const REPLY_LINES: readonly string[] = [
  'So true! 😂',
  'Love this 💖',
  'Haha yes!!',
  'Great point 👍',
  'Same here! 🙌',
];

/** How long until someone replies to my comment (ms). */
export const REPLY_AFTER_MS = 2800;
