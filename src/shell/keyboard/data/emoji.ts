import type { IconName } from '../../iconNames';

export interface EmojiCategory {
  icon: IconName;
  title: string;
  /** Empty for the "recent" category, which is filled at runtime. */
  emoji: readonly string[];
}

const split = (s: string) => (s ? s.split(' ') : []);

export const EMOJI_CATEGORIES: readonly EmojiCategory[] = [
  { icon: 'schedule', title: 'Recent emoji', emoji: [] },
  {
    icon: 'mood',
    title: 'Smileys',
    emoji: split(
      '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😋 😛 😜 🤪 😝 🤗 🤭 🤫 🤔 😐 😑 😶 🙄 😏 😴 🤤 😪 😮 😯 😲 🥱 😳 🥺 😢 😭 😱 😤 😡 🤯 🥳 😎 🤓 🧐 😕 🙁 🤠 🤡 👻 👽 🤖 💩 😺 😸 😹 😻',
    ),
  },
  {
    icon: 'front_hand',
    title: 'People',
    emoji: split(
      '👋 🤚 ✋ 🖐️ 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 👏 🙌 👐 🤲 🙏 💪 👂 👃 👀 👅 👄 💋 👶 🧒 👦 👧 🧑 👱 👨 👩 🧓 👴 👵 👮 👷 🧑‍🚒 👩‍🚀 🧑‍🍳 🦸 🧚 🧜 👸 🤴 🎅 🤶 💃 🕺 🚶 🏃',
    ),
  },
  {
    icon: 'pets',
    title: 'Animals & nature',
    emoji: split(
      '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🐔 🐧 🐦 🐤 🦆 🦉 🦄 🐝 🐛 🦋 🐌 🐞 🐢 🐍 🦖 🦕 🐙 🦀 🐠 🐟 🐬 🐳 🦈 🐊 🦓 🦒 🐘 🦛 🐪 🐄 🐎 🐑 🐐 🐕 🐈 🐓 🦚 🦜 🦔 🌵 🌲 🌳 🌴 🌱 🍀 🍁 🌷 🌹 🌻 🌼 🌸 🌞 🌝 🌛 ⭐ 🌟 ✨ ⚡ 🔥 🌈 ☀️ ⛅ ☁️ 🌧️ ❄️ ☃️ ⛄ 💧 🌊',
    ),
  },
  {
    icon: 'lunch_dining',
    title: 'Food & drink',
    emoji: split(
      '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🥦 🥕 🌽 🥔 🥐 🍞 🥖 🧀 🥚 🍳 🥞 🧇 🥓 🍗 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🍝 🍜 🍣 🍙 🍚 🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍯 🍼 🥛 🧃 ☕',
    ),
  },
  {
    icon: 'sports_soccer',
    title: 'Activities',
    emoji: split(
      '⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🎱 🏓 🏸 🏒 ⛳ 🪁 🎣 🛷 🛹 🛼 ⛸️ 🏆 🥇 🥈 🥉 🏅 🎪 🤹 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 🧩 🧸 🪀 🪅 🎮 🎳 🎯 🎁 🎈 🎉 🎊 🎀',
    ),
  },
  {
    icon: 'directions_car',
    title: 'Travel & places',
    emoji: split(
      '🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🚨 🚍 🚘 🚖 🚡 🚠 🚃 🚋 🚝 🚄 🚅 🚂 🚆 🚇 ✈️ 🛫 🛬 🚀 🛸 🚁 🛶 ⛵ 🚤 🛳️ 🚢 ⚓ 🏰 🎡 🎢 🎠 ⛲ 🏖️ 🏝️ 🌋 ⛰️ 🏕️ ⛺ 🏠 🏡 🏫 🏥 🌉 🌃 🌅',
    ),
  },
  {
    icon: 'lightbulb',
    title: 'Objects',
    emoji: split(
      '⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🖱️ 📷 📸 📹 🎥 📞 ☎️ 📺 📻 ⏰ ⏱️ 🕰️ 💡 🔦 🕯️ 💰 💎 🔧 🔨 🛠️ 🔩 ⚙️ 🧲 🧪 🔬 🔭 💊 🩹 🧸 🎁 🎈 🪄 🔮 🛁 🚿 🧼 🧽 🧴 🛏️ 🖍️ ✏️ 📝 📚 📖 🔑 🗝️ 🧹 🧺 ☂️ 👓 🎒 👑 👒 🎩 🧢 👟 👠 🧦 🧤 🧣',
    ),
  },
  {
    icon: 'favorite',
    title: 'Symbols',
    emoji: split(
      '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 💯 🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 ⬛ ⬜ ✅ ❌ ⭕ ❓ ❗ ‼️ 💤 🎵 🎶 ➕ ➖ ➗ ✖️ ♻️ 🔆 ⚠️ 🚸 ☮️ ☯️ 🔔 🆗 🆒 🆕 🆓 🔟',
    ),
  },
];

