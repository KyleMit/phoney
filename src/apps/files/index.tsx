import { memo, useCallback, useMemo, useRef, useState } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { useBackHandler, useStatusTone } from '@/shell/phone/context';
import { usePersistentState } from '@/lib/usePersistentState';
import { useTimeouts } from '@/lib/timers';
import { DOCS } from './data/docs';
import { SHARE_SEARCH_MS, type MenuItem } from './data/home';
import { IMAGES } from './data/images';
import { VIDEOS } from './data/videos';
import { allFiles, countLabel, recentFiles, visibleImages } from './catalog';
import { afterDelete, stepImage, toggleId } from './gallery';
import { favoritesStore, trashStore } from './store';
import { useAudio } from './useAudio';
import type { FileEntry, ListScreen as ListScreenId, Screen, SheetKind } from './types';
import { Home } from './components/Home';
import { ListScreen } from './components/ListScreen';
import { ImageViewer } from './components/ImageViewer';
import { VideoPlayer } from './components/VideoPlayer';
import { DocViewer } from './components/DocViewer';
import { Sheet } from './components/Sheet';
import styles from './Files.module.css';

/** File manager: images, audio, videos, docs, blocked installs, search. Ported from Files.dc.html. */
function Files({ phone, sb }: AppProps) {
  const [screen, setScreen] = useState<Screen>('home');
  const [viewer, setViewer] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [q, setQ] = useState('');
  const [favs, setFavs] = usePersistentState(favoritesStore);
  const [trash, setTrash] = usePersistentState(trashStore);
  const [sparkles, setSparkles] = useState<readonly string[]>([]);
  const { song, toggleSong, skipSong, stopSong, playClip, stopClip } = useAudio();
  const timeouts = useTimeouts();
  const shareTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const images = useMemo(() => visibleImages(IMAGES, trash), [trash]);
  const all = useMemo(() => allFiles(images), [images]);
  const recentCount = useMemo(() => recentFiles(all).length, [all]);
  const picture = viewer === null ? undefined : images.find((p) => p.id === viewer);
  const video = VIDEOS.find((v) => v.id === videoId);
  const doc = DOCS.find((d) => d.id === docId);

  // The picture viewer and video player are black: light status-bar icons.
  useStatusTone('files', picture || video ? 'light' : 'dark');

  useBackHandler('files', () => {
    if (sheet) setSheet(null);
    else if (picture) setViewer(null);
    else if (video) setVideoId(null);
    else if (doc) setDocId(null);
    else if (screen !== 'home') {
      phone.closeKeyboard();
      setScreen('home');
    } else return false;
    return true;
  });

  /* ---------- screens ---------- */

  const go = useCallback(
    (s: ListScreenId) => {
      phone.sound('tap');
      setScreen(s);
    },
    [phone],
  );

  const goHome = useCallback(() => {
    phone.sound('nav');
    phone.closeKeyboard();
    setScreen('home');
  }, [phone]);

  const openSearch = useCallback(() => {
    phone.sound('tap');
    setQ('');
    setScreen('search');
  }, [phone]);

  /* ---------- sheet ---------- */

  const openMenu = useCallback(() => {
    phone.sound('tap');
    setSheet('menu');
  }, [phone]);

  const openShare = useCallback(() => {
    phone.sound('tap');
    setSheet('share');
    timeouts.clear(shareTimer.current);
    shareTimer.current = timeouts.set(
      () => setSheet((s) => (s === 'share' ? 'notFound' : s)),
      SHARE_SEARCH_MS,
    );
  }, [phone, timeouts]);

  const closeSheet = useCallback(() => setSheet(null), []);

  const trashed = IMAGES.length - images.length;
  const pickMenu = useCallback(
    (m: MenuItem) => {
      phone.sound('tap');
      if (m.id === 'trash' && trashed) {
        phone.toast(`Restored ${countLabel(trashed, 'photo')} from trash ♻️`);
        setTrash([]);
      } else phone.toast(m.toast);
      setSheet(null);
    },
    [phone, trashed, setTrash],
  );

  /* ---------- files ---------- */

  const openImage = useCallback(
    (id: string) => {
      phone.sound('tap');
      setViewer(id);
    },
    [phone],
  );

  const openVideo = useCallback(
    (id: string) => {
      phone.sound('tap');
      setVideoId(id);
    },
    [phone],
  );

  const openFile = useCallback(
    (f: FileEntry) => {
      switch (f.kind) {
        case 'image':
          return openImage(f.id);
        case 'song':
          return toggleSong(f.id);
        case 'video':
          return openVideo(f.id);
        case 'doc':
          phone.sound('tap');
          return setDocId(f.id);
        case 'apk':
          phone.sound('error');
          phone.toast('Installing apps is turned off 🔒');
      }
    },
    [phone, openImage, openVideo, toggleSong],
  );

  /* ---------- viewers ---------- */

  const closeViewer = useCallback(() => {
    phone.sound('nav');
    setViewer(null);
  }, [phone]);

  const stepViewer = useCallback(
    (d: 1 | -1) => {
      phone.sound('swipe');
      setViewer((cur) => stepImage(images, cur, d));
    },
    [phone, images],
  );

  const toggleFav = useCallback((id: string) => setFavs((f) => toggleId(f, id)), [setFavs]);
  const toggleSparkle = useCallback((id: string) => setSparkles((s) => toggleId(s, id)), []);

  // Deleting only hides the picture (see store.ts); the viewer moves on to the next one.
  const deleteImage = useCallback(
    (id: string) => {
      setTrash((t) => (t.includes(id) ? t : [...t, id]));
      setViewer(afterDelete(images, id));
    },
    [images, setTrash],
  );

  const closeVideo = useCallback(() => setVideoId(null), []);

  const closeDoc = useCallback(() => {
    phone.sound('nav');
    setDocId(null);
  }, [phone]);

  return (
    <div className={styles.root} style={{ paddingTop: sb }}>
      {screen === 'home' ? (
        <Home
          images={images}
          recentCount={recentCount}
          onScreen={go}
          onImage={openImage}
          onMenu={openMenu}
          onShare={openShare}
          onSearch={openSearch}
        />
      ) : (
        <ListScreen
          screen={screen}
          images={images}
          all={all}
          favs={favs}
          song={song}
          q={q}
          setQ={setQ}
          onBack={goHome}
          onFile={openFile}
          onImage={openImage}
          onVideo={openVideo}
          onSkipSong={skipSong}
          onStopSong={stopSong}
        />
      )}
      {picture && (
        <ImageViewer
          sb={sb}
          picture={picture}
          fav={favs.includes(picture.id)}
          sparkle={sparkles.includes(picture.id)}
          onClose={closeViewer}
          onStep={stepViewer}
          onFav={toggleFav}
          onSparkle={toggleSparkle}
          onDelete={deleteImage}
        />
      )}
      {video && (
        <VideoPlayer
          key={video.id}
          sb={sb}
          video={video}
          onPlay={playClip}
          onStop={stopClip}
          onClose={closeVideo}
        />
      )}
      {doc && <DocViewer sb={sb} doc={doc} onClose={closeDoc} />}
      {sheet && <Sheet kind={sheet} onClose={closeSheet} onMenu={pickMenu} />}
    </div>
  );
}

export default memo(Files);
