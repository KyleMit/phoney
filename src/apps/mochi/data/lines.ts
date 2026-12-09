import type { ShopItem } from '../types';

/** What Mochi says when tapped (one at random). */
export const LINES: readonly string[] = [
  'Hi friend! 👋',
  "Let's focus! 📚",
  "I'm hungry 🍙",
  'Hehe that tickles!',
  'Wheee! 🎉',
  "You're my best friend 💕",
  'Boing boing!',
  'I love my room 🏠',
];

/** Mochi's speech bubble for each moment. */
export const SAY = {
  shh: 'Shh… I’m focusing 🤫',
  start: 'Let’s do this! 💪',
  done: 'We did it!! 🎉',
  gaveUp: 'Aww… next time 🥺',
  clean: 'Sparkly clean! ✨',
  garden: 'A garden!! 🌷',
  home: 'Home sweet home 🏠',
  bought: 'Ooh, I love it! 😍',
  color: 'Do I look cute? 🥰',
  hat: (hat: string) => (hat ? `I love my hat! ${hat}` : 'No hat today!'),
  item: (item: ShopItem) => `${item.name}! ${item.emoji}`,
};

/** The sign above Mochi's head. */
export const BANNER = {
  idle: 'MOCHI NEEDS HELP FOCUSING',
  focusing: 'MOCHI IS FOCUSING… 📚',
  done: (reward: number) => `GREAT FOCUS! +${reward} 🧦`,
};

export const TOAST = {
  owned: (item: ShopItem) => `${item.name} is already in your room!`,
  broke: 'Need more 🧦! Try focusing',
  bought: (item: ShopItem) => `Bought ${item.name}! ${item.emoji}`,
  locked: (more: number) => `Locked! Focus ${more} more time${more === 1 ? '' : 's'} to open 🔒`,
  unlocked: 'The door is open! 🚪✨',
};

export const NOTIFY = {
  title: 'Mochi',
  done: (reward: number) => `Focus time is done! +${reward} 🧦`,
};
