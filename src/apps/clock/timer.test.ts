import { describe, expect, it } from 'vitest';
import {
  addMinute,
  bufFields,
  bufSeconds,
  finishTimer,
  fmtRemain,
  isDue,
  progressPct,
  remainingMs,
  restartTimer,
  startTimer,
  togglePause,
  typeDigits,
} from './timer';

describe('typing a time', () => {
  it('drops leading zeros and keeps at most six digits', () => {
    expect(typeDigits('', '0')).toBe('');
    expect(typeDigits('', '00')).toBe('');
    expect(typeDigits('1', '00')).toBe('100');
    expect(typeDigits('12345', '00')).toBe('123450');
    expect(typeDigits('123456', '7')).toBe('123456');
  });

  it('fills HH MM SS from the right, lighting each field as digits reach it', () => {
    expect(bufFields('130')).toEqual([
      { value: '00', on: false },
      { value: '01', on: true },
      { value: '30', on: true },
    ]);
    expect(bufFields('')).toEqual([
      { value: '00', on: false },
      { value: '00', on: false },
      { value: '00', on: false },
    ]);
    expect(bufFields('12345').map((f) => f.on)).toEqual([true, true, true]);
  });

  it('reads the fields as seconds without normalising them', () => {
    expect(bufSeconds('')).toBe(0);
    expect(bufSeconds('130')).toBe(90);
    expect(bufSeconds('90')).toBe(90);
    expect(bufSeconds('10000')).toBe(3600);
    expect(bufSeconds('999999')).toBe(99 * 3600 + 99 * 60 + 99);
  });
});

describe('the countdown', () => {
  const t0 = 1_000_000;
  const minute = startTimer(60_000, t0);

  it('counts down from its end time', () => {
    expect(minute).toEqual({ totalMs: 60_000, state: 'running', end: t0 + 60_000 });
    expect(remainingMs(minute, t0 + 15_000)).toBe(45_000);
    expect(progressPct(minute, t0 + 15_000)).toBe(75);
    expect(remainingMs(minute, t0 + 99_000)).toBe(0);
    expect(isDue(minute, t0 + 59_999)).toBe(false);
    expect(isDue(minute, t0 + 60_000)).toBe(true);
  });

  it('pauses and resumes without losing time, however long the pause', () => {
    const paused = togglePause(minute, t0 + 20_000);
    expect(paused).toEqual({ totalMs: 60_000, state: 'paused', left: 40_000 });
    expect(remainingMs(paused, t0 + 999_999)).toBe(40_000);
    const resumed = togglePause(paused, t0 + 500_000);
    expect(remainingMs(resumed, t0 + 510_000)).toBe(30_000);
  });

  it('finishes, and a finished timer has nothing left', () => {
    const done = finishTimer(minute);
    expect(done).toEqual({ totalMs: 60_000, state: 'done' });
    expect(remainingMs(done, t0)).toBe(0);
    expect(progressPct(done, t0)).toBe(0);
    expect(togglePause(done, t0)).toBe(done);
  });

  it('+1:00 adds a minute to what is left and runs', () => {
    const running = addMinute(minute, t0 + 10_000);
    expect(running).toEqual({ totalMs: 120_000, state: 'running', end: t0 + 120_000 });

    const paused = togglePause(minute, t0 + 20_000);
    const fromPause = addMinute(paused, t0 + 100_000);
    expect(fromPause.state).toBe('running');
    expect(remainingMs(fromPause, t0 + 100_000)).toBe(100_000);

    const fromDone = addMinute(finishTimer(minute), t0 + 70_000);
    expect(remainingMs(fromDone, t0 + 70_000)).toBe(60_000);
    expect(fromDone.totalMs).toBe(120_000);
  });

  it('restarts from the full time', () => {
    const again = restartTimer(togglePause(minute, t0 + 30_000), t0 + 90_000);
    expect(again).toEqual({ totalMs: 60_000, state: 'running', end: t0 + 150_000 });
  });
});

describe('fmtRemain', () => {
  it('rounds up to whole seconds', () => {
    expect(fmtRemain(0)).toBe('0:00');
    expect(fmtRemain(1)).toBe('0:01');
    expect(fmtRemain(59_001)).toBe('1:00');
    expect(fmtRemain(605_000)).toBe('10:05');
    expect(fmtRemain(-50)).toBe('0:00');
  });
  it('shows hours when there are any', () => {
    expect(fmtRemain(3_723_000)).toBe('1:02:03');
  });
});
