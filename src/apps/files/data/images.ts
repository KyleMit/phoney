/** Pictures in the gallery: emoji "photos" on gradients (prototype `IMAGES`). */
export interface Picture {
  /** Stable id and file name stem (`IMG_1201.jpg`). Favorites and the trash are saved by it. */
  id: string;
  /** What's in the picture (shown in file lists and search). */
  title: string;
  bg: string;
  /** The big emoji, and the small one in the corner of the viewer. */
  e: string;
  e2: string;
}

export const IMAGES: readonly Picture[] = [
  {
    id: 'IMG_1201',
    title: 'Puppy at the park',
    bg: 'linear-gradient(160deg,#a8e063,#56ab2f)',
    e: '🐶',
    e2: '⚽',
  },
  {
    id: 'IMG_1202',
    title: 'Beach day',
    bg: 'linear-gradient(160deg,#89f7fe,#66a6ff)',
    e: '🏖️',
    e2: '🐚',
  },
  {
    id: 'IMG_1203',
    title: 'Birthday cake',
    bg: 'linear-gradient(160deg,#fbc2eb,#a6c1ee)',
    e: '🎂',
    e2: '🎈',
  },
  {
    id: 'IMG_1204',
    title: 'Snowman',
    bg: 'linear-gradient(160deg,#e0eafc,#cfdef3)',
    e: '⛄',
    e2: '❄️',
  },
  {
    id: 'IMG_1205',
    title: 'Sunflowers',
    bg: 'linear-gradient(160deg,#fddb92,#d1fdff)',
    e: '🌻',
    e2: '🐝',
  },
  {
    id: 'IMG_1206',
    title: 'Pumpkin patch',
    bg: 'linear-gradient(160deg,#f6d365,#fda085)',
    e: '🎃',
    e2: '🍂',
  },
  {
    id: 'IMG_1207',
    title: 'Aquarium',
    bg: 'linear-gradient(160deg,#4facfe,#00f2fe)',
    e: '🐠',
    e2: '🫧',
  },
  {
    id: 'IMG_1208',
    title: 'Unicorn drawing',
    bg: 'linear-gradient(160deg,#ff9a9e,#fecfef)',
    e: '🦄',
    e2: '🌈',
  },
  {
    id: 'IMG_1209',
    title: 'Duck pond',
    bg: 'linear-gradient(160deg,#c1dfc4,#deecdd)',
    e: '🦆',
    e2: '🌿',
  },
  {
    id: 'IMG_1210',
    title: 'Fire truck',
    bg: 'linear-gradient(160deg,#ff9966,#ff5e62)',
    e: '🚒',
    e2: '🧯',
  },
  {
    id: 'IMG_1211',
    title: 'Moon',
    bg: 'linear-gradient(160deg,#141e30,#243b55)',
    e: '🌕',
    e2: '✨',
  },
  {
    id: 'IMG_1212',
    title: 'Kitty nap',
    bg: 'linear-gradient(160deg,#f5e1c8,#e0b98f)',
    e: '🐱',
    e2: '💤',
  },
];

/** Favorites a fresh phone starts with. */
export const DEFAULT_FAVORITES: readonly string[] = ['IMG_1208'];

/** Shown after the title in file lists. */
export const IMAGE_SIZE = '2.4 MB';
