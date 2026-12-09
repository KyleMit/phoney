/**
 * What each Files list shows: file entries built from the data, Downloads,
 * Recent files, search, and the Home storage summary. No React in here.
 */
import { fmtDuration } from '@/lib/time';
import { APK_COLOR, APK_SIZE, APKS } from './data/apks';
import { DOC_COLOR, DOC_SIZE, DOCS, type Doc } from './data/docs';
import { IMAGE_SIZE, type Picture } from './data/images';
import { SONGS, type Song } from './data/songs';
import { VIDEO_COLOR, VIDEO_SECONDS, VIDEOS, type Video } from './data/videos';
import type { FileEntry, ListScreen } from './types';

/** "12 new files added recently", and how many Recent files lists. */
export const RECENT_COUNT = 12;
/** Search shows this many recent files before anything is typed. */
const SEARCH_IDLE_COUNT = 6;

export const VIDEO_DURATION = fmtDuration(VIDEO_SECONDS);

export const imageName = (p: Picture) => `${p.id}.jpg`;

/** "1 item", "5 items". */
export const countLabel = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The pictures not in the trash, in gallery order. */
export function visibleImages(images: readonly Picture[], trash: readonly string[]): Picture[] {
  if (!trash.length) return [...images];
  const gone = new Set(trash);
  return images.filter((p) => !gone.has(p.id));
}

const imageFile = (p: Picture): FileEntry => ({
  key: `image:${p.id}`,
  kind: 'image',
  id: p.id,
  title: imageName(p),
  sub: `${p.title} · ${IMAGE_SIZE}`,
  bg: p.bg,
  e: p.e,
});

const songFile = (s: Song): FileEntry => ({
  key: `song:${s.id}`,
  kind: 'song',
  id: s.id,
  title: `${s.title}.mp3`,
  sub: `Audio · ${s.dur}`,
  bg: s.color,
  icon: 'music_note',
});

const videoFile = (v: Video): FileEntry => ({
  key: `video:${v.id}`,
  kind: 'video',
  id: v.id,
  title: `${v.title}.mp4`,
  sub: `Video · ${VIDEO_DURATION}`,
  bg: VIDEO_COLOR,
  icon: 'smart_display',
});

const docFile = (d: Doc): FileEntry => ({
  key: `doc:${d.id}`,
  kind: 'doc',
  id: d.id,
  title: `${d.title}.pdf`,
  sub: `Document · ${DOC_SIZE}`,
  bg: DOC_COLOR,
  icon: 'description',
});

const SONG_FILES = SONGS.map(songFile);
const VIDEO_FILES = VIDEOS.map(videoFile);
const DOC_FILES = DOCS.map(docFile);

/** Every file, newest first: pictures, songs, videos, docs (feeds Downloads, Recent and search). */
export function allFiles(images: readonly Picture[]): FileEntry[] {
  return [...images.map(imageFile), ...SONG_FILES, ...VIDEO_FILES, ...DOC_FILES];
}

/** The Audio screen: plain titles and a play button. */
export const AUDIO_ROWS: readonly FileEntry[] = SONGS.map((s) => ({
  ...songFile(s),
  title: s.title,
  sub: `Nursery rhymes · ${s.dur}`,
  trail: 'play_circle',
}));

export const DOC_ROWS: readonly FileEntry[] = DOCS.map((d) => ({
  ...docFile(d),
  sub: `PDF · ${DOC_SIZE}`,
}));

export const APK_ROWS: readonly FileEntry[] = APKS.map((name) => ({
  key: `apk:${name}`,
  kind: 'apk',
  id: name,
  title: name,
  sub: `Android app · ${APK_SIZE}`,
  bg: APK_COLOR,
  icon: 'android',
  trail: 'lock',
}));

/** Downloads: the 1st picture, 1st song, 1st doc, 3rd picture and 4th song (any that exist). */
export function downloads(all: readonly FileEntry[]): FileEntry[] {
  const of = (kind: FileEntry['kind']) => all.filter((f) => f.kind === kind);
  const [images, songs, docs] = [of('image'), of('song'), of('doc')];
  return [images[0], songs[0], docs[0], images[2], songs[3]].filter((f) => f !== undefined);
}

export function recentFiles(all: readonly FileEntry[]): FileEntry[] {
  return all.slice(0, RECENT_COUNT);
}

/** Files whose name or subtitle contains `q` (any case); the first few when `q` is blank. */
export function searchFiles(all: readonly FileEntry[], q: string): FileEntry[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return all.slice(0, SEARCH_IDLE_COUNT);
  return all.filter((f) => `${f.title} ${f.sub}`.toLowerCase().includes(needle));
}

/** What a list screen shows under its title, and which rows (row screens only). */
export interface ListView {
  title: string;
  sub: string;
  layout: 'images' | 'videos' | 'rows';
  rows: readonly FileEntry[];
  /** Search found nothing for what was typed. */
  nothingFound: boolean;
}

export function listView(
  screen: ListScreen,
  all: readonly FileEntry[],
  imageCount: number,
  q: string,
): ListView {
  const rows = (title: string, list: readonly FileEntry[], word = 'item'): ListView => ({
    title,
    sub: countLabel(list.length, word),
    layout: 'rows',
    rows: list,
    nothingFound: false,
  });
  switch (screen) {
    case 'images':
      return { ...rows('Images', []), sub: countLabel(imageCount, 'item'), layout: 'images' };
    case 'videos':
      return { ...rows('Videos', []), sub: countLabel(VIDEOS.length, 'item'), layout: 'videos' };
    case 'audio':
      return rows('Audio', AUDIO_ROWS, 'song');
    case 'docs':
      return rows('Docs', DOC_ROWS);
    case 'apk':
      return rows('Install files', APK_ROWS);
    case 'downloads':
      return rows('Downloads', downloads(all));
    case 'recent':
      return rows('Recent files', recentFiles(all));
    case 'search': {
      const found = searchFiles(all, q);
      const typed = q.trim() !== '';
      return {
        ...rows('Search', found, 'result'),
        sub: typed ? countLabel(found.length, 'result') : 'Recent files',
        nothingFound: typed && !found.length,
      };
    }
  }
}

/** "410.2 GB / 512 GB", 80 (% used, rounded). */
export function storageSummary(s: { usedGB: number; totalGB: number }) {
  return {
    label: `${s.usedGB} GB / ${s.totalGB} GB`,
    pct: Math.round((s.usedGB / s.totalGB) * 100),
  };
}
