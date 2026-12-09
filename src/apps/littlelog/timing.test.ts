import { describe, expect, it } from 'vitest';
import {
  dropSessions,
  fmtHM,
  fmtHoursMins,
  fmtSpan,
  fmtTimer,
  napTime,
  NO_NURSING,
  nursingDetail,
  nursingMs,
  nursingOrigin,
  PICKER_COLUMNS,
  pickerStart,
  secsSince,
  spanMinutes,
  startSleep,
  stoppedSpan,
  stopSleep,
  tapSide,
} from './timing';
import type { Timers } from './types';

const T0 = 1_700_000_000_000;
const NO_TIMERS: Timers = { sleep: {}, nursing: null, bath: null };

describe('timer faces and durations', () => {
  it('counts whole seconds and never goes negative', () => {
    expect(secsSince(T0, T0 + 1999)).toBe(1);
    expect(secsSince(T0, T0 - 5000)).toBe(0);
  });

  it('shows mm:ss, and h:mm:ss from an hour on', () => {
    expect(fmtTimer(0)).toBe('00:00');
    expect(fmtTimer(65)).toBe('01:05');
    expect(fmtTimer(3599)).toBe('59:59');
    expect(fmtTimer(3600)).toBe('1:00:00');
    expect(fmtTimer(8 * 3600 + 62)).toBe('8:01:02');
  });

  it('saves "5m 3s" under an hour and "1h 15m" from an hour on', () => {
    expect(fmtSpan(303)).toBe('5m 3s');
    expect(fmtSpan(4500)).toBe('1h 15m');
    expect(stoppedSpan(T0, T0 + 200)).toBe('0m 1s'); // at least a second
    expect(stoppedSpan(T0, T0 + 65_400)).toBe('1m 5s');
  });
});

describe('sleep timers', () => {
  it('run per child and stop independently', () => {
    const a = startSleep(NO_TIMERS, 'baby', T0);
    const b = startSleep(a, 'teddy', T0 + 10);
    expect(b.sleep).toEqual({ baby: T0, teddy: T0 + 10 });
    expect(stopSleep(b, 'baby').sleep).toEqual({ teddy: T0 + 10 });
    expect(stopSleep(NO_TIMERS, 'dolly')).toBe(NO_TIMERS);
  });

  it('dropSessions ends nursing and bath but keeps sleep', () => {
    const t: Timers = { sleep: { baby: T0 }, nursing: NO_NURSING, bath: T0 };
    expect(dropSessions(t)).toEqual({ sleep: { baby: T0 }, nursing: null, bath: null });
    expect(dropSessions(NO_TIMERS)).toBe(NO_TIMERS);
  });
});

describe('nursing', () => {
  it('runs one side at a time from wall-clock times', () => {
    let n = tapSide(NO_NURSING, 'L', T0);
    expect(nursingMs(n, 'L', T0 + 90_000)).toBe(90_000);
    n = tapSide(n, 'R', T0 + 90_000); // switching banks L
    expect(n).toEqual({ L: 90_000, R: 0, run: { side: 'R', since: T0 + 90_000 } });
    expect(nursingMs(n, 'L', T0 + 200_000)).toBe(90_000);
    expect(nursingMs(n, 'R', T0 + 120_000)).toBe(30_000);
    n = tapSide(n, 'R', T0 + 120_000); // tapping the running side pauses it
    expect(n).toEqual({ L: 90_000, R: 30_000, run: null });
    expect(nursingMs(n, 'R', T0 + 999_999)).toBe(30_000);
  });

  it('never counts backwards if the clock moved back', () => {
    const n = tapSide(NO_NURSING, 'L', T0);
    expect(nursingMs(n, 'L', T0 - 10_000)).toBe(0);
  });

  it('ticks from where the running side reads zero', () => {
    const n = { L: 2500, R: 0, run: { side: 'L' as const, since: T0 } };
    expect(nursingOrigin(n)).toBe(T0 - 2500);
    expect(nursingOrigin(NO_NURSING)).toBeNull();
  });

  it('saves whole minutes per side, rounded up', () => {
    const n = { L: 61_000, R: 0, run: { side: 'R' as const, since: T0 } };
    expect(nursingDetail(n, T0 + 300_000)).toBe('(L) 2m, (R) 5m');
    expect(nursingDetail(NO_NURSING, T0)).toBe('(L) 0m, (R) 0m');
  });
});

describe('manual sleep times', () => {
  it('formats 12-hour times', () => {
    expect(fmtHM(null)).toBe('Set time');
    expect(fmtHM({ h: 0, m: 5 })).toBe('12:05 AM');
    expect(fmtHM({ h: 12, m: 0 })).toBe('12:00 PM');
    expect(fmtHM({ h: 19, m: 30 })).toBe('7:30 PM');
  });

  it('measures the span, wrapping past midnight', () => {
    expect(spanMinutes({ h: 13, m: 0 }, { h: 14, m: 30 })).toBe(90);
    expect(spanMinutes({ h: 20, m: 0 }, { h: 6, m: 15 })).toBe(10 * 60 + 15);
    expect(spanMinutes({ h: 9, m: 0 }, { h: 9, m: 0 })).toBe(24 * 60);
    expect(fmtHoursMins(45)).toBe('0h 45m');
    expect(fmtHoursMins(90)).toBe('1h 30m');
  });

  it('starts the picker at now, minutes rounded down to 5', () => {
    expect(pickerStart(new Date(2026, 0, 1, 14, 38))).toEqual({ h: 14, m: 35 });
  });

  it('steps hours, minutes and AM/PM around the clock', () => {
    const [hour, minute, half] = PICKER_COLUMNS;
    expect(hour!.up({ h: 23, m: 0 })).toEqual({ h: 0, m: 0 });
    expect(hour!.down({ h: 0, m: 0 })).toEqual({ h: 23, m: 0 });
    expect(hour!.show({ h: 0, m: 0 })).toBe('12');
    expect(minute!.up({ h: 1, m: 55 })).toEqual({ h: 1, m: 0 });
    expect(minute!.down({ h: 1, m: 0 })).toEqual({ h: 1, m: 55 });
    expect(minute!.show({ h: 1, m: 5 })).toBe('05');
    expect(half!.up({ h: 9, m: 0 })).toEqual({ h: 21, m: 0 });
    expect(half!.down({ h: 21, m: 0 })).toEqual({ h: 9, m: 0 });
    expect(half!.show({ h: 21, m: 0 })).toBe('PM');
  });

  it('finds the next nap', () => {
    expect(napTime(new Date(2026, 0, 1, 23, 0), 80)).toEqual({ h: 0, m: 20 });
  });
});
