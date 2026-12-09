export interface ShareTarget {
  name: string;
  /** Initial or emoji shown in the circle. */
  label: string;
  bg: string;
}

/** The share sheet's people (prototype `SHARE`). */
export const SHARE_TARGETS: readonly ShareTarget[] = [
  { name: 'Mommy', label: 'M', bg: '#ff7aa2' },
  { name: 'Daddy', label: 'D', bg: '#4f8ef7' },
  { name: 'Grandma', label: 'G', bg: '#a78bfa' },
  { name: 'Grandpa', label: 'G', bg: '#34b27b' },
  { name: 'Auntie', label: 'A', bg: '#ffa53d' },
  { name: 'Bunny', label: '🐰', bg: '#ffe0ec' },
];
