/** What the crew says back after you post (prototype `REPLIES`). */
export const REPLIES: readonly string[] = [
  'Love it! 🙌',
  'Yay!! 🎉',
  'Great idea 💡',
  'Haha 😂',
  'Count me in! 🙋',
  'So fun! 🌈',
  'Thank you! 💛',
];

/** The reaction picker under a message (prototype `PICKS`). */
export const PICKS: readonly string[] = ['👍', '❤️', '😂', '🎉', '😮', '🙌'];

/** Someone reacts to your message with one of these first. */
export const AUTO_REACTS: readonly string[] = ['👍', '❤️', '🎉', '🙌'];

export const QUICK_SENDS = ['👋', '❤️', '😂', '🎉', '🐶'] as const;
export const READ_ONLY_REACTS = ['❤️', '🎉', '👍'] as const;
