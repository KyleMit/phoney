/** Song stepping and the video clock. No React in here. */
import { fmtDuration } from '@/lib/time';
import type { TuneId } from '@/shell/phone/types';
import type { Song } from './data/songs';
import { VIDEO_SECONDS } from './data/videos';

/** The song after `cur` (the first when nothing is playing), wrapping around. */
export function nextSong(songs: readonly Song[], cur: TuneId | null): TuneId | null {
  if (!songs.length) return null;
  const at = songs.findIndex((s) => s.id === cur);
  return songs[(at + 1) % songs.length]!.id;
}

export const VIDEO_MS = VIDEO_SECONDS * 1000;

/**
 * Where a video is, from timestamps (so it never drifts): `elapsed` ms
 * played before `since`, the Date.now() it last started playing (null = paused).
 */
export interface VideoClock {
  elapsed: number;
  since: number | null;
}

export const NEW_CLOCK: VideoClock = { elapsed: 0, since: null };

/** Ms into the video at `now` (0..VIDEO_MS). */
export function position(c: VideoClock, now: number): number {
  const running = c.since === null ? 0 : Math.max(0, now - c.since);
  return Math.min(VIDEO_MS, c.elapsed + running);
}

export function pauseClock(c: VideoClock, now: number): VideoClock {
  return c.since === null ? c : { elapsed: position(c, now), since: null };
}

/** Plays on from where it paused, or from the start once it has ended. */
export function resumeClock(c: VideoClock, now: number): VideoClock {
  if (c.since !== null) return c;
  return { elapsed: c.elapsed >= VIDEO_MS ? 0 : c.elapsed, since: now };
}

/** Ms from position `at` to the next whole second (or the end), when the time label next changes. */
export function nextTickMs(at: number): number {
  return Math.max(0, Math.min(1000 - (at % 1000), VIDEO_MS - at));
}

/** "0:07" */
export const fmtVideoTime = (ms: number) => fmtDuration(Math.floor(ms / 1000));
