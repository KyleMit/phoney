import type { RoomTheme } from '../types';

/** The room's colours, and the garden's once the door is open. */
export const THEMES: Readonly<Record<'room' | 'garden', RoomTheme>> = {
  room: {
    sky: '#c3eef5',
    wallL: '#e9e5bf',
    wallR: '#f8ead3',
    floor: '#d9a66f',
    floorLines:
      'repeating-linear-gradient(150deg, transparent 0 24px, rgba(110,62,28,.28) 24px 27px)',
    glass: '#eaf6fb',
  },
  garden: {
    sky: '#cdeccf',
    wallL: '#d7efc0',
    wallR: '#eaf7d6',
    floor: '#8fcf6a',
    floorLines:
      'radial-gradient(circle at 30% 60%, #ffd1dc 0 6px, transparent 7px), radial-gradient(circle at 70% 40%, #fff3a3 0 6px, transparent 7px), radial-gradient(circle at 55% 75%, #ffffff 0 5px, transparent 6px)',
    glass: '#fff6d6',
  },
};

/** The ✦ on the walls, [left, top] in room px. */
export const STARS: readonly (readonly [number, number])[] = [
  [40, 180],
  [100, 130],
  [140, 240],
  [215, 90],
  [230, 260],
  [340, 200],
];

/** What rains down after a focus session (socks twice as likely). */
export const RAIN_EMOJI: readonly string[] = ['🧦', '🧦', '⭐', '✨'];
