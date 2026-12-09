import { describe, expect, it } from 'vitest';
import { SONGS } from './data/songs';
import {
  NEW_CLOCK,
  VIDEO_MS,
  fmtVideoTime,
  nextSong,
  nextTickMs,
  pauseClock,
  position,
  resumeClock,
} from './playback';

describe('nextSong', () => {
  it('starts at the first song and wraps after the last', () => {
    expect(nextSong(SONGS, null)).toBe('twinkle');
    expect(nextSong(SONGS, 'twinkle')).toBe('lamb');
    expect(nextSong(SONGS, 'lullaby')).toBe('twinkle');
    expect(nextSong([], null)).toBeNull();
  });
});

describe('video clock', () => {
  it('counts time only while playing', () => {
    const playing = resumeClock(NEW_CLOCK, 1000);
    expect(position(playing, 4500)).toBe(3500);
    const paused = pauseClock(playing, 4500);
    expect(paused).toEqual({ elapsed: 3500, since: null });
    expect(position(paused, 99_000)).toBe(3500);
    expect(position(resumeClock(paused, 10_000), 10_250)).toBe(3750);
  });

  it('stops at the end and replays from the start', () => {
    const playing = resumeClock(NEW_CLOCK, 0);
    expect(position(playing, VIDEO_MS + 5000)).toBe(VIDEO_MS);
    const ended = pauseClock(playing, VIDEO_MS + 5000);
    expect(resumeClock(ended, 50)).toEqual({ elapsed: 0, since: 50 });
  });

  it('ignores a clock that went backwards, and repeated pause/resume', () => {
    const playing = resumeClock({ elapsed: 2000, since: null }, 5000);
    expect(position(playing, 4000)).toBe(2000);
    expect(resumeClock(playing, 9000)).toBe(playing);
    const paused = pauseClock(playing, 6000);
    expect(pauseClock(paused, 7000)).toBe(paused);
  });

  it('ticks on whole seconds and at the end', () => {
    expect(nextTickMs(0)).toBe(1000);
    expect(nextTickMs(5400)).toBe(600);
    expect(nextTickMs(11_800)).toBe(200);
    expect(nextTickMs(VIDEO_MS)).toBe(0);
  });

  it('formats the time label', () => {
    expect(fmtVideoTime(0)).toBe('0:00');
    expect(fmtVideoTime(7999)).toBe('0:07');
    expect(fmtVideoTime(VIDEO_MS)).toBe('0:12');
  });
});
