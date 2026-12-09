/** Letter Hive (prototype `HIVE`, `VALID`, `RANKS`, `HEX_POS`). */

export const HIVE = { center: 'A', outer: ['P', 'L', 'Y', 'T', 'E', 'N'] } as const;

/** Words that score. Any other guess of 3+ letters still gets a "Good try!". */
export const VALID_WORDS: readonly string[] = (
  'PLAY PLAN PLANT PLANET PLATE PLEAT PANT PANE PEAT LEAP PALE TALE LATE NEAT PANEL EAT TEA ATE ' +
  'TAP PAT NAP PAN LAP PAL ANT TAN APE YAP PAY LAY NAY TALENT APPLE PEANUT LANE LEAN TAPE NAPE ' +
  'PETAL PLANE PENAL EATEN ANTE AYE YEA LATENT PALETTE PATENT'
).split(' ');

export const RANKS: readonly string[] = [
  'Beginner',
  'Good Start',
  'Moving Up',
  'Good',
  'Solid',
  'Nice',
  'Great',
  'Amazing',
  'Genius',
];

/** Points per rank step. */
export const POINTS_PER_RANK = 4;

/** Longest guess the hive accepts. */
export const MAX_TYPED = 12;

/** Hex positions (left, top px) in the 252×264 hive: the centre first, then the outer six. */
export const HEX_POS: readonly (readonly [number, number])[] = [
  [78, 90],
  [78, 0],
  [156, 45],
  [156, 135],
  [78, 180],
  [0, 135],
  [0, 45],
];

export const HIVE_HELP: readonly string[] = [
  'Tap letters to make a word 🐝',
  'Every word needs the yellow letter',
  'Words must be 3 letters or more',
];
