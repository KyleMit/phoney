/** The Me tab's pretend stats. Solving puzzles this session adds to them (see home.ts). */
export const BASE_STATS = { played: 42, winPct: 97, streak: 5, maxStreak: 12 } as const;

/** "Your week": bar heights (%) Monday to Sunday; TODAY's bar grows with each solve. */
export const WEEK_DAYS: readonly string[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export const WEEK_HEIGHTS: readonly number[] = [40, 65, 30, 85, 55, 20, 70];
export const TODAY = 5;

export const MEDALS: readonly string[] = ['🥇', '🥈', '🥉'];
/** Shown after the first solve. */
export const EXTRA_MEDAL = '🏅';
