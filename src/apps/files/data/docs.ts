/** Documents, shown as a page in the doc viewer (prototype `DOCS`). */
export interface Doc {
  id: string;
  title: string;
  lines: readonly string[];
}

export const DOCS: readonly Doc[] = [
  {
    id: 'grocery',
    title: 'Grocery list',
    lines: ['🍌 Bananas', '🧀 Cheese sticks', '🥛 Milk', '🍪 Cookies (shh!)', '🫧 Bubbles'],
  },
  {
    id: 'bedtime',
    title: 'Bedtime story',
    lines: [
      'Once upon a time, a little bear could not fall asleep. 🐻',
      'He counted sheep… 🐑 🐑 🐑',
      'Then he dreamed about honey. 🍯',
      'The end. 🌙',
    ],
  },
  {
    id: 'party',
    title: 'Birthday party plan',
    lines: ['🎈 Balloons', '🎂 Chocolate cake', '🎵 Dance party', '🎁 Presents', '🥳 Lots of fun!'],
  },
  {
    id: 'drawing',
    title: 'Drawing ideas',
    lines: ['🌈 A rainbow', '🦖 A dinosaur', '🏠 My house', '🌞 The sun', '🚀 A rocket'],
  },
];

export const DOC_SIZE = '84 KB';
export const DOC_COLOR = '#f2b705';
