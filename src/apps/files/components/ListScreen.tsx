import { memo, useCallback, useMemo } from 'react';
import { usePhone } from '@/shell/phone/context';
import type { TuneId } from '@/shell/phone/types';
import type { Picture } from '../data/images';
import { SONGS } from '../data/songs';
import { listView } from '../catalog';
import type { FileEntry, ListScreen as ListScreenId } from '../types';
import { IconButton } from './common';
import { FileRows } from './FileRows';
import { ImageGrid, VideoGrid } from './FileGrid';
import { NowPlaying } from './NowPlaying';
import { SearchField } from './SearchField';
import styles from './ListScreen.module.css';

/** Screens that show the now-playing bar while a song plays. */
const NOW_PLAYING_ON: ReadonlySet<ListScreenId> = new Set([
  'audio',
  'downloads',
  'recent',
  'search',
]);

interface Props {
  screen: ListScreenId;
  /** Pictures not in the trash. */
  images: readonly Picture[];
  /** allFiles(images). */
  all: readonly FileEntry[];
  favs: readonly string[];
  song: TuneId | null;
  /** Search text (kept by the app; reset each time Search opens). */
  q: string;
  setQ(q: string): void;
  onBack(): void;
  onFile(f: FileEntry): void;
  onImage(id: string): void;
  onVideo(id: string): void;
  onSkipSong(): void;
  onStopSong(): void;
}

/** A category, Recent files or Search: header, grid or rows, and the now-playing bar. */
export const ListScreen = memo(function ListScreen(p: Props) {
  const { screen, all, images, q, onFile } = p;
  const phone = usePhone();
  const view = useMemo(() => listView(screen, all, images.length, q), [screen, all, images, q]);
  const nowPlaying =
    p.song && NOW_PLAYING_ON.has(screen) ? SONGS.find((s) => s.id === p.song) : null;

  // A search result opens over the search field: take the keyboard down first.
  const open = useCallback(
    (f: FileEntry) => {
      if (screen === 'search') phone.closeKeyboard();
      onFile(f);
    },
    [phone, screen, onFile],
  );

  return (
    <>
      <div className={styles.head}>
        <IconButton icon="arrow_back" label="Back" onClick={p.onBack} />
        <div className={styles.titles}>
          <div className={styles.title}>{view.title}</div>
          <div className={styles.sub}>{view.sub}</div>
        </div>
      </div>
      {screen === 'search' && <SearchField q={q} setQ={p.setQ} />}
      <div className={styles.scroll} data-testid="files-list">
        {view.layout === 'images' && <ImageGrid images={images} favs={p.favs} onOpen={p.onImage} />}
        {view.layout === 'videos' && <VideoGrid onOpen={p.onVideo} />}
        {view.layout === 'rows' && (
          <FileRows
            rows={view.rows}
            playing={screen === 'audio' ? p.song : null}
            nothingFound={view.nothingFound}
            onOpen={open}
          />
        )}
      </div>
      {nowPlaying && <NowPlaying song={nowPlaying} onSkip={p.onSkipSong} onStop={p.onStopSong} />}
    </>
  );
});