export const DEFAULT_RECENT_EMOJI: readonly string[] = split(
  '🤣 👍 🌞 🧸 🪵 🥁 🥳 🫡 ❤️ 🦃 🎖️ 🚢 💜 🎉 🎃 🌊 🆓 😍 🤩 🙏 😆 🐳 🧃 🍕',
);

export interface Gif {
  emoji: string;
  /** CSS animation using the global kb-* keyframes (src/styles/animations.css). */
  anim: string;
  bg: string;
}

const gif = (emoji: string, anim: string, bg: string): Gif => ({ emoji, anim, bg });

/** Animated emoji tiles ("GIFs"). The `anim` string travels with the GIF to the app that shows it. */
export const GIFS: readonly Gif[] = [
  gif('🐶', 'kb-bounce .8s ease-in-out infinite', '#ffe0b2'),
  gif('🎉', 'kb-wiggle .5s ease-in-out infinite', '#e1bee7'),
  gif('🦖', 'kb-bounce 1s ease-in-out infinite', '#c8e6c9'),
  gif('🌈', 'kb-pulse 1.2s ease-in-out infinite', '#bbdefb'),
  gif('🐱', 'kb-wiggle .7s ease-in-out infinite', '#ffccbc'),
  gif('🚀', 'kb-bounce .6s ease-in-out infinite', '#d1c4e9'),
  gif('❤️', 'kb-pulse .8s ease-in-out infinite', '#f8bbd0'),
  gif('🐸', 'kb-bounce .9s ease-in-out infinite', '#dcedc8'),
  gif('⭐', 'kb-spin 2s linear infinite', '#fff9c4'),
  gif('🦄', 'kb-wiggle .9s ease-in-out infinite', '#f3e5f5'),
  gif('🍕', 'kb-spin 3s linear infinite', '#ffe082'),
  gif('👋', 'kb-wiggle .4s ease-in-out infinite', '#b2ebf2'),
  gif('🐻', 'kb-bounce .7s ease-in-out infinite', '#d7ccc8'),
  gif('🎈', 'kb-bounce 1.4s ease-in-out infinite', '#ffcdd2'),
  gif('😂', 'kb-pulse .6s ease-in-out infinite', '#fff59d'),
];

export const STICKERS: readonly string[] = split(
  '🐶 🐱 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🦄 🐝 🦋 🐢 🐙 🐳 🦖 🌈 ⭐ 🎂 🍦 🍓 🎈 🚒 🚀 🧸 💖 👍 🥳',
);

export const TEXT_FACES: readonly string[] = [
  '(◕‿◕)',
  'ʕ•ᴥ•ʔ',
  'ヽ(•‿•)ノ',
  '(づ｡◕‿‿◕｡)づ',
  '♡(ˆ◡ˆ)',
  '(ᵔᴥᵔ)',
  '¯\\_(ツ)_/¯',
  '(•‿•)',
  '(^_^)',
  '(>‿<)',
  '(=^･ω･^=)',
  '(ノ◕ヮ◕)ノ',
  'ʕっ•ᴥ•ʔっ',
  '( ˘▽˘)',
  ':-)',
  ':-D',
  ';-)',
  ':-P',
  '<3',
  'XD',
  '^_^',
  'o_O',
  ':-*',
  '\\o/',
];
