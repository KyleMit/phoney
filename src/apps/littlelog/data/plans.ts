/** Sleep Plans: the bedtime routine checklist (prototype `ROUTINE`). */
export const ROUTINE: readonly { id: string; e: string; label: string }[] = [
  { id: 'bath', e: '🛁', label: 'Bath time' },
  { id: 'pajamas', e: '👕', label: 'Pajamas' },
  { id: 'story', e: '📖', label: 'Story' },
  { id: 'lullaby', e: '🎵', label: 'Lullaby' },
  { id: 'lights', e: '🌙', label: 'Lights out' },
];

/** Nap Finder: the next nap is this many minutes from now, the ring this full. */
export const NAP = { inMinutes: 80, pct: 62, awake: 'Awake for 1h 05m' } as const;
