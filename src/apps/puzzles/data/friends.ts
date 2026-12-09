/** Friends tab (prototype `FRIENDS`). `label` is an initial or an emoji. */
export interface Friend {
  name: string;
  label: string;
  bg: string;
  streak: number;
}

export const FRIENDS: readonly Friend[] = [
  { name: 'Mommy', label: 'M', bg: '#ff7aa2', streak: 12 },
  { name: 'Daddy', label: 'D', bg: '#4f8ef7', streak: 5 },
  { name: 'Grandma', label: 'G', bg: '#a78bfa', streak: 31 },
  { name: 'Bunny', label: '🐰', bg: '#ffe0ec', streak: 2 },
  { name: 'Bear', label: '🐻', bg: '#ffe2b8', streak: 8 },
];
