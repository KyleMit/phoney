import type { TuneId } from '@/shell/phone/types';
import type { Bedtime } from '../types';

export const DEFAULT_BEDTIME: Bedtime = {
  bed: 21 * 60,
  wake: 6 * 60 + 30,
  bedMode: false,
  sunrise: true,
};

/** Tapping Bedtime or Wake up moves it this many minutes later. */
export const BUMP_MINUTES = 15;

/** What Sleep sounds plays. */
export const SLEEP_TUNE: TuneId = 'lullaby';

export type BedToggle = 'bedMode' | 'sounds' | 'sunrise';

/** The switch rows under the bedtime card. `subOn` replaces `sub` while switched on. */
export const BED_TOGGLES: readonly {
  key: BedToggle;
  emoji: string;
  label: string;
  sub: string;
  subOn?: string;
}[] = [
  { key: 'bedMode', emoji: '🌙', label: 'Bedtime mode', sub: 'Dims the screen at bedtime' },
  {
    key: 'sounds',
    emoji: '🎶',
    label: 'Sleep sounds',
    sub: 'Gentle lullaby',
    subOn: 'Playing a lullaby…',
  },
  { key: 'sunrise', emoji: '🌅', label: 'Sunrise alarm', sub: 'Wake up slowly' },
];
