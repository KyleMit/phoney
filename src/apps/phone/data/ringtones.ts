import type { TuneId } from '@/shell/phone/types';

/** Ringtone names shown on a contact (every tune the shell can play). */
export const RINGTONES: Readonly<Record<TuneId, string>> = {
  twinkle: 'Twinkle Twinkle',
  macdonald: 'Old MacDonald',
  lullaby: 'Lullaby',
  row: 'Row Your Boat',
  birthday: 'Happy Birthday',
  bus: 'Wheels on the Bus',
  lamb: 'Little Lamb',
  spider: 'Itsy Bitsy Spider',
};

/** The ringtone new contacts get. */
export const DEFAULT_TUNE: TuneId = 'twinkle';
