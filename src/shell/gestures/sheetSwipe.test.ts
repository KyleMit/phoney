import { describe, expect, it } from 'vitest';
import { completesSheetSwipe, sheetProgress } from './sheetSwipe';

describe('sheet swipe completion', () => {
  it('settles when a swipe travels more than 35 percent', () => {
    expect(completesSheetSwipe(sheetProgress(400, -150, -1), 0, -1)).toBe(true);
  });

  it('settles after a short, fast movement in the right direction', () => {
    expect(completesSheetSwipe(sheetProgress(400, 30, 1), 0.8, 1)).toBe(true);
    expect(completesSheetSwipe(sheetProgress(400, 30, 1), 0.3, 1)).toBe(false);
  });

  it('ignores velocity when the finger has not moved past the starting edge', () => {
    expect(completesSheetSwipe(sheetProgress(400, -10, 1), 0.8, 1)).toBe(false);
    expect(completesSheetSwipe(sheetProgress(400, 10, -1), -0.8, -1)).toBe(false);
  });
});
