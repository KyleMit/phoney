import { memo, useMemo } from 'react';
import { Icon } from '@/shell/Icon';
import type { Picture } from '../data/images';
import { VIDEOS, type Video } from '../data/videos';
import { imageName, VIDEO_DURATION } from '../catalog';
import styles from './FileGrid.module.css';

interface ImageProps {
  images: readonly Picture[];
  favs: readonly string[];
  onOpen(id: string): void;
}

/** Images: 3 columns of square pictures, ❤️ on favorites. */
export const ImageGrid = memo(function ImageGrid({ images, favs, onOpen }: ImageProps) {
  const favSet = useMemo(() => new Set(favs), [favs]);
  return (
    <div className={`${styles.grid} ${styles.images}`}>
      {images.map((img) => (
        <ImageTile key={img.id} picture={img} fav={favSet.has(img.id)} onOpen={onOpen} />
      ))}
    </div>
  );
});

const ImageTile = memo(function ImageTile(p: {
  picture: Picture;
  fav: boolean;
  onOpen(id: string): void;
}) {
  return (
    <div
      className={`${styles.tile} ${styles.imageTile}`}
      style={{ background: p.picture.bg }}
      onClick={() => p.onOpen(p.picture.id)}
      aria-label={imageName(p.picture)}
    >
      {p.picture.e}
      {p.fav && <span className={styles.heart}>❤️</span>}
    </div>
  );
});

/** Videos: 2 columns with a play badge and the length. */
export const VideoGrid = memo(function VideoGrid({ onOpen }: { onOpen(id: string): void }) {
  return (
    <div className={`${styles.grid} ${styles.videos}`}>
      {VIDEOS.map((v) => (
        <VideoTile key={v.id} video={v} onOpen={onOpen} />
      ))}
    </div>
  );
});

const VideoTile = memo(function VideoTile(p: { video: Video; onOpen(id: string): void }) {
  return (
    <div
      className={`${styles.tile} ${styles.videoTile}`}
      style={{ background: p.video.bg }}
      onClick={() => p.onOpen(p.video.id)}
      aria-label={p.video.title}
    >
      {p.video.e}
      <div className={styles.play}>
        <Icon name="play_arrow" size={32} fill />
      </div>
      <div className={styles.dur}>{VIDEO_DURATION}</div>
    </div>
  );
});
