import type { Kid } from '../types';

/** The children you can switch between (prototype `KIDS`). */
export const KIDS = [
  {
    id: 'baby',
    name: 'Baby',
    e: '👶',
    bg: '#ffe0e6',
    age: '4 months old',
    w: '14 lb 2 oz',
    h: '24.5 in',
  },
  {
    id: 'dolly',
    name: 'Dolly',
    e: '👧',
    bg: '#fff0c2',
    age: '2 months old',
    w: '9 lb 6 oz',
    h: '21 in',
  },
  {
    id: 'teddy',
    name: 'Teddy',
    e: '🧸',
    bg: '#f1e3d3',
    age: '1 year old',
    w: '1 lb 1 oz',
    h: '12 in',
  },
] as const satisfies readonly Kid[];

export type KidId = (typeof KIDS)[number]['id'];

export const KID_IDS: readonly KidId[] = KIDS.map((k) => k.id);

/** The child with `id` (the first child if it's unknown). */
export function kidById(id: string): (typeof KIDS)[number] {
  return KIDS.find((k) => k.id === id) ?? KIDS[0];
}
