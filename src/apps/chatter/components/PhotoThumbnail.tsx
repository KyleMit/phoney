import { useState, type CSSProperties } from 'react';
import type { PhotoMsg } from '../model';
import styles from './PhotoThumbnail.module.css';

interface Props {
  photo: PhotoMsg;
  fresh?: boolean;
  className?: string;
  onOpen?(photo: PhotoMsg, source: HTMLElement): void;
}

const SEND_MS = 600;

export function PhotoThumbnail({ photo, fresh, className, onOpen }: Props) {
  const [ageAtMount] = useState(() =>
    fresh && photo.from === 'me' ? Date.now() - photo.at : SEND_MS,
  );
  const ring = ageAtMount >= 0 && ageAtMount < SEND_MS;
  const style = {
    background: photo.bg,
    '--photo-progress-delay': `-${ageAtMount}ms`,
  } as CSSProperties;

  const classes = `${styles.photo} ${className ?? ''}`;
  const scene = (
    <>
      <span className={styles.subject}>{photo.emoji}</span>
      <span className={styles.corner}>{photo.emoji2}</span>
    </>
  );
  if (!onOpen)
    return (
      <div className={classes} style={style}>
        {scene}
      </div>
    );

  return (
    <button
      type="button"
      className={classes}
      style={style}
      aria-label="Open photo"
      data-photo-thumb=""
      onClick={(event) => {
        event.stopPropagation();
        onOpen(photo, event.currentTarget);
      }}
    >
      {scene}
      {ring && (
        <span className={styles.sending} aria-hidden="true">
          <svg viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="17" pathLength="100" />
          </svg>
        </span>
      )}
    </button>
  );
}
