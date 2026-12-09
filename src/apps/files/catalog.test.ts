import { describe, expect, it } from 'vitest';
import { IMAGES } from './data/images';
import { SONGS } from './data/songs';
import {
  APK_ROWS,
  AUDIO_ROWS,
  DOC_ROWS,
  allFiles,
  countLabel,
  downloads,
  listView,
  recentFiles,
  searchFiles,
  storageSummary,
  visibleImages,
} from './catalog';

const titles = (list: readonly { title: string }[]) => list.map((f) => f.title);

describe('visibleImages', () => {
  it('hides trashed pictures and ignores unknown ids', () => {
    const left = visibleImages(IMAGES, ['IMG_1202', 'IMG_9999']);
    expect(left).toHaveLength(IMAGES.length - 1);
    expect(left.map((p) => p.id)).not.toContain('IMG_1202');
  });
});

describe('allFiles', () => {
  it('lists pictures, songs, videos then docs, with the prototype names', () => {
    const all = allFiles(IMAGES);
    expect(all).toHaveLength(12 + 8 + 5 + 4);
    expect(all[0]).toMatchObject({
      kind: 'image',
      id: 'IMG_1201',
      title: 'IMG_1201.jpg',
      sub: 'Puppy at the park · 2.4 MB',
      e: '🐶',
    });
    expect(all[12]).toMatchObject({
      kind: 'song',
      id: 'twinkle',
      title: 'Twinkle Twinkle Little Star.mp3',
      sub: 'Audio · 0:34',
      icon: 'music_note',
    });
    expect(all[20]).toMatchObject({ title: 'Car ride.mp4', sub: 'Video · 0:12' });
    expect(all[25]).toMatchObject({ title: 'Grocery list.pdf', sub: 'Document · 84 KB' });
    expect(new Set(all.map((f) => f.key)).size).toBe(all.length);
  });

  it('category rows have their own labels', () => {
    expect(AUDIO_ROWS[0]).toMatchObject({
      title: 'Twinkle Twinkle Little Star',
      sub: 'Nursery rhymes · 0:34',
      trail: 'play_circle',
    });
    expect(DOC_ROWS[1]).toMatchObject({ title: 'Bedtime story.pdf', sub: 'PDF · 84 KB' });
    expect(APK_ROWS.map((r) => [r.title, r.sub, r.trail])).toEqual([
      ['super_game.apk', 'Android app · 12 MB', 'lock'],
      ['cool_app.apk', 'Android app · 12 MB', 'lock'],
      ['free_stuff.apk', 'Android app · 12 MB', 'lock'],
    ]);
  });
});

describe('downloads', () => {
  it('picks the 1st picture, 1st song, 1st doc, 3rd picture and 4th song', () => {
    expect(titles(downloads(allFiles(IMAGES)))).toEqual([
      'IMG_1201.jpg',
      'Twinkle Twinkle Little Star.mp3',
      'Grocery list.pdf',
      'IMG_1203.jpg',
      'Row, Row, Row Your Boat.mp3',
    ]);
  });

  it('follows deletions and never repeats a file when pictures run out', () => {
    const two = visibleImages(
      IMAGES,
      IMAGES.slice(2)
        .map((p) => p.id)
        .concat('IMG_1201'),
    );
    expect(titles(downloads(allFiles(two)))).toEqual([
      'IMG_1202.jpg',
      'Twinkle Twinkle Little Star.mp3',
      'Grocery list.pdf',
      'Row, Row, Row Your Boat.mp3',
    ]);
  });
});

describe('recentFiles / searchFiles', () => {
  const all = allFiles(IMAGES);

  it('Recent files is the newest 12', () => {
    expect(recentFiles(all)).toEqual(all.slice(0, 12));
    expect(recentFiles(allFiles([]))).toHaveLength(12);
  });

  it('blank search shows the first 6 files', () => {
    expect(searchFiles(all, '  ')).toEqual(all.slice(0, 6));
  });

  it('matches name or subtitle, trimmed and in any case', () => {
    expect(titles(searchFiles(all, ' PUPPY '))).toEqual(['IMG_1201.jpg']);
    expect(titles(searchFiles(all, 'bus'))).toEqual(['The Wheels on the Bus.mp3']);
    expect(searchFiles(all, 'video')).toHaveLength(5);
    expect(searchFiles(all, 'zzz')).toEqual([]);
  });
});

describe('listView', () => {
  const all = allFiles(IMAGES);

  it('titles and counts each screen', () => {
    expect(listView('images', all, 1, '')).toMatchObject({
      title: 'Images',
      sub: '1 item',
      layout: 'images',
    });
    expect(listView('videos', all, 12, '')).toMatchObject({ sub: '5 items', layout: 'videos' });
    expect(listView('audio', all, 12, '')).toMatchObject({ title: 'Audio', sub: '8 songs' });
    expect(listView('apk', all, 12, '')).toMatchObject({ title: 'Install files', sub: '3 items' });
    expect(listView('downloads', all, 12, '').sub).toBe('5 items');
    expect(listView('recent', all, 12, '')).toMatchObject({
      title: 'Recent files',
      sub: '12 items',
    });
  });

  it('search says Recent files until something is typed, then counts results', () => {
    expect(listView('search', all, 12, '')).toMatchObject({
      sub: 'Recent files',
      nothingFound: false,
    });
    expect(listView('search', all, 12, 'moon')).toMatchObject({ sub: '1 result' });
    expect(listView('search', all, 12, 'zzz')).toMatchObject({
      sub: '0 results',
      rows: [],
      nothingFound: true,
    });
  });
});

describe('small helpers', () => {
  it('countLabel pluralizes', () => {
    expect(countLabel(1, 'song')).toBe('1 song');
    expect(countLabel(0, 'item')).toBe('0 items');
  });

  it('storageSummary formats usage', () => {
    expect(storageSummary({ usedGB: 410.2, totalGB: 512 })).toEqual({
      label: '410.2 GB / 512 GB',
      pct: 80,
    });
  });

  it('every song has a distinct tune', () => {
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length);
  });
});
