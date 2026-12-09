import { describe, expect, it } from 'vitest';
import { FRAME, fitPhone } from './layout';

describe('fitPhone', () => {
  it('uses the real size on phones at least as wide as the design', () => {
    expect(fitPhone(412, 915)).toEqual({ scale: 1, width: 412, height: 915 });
    expect(fitPhone(430, 932)).toEqual({ scale: 1, width: 430, height: 932 });
  });

  it('lays narrower phones out at the design width and scales them down to fill the screen', () => {
    const fit = fitPhone(360, 780);
    expect(fit.width).toBe(FRAME.w);
    expect(fit.scale).toBeCloseTo(360 / 412);
    expect(fit.width * fit.scale).toBeCloseTo(360);
    expect(fit.height * fit.scale).toBeCloseTo(780, 0);
  });
});
