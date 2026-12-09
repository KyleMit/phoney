import type { ShopItem } from '../types';

/** The shop, in display order. x/y/size place each item in the 360×430 room. */
export const SHOP: readonly ShopItem[] = [
  { id: 'plant', emoji: '🪴', name: 'Plant', price: 5, x: 318, y: 250, size: 46 },
  { id: 'couch', emoji: '🛋️', name: 'Couch', price: 10, x: 34, y: 262, size: 66 },
  { id: 'painting', emoji: '🖼️', name: 'Painting', price: 8, x: 62, y: 150, size: 46 },
  { id: 'teddy', emoji: '🧸', name: 'Teddy', price: 6, x: 254, y: 330, size: 42 },
  { id: 'lamp', emoji: '🏮', name: 'Lantern', price: 7, x: 126, y: 200, size: 36 },
  { id: 'balloon', emoji: '🎈', name: 'Balloon', price: 3, x: 296, y: 186, size: 40, float: true },
  { id: 'fish', emoji: '🐠', name: 'Fish', price: 9, x: 84, y: 336, size: 36 },
  { id: 'books', emoji: '📚', name: 'Books', price: 4, x: 150, y: 372, size: 36 },
  { id: 'rug', emoji: '🟣', name: 'Rug', price: 6, x: 0, y: 0, size: 0, rug: true },
  { id: 'clock', emoji: '⏰', name: 'Clock', price: 5, x: 120, y: 110, size: 34 },
  { id: 'guitar', emoji: '🎸', name: 'Guitar', price: 9, x: 214, y: 236, size: 46 },
  { id: 'robot', emoji: '🤖', name: 'Robot', price: 12, x: 200, y: 356, size: 40 },
];

/** What a new Mochi owns. */
export const STARTER_ITEMS: readonly string[] = ['plant'];
