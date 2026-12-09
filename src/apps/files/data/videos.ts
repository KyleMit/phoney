import type { TuneId } from '@/shell/phone/types';

/**
 * How the emoji moves. Each is a class in VideoPlayer.module.css running the
 * prototype's keyframes (`drive` -> `fl-drive 3s linear infinite`).
 */
export type VideoAnim = 'drive' | 'swim' | 'flutter' | 'launch' | 'bounce';

/** Animated emoji "videos" with a nursery-tune soundtrack (prototype `VIDEOS`). */
export interface Video {
  id: string;
  title: string;
  e: string;
  bg: string;
  anim: VideoAnim;
  tune: TuneId;
}

export const VIDEOS: readonly Video[] = [
  {
    id: 'car',
    title: 'Car ride',
    e: '🚗',
    bg: 'linear-gradient(180deg,#87ceeb 0 60%,#7cc576 60% 68%,#5a5a5a 68% 100%)',
    anim: 'drive',
    tune: 'bus',
  },
  {
    id: 'fish',
    title: 'Fish tank',
    e: '🐟',
    bg: 'linear-gradient(180deg,#4facfe,#0b5fa5)',
    anim: 'swim',
    tune: 'lullaby',
  },
  {
    id: 'butterfly',
    title: 'Butterfly garden',
    e: '🦋',
    bg: 'linear-gradient(180deg,#d4fc79,#96e6a1)',
    anim: 'flutter',
    tune: 'twinkle',
  },
  {
    id: 'rocket',
    title: 'Rocket launch',
    e: '🚀',
    bg: 'linear-gradient(180deg,#0f2027,#2c5364)',
    anim: 'launch',
    tune: 'row',
  },
  {
    id: 'ball',
    title: 'Bouncing ball',
    e: '⚽',
    bg: 'linear-gradient(180deg,#fff1a8,#ffd166)',
    anim: 'bounce',
    tune: 'macdonald',
  },
];

/** Every video is this long. */
export const VIDEO_SECONDS = 12;

/** Icon tile colour for videos in file lists. */
export const VIDEO_COLOR = '#7d5fff';
