import type { TuneId } from '@/shell/phone/types';

/** The Audio folder: the shell's public-domain nursery tunes (prototype `SONGS`). */
export interface Song {
  /** The shell tune it plays. */
  id: TuneId;
  title: string;
  /** Length label (display only). */
  dur: string;
  /** Row tile and now-playing art colour. */
  color: string;
}

export const SONGS: readonly Song[] = [
  { id: 'twinkle', title: 'Twinkle Twinkle Little Star', dur: '0:34', color: '#7c6cf2' },
  { id: 'lamb', title: 'Mary Had a Little Lamb', dur: '0:20', color: '#f28c6c' },
  { id: 'macdonald', title: 'Old MacDonald', dur: '0:22', color: '#4caf7d' },
  { id: 'row', title: 'Row, Row, Row Your Boat', dur: '0:18', color: '#3d9be9' },
  { id: 'birthday', title: 'Happy Birthday', dur: '0:20', color: '#f2b705' },
  { id: 'bus', title: 'The Wheels on the Bus', dur: '0:24', color: '#e85d75' },
  { id: 'spider', title: 'Itsy Bitsy Spider', dur: '0:16', color: '#8d6e63' },
  { id: 'lullaby', title: 'Lullaby', dur: '0:24', color: '#5c6bc0' },
];
