import { describe, expect, it } from 'vitest';
import {
  IDLE_STOPWATCH,
  addLap,
  elapsed,
  fmtStopwatch,
  isIdle,
  isRunning,
  startStopwatch,
  stopStopwatch,
  stopwatchFontSize,
} from './stopwatch';

describe('stopwatch', () => {
  it('measures wall-clock time across stops and starts', () => {
    expect(elapsed(IDLE_STOPWATCH, 123)).toBe(0);
    expect(isIdle(IDLE_STOPWATCH)).toBe(true);

    let sw = startStopwatch(IDLE_STOPWATCH, 1000);
    expect(isRunning(sw)).toBe(true);
    expect(isIdle(sw)).toBe(false);
    expect(elapsed(sw, 2500)).toBe(1500);

    sw = stopStopwatch(sw, 3000);
    expect(isRunning(sw)).toBe(false);
    expect(isIdle(sw)).toBe(false);
    expect(elapsed(sw, 50_000)).toBe(2000);

    sw = startStopwatch(sw, 60_000);
    expect(elapsed(sw, 60_500)).toBe(2500);
  });

  it('ignores a second start or stop', () => {
    const running = startStopwatch(IDLE_STOPWATCH, 1000);
    expect(startStopwatch(running, 5000)).toBe(running);
    expect(stopStopwatch(IDLE_STOPWATCH, 5000)).toBe(IDLE_STOPWATCH);
  });

  it('records laps newest first, each timed from the one before', () => {
    let sw = startStopwatch(IDLE_STOPWATCH, 0);
    sw = addLap(sw, 1200);
    sw = addLap(sw, 3000);
    expect(sw.laps).toEqual([
      { total: 3000, lap: 1800 },
      { total: 1200, lap: 1200 },
    ]);
  });

  it('never goes negative if the clock is set back', () => {
    expect(elapsed(startStopwatch(IDLE_STOPWATCH, 10_000), 4000)).toBe(0);
  });
});

describe('fmtStopwatch', () => {
  it('shows minutes, seconds and hundredths, and hours once there are any', () => {
    expect(fmtStopwatch(0)).toBe('00:00.00');
    expect(fmtStopwatch(61_234)).toBe('01:01.23');
    expect(fmtStopwatch(3_723_450)).toBe('1:02:03.45');
  });
  it('shrinks the display past an hour', () => {
    expect(stopwatchFontSize(3_599_999)).toBe(84);
    expect(stopwatchFontSize(3_600_000)).toBe(64);
  });
});
