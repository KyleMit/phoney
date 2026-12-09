import type { IconName } from '@/shell/iconNames';
import type { TuneId } from '@/shell/phone/types';

/** The list screens reached from Home (categories, recent files, search). */
export type ListScreen =
  'downloads' | 'docs' | 'images' | 'audio' | 'videos' | 'apk' | 'recent' | 'search';

export type Screen = 'home' | ListScreen;

/** The bottom sheet: the ⋮ menu, or Storage Share searching / finding nothing. */
export type SheetKind = 'menu' | 'share' | 'notFound';

interface FileBase {
  /** Unique across kinds (React key). */
  key: string;
  title: string;
  sub: string;
  /** Tile colour (a gradient for pictures). */
  bg: string;
  /** A white icon on the tile... */
  icon?: IconName;
  /** ...or an emoji (pictures). */
  e?: string;
  /** Icon at the end of the row ('play_circle' on songs in Audio, 'lock' on installers). */
  trail?: IconName;
}

/** One row in a file list. `id` is the id within its kind. */
export type FileEntry = FileBase &
  ({ kind: 'song'; id: TuneId } | { kind: 'image' | 'video' | 'doc' | 'apk'; id: string });
