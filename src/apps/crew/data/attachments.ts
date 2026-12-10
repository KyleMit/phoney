import type { LinkCard } from '../types';

interface Attachment {
  label: string;
  e: string;
  tile: string;
  text: string;
  cards: readonly LinkCard[];
}

export const ATTACHMENTS: readonly Attachment[] = [
  {
    e: '🖼️',
    label: 'Photo',
    tile: '#e0e7ff',
    text: 'A picture of my toys!',
    cards: [
      { title: 'toys.jpg', src: 'Photo', e: '🚂', bg: 'linear-gradient(160deg,#e0e7ff,#cffafe)' },
      { title: 'blocks.jpg', src: 'Photo', e: '🧱', bg: 'linear-gradient(160deg,#fee2e2,#fde68a)' },
      { title: 'teddy.jpg', src: 'Photo', e: '🧸', bg: 'linear-gradient(160deg,#fde68a,#fbcfe8)' },
    ],
  },
  {
    e: '🖍️',
    label: 'Drawing',
    tile: '#fef3c7',
    text: 'I drew this!',
    cards: [
      {
        title: 'sunshine.png',
        src: 'Drawing',
        e: '☀️',
        bg: 'linear-gradient(160deg,#fef3c7,#fed7aa)',
      },
      {
        title: 'flower.png',
        src: 'Drawing',
        e: '🌻',
        bg: 'linear-gradient(160deg,#dcfce7,#fef9c3)',
      },
      {
        title: 'rocket.png',
        src: 'Drawing',
        e: '🚀',
        bg: 'linear-gradient(160deg,#e0e7ff,#fbcfe8)',
      },
    ],
  },
  {
    e: '📍',
    label: 'Where I am',
    tile: '#dcfce7',
    text: 'I’m in the playroom',
    cards: [
      {
        title: 'Playroom',
        src: 'Where I am',
        e: '🏠',
        bg: 'linear-gradient(160deg,#dcfce7,#bae6fd)',
      },
    ],
  },
];
