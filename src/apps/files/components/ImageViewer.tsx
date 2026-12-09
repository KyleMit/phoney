import { memo } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import type { Picture } from '../data/images';
import { imageName } from '../catalog';
import { Overlay } from './common';
import styles from './ImageViewer.module.css';

interface Props {
  sb: number;
  picture: Picture;
  fav: boolean;
  sparkle: boolean;
  onClose(): void;
  onStep(d: 1 | -1): void;
  onFav(id: string): void;
  onSparkle(id: string): void;
  onDelete(id: string): void;
}

interface Action {
  icon: IconName;
  label: string;
  fill: boolean;
  color: string;
  tap(): void;
}

/** One picture, full screen: ‹ ›, and Favorite / Edit (sparkles) / Share / Delete. */
export const ImageViewer = memo(function ImageViewer(p: Props) {
  const phone = usePhone();
  const { picture: img, fav, sparkle } = p;

  const actions: Action[] = [
    {
      icon: 'favorite',
      label: 'Favorite',
      fill: fav,
      color: fav ? '#ff6b81' : '#ffffff',
      tap: () => {
        phone.sound('pop');
        p.onFav(img.id);
      },
    },
    {
      icon: 'auto_awesome',
      label: 'Edit',
      fill: sparkle,
      color: '#ffffff',
      tap: () => {
        phone.sound('success');
        phone.toast(sparkle ? 'Sparkles removed' : 'Added sparkles ✨');
        p.onSparkle(img.id);
      },
    },
    {
      icon: 'share',
      label: 'Share',
      fill: false,
      color: '#ffffff',
      tap: () => {
        phone.sound('pop');
        phone.toast('Shared with Grandma 💌');
      },
    },
    {
      icon: 'delete',
      label: 'Delete',
      fill: false,
      color: '#ffffff',
      tap: () => {
        phone.sound('swipe');
        phone.toast('Moved to trash 🗑️');
        p.onDelete(img.id);
      },
    },
  ];

  return (
    <Overlay
      sb={p.sb}
      title={imageName(img)}
      titleClassName={styles.name}
      className={styles.viewer}
      onBack={p.onClose}
      testId="files-viewer"
    >
      <div className={styles.stage}>
        <div className={styles.picture} style={{ background: img.bg }}>
          <span className={styles.e}>{img.e}</span>
          <span className={styles.e2}>{img.e2}</span>
          {sparkle && (
            <>
              <span className={styles.sparkle1}>✨</span>
              <span className={styles.sparkle2}>⭐</span>
              <span className={styles.sparkle3}>💫</span>
            </>
          )}
        </div>
        <div
          className={`${styles.step} ${styles.prev}`}
          onClick={() => p.onStep(-1)}
          aria-label="Previous picture"
        >
          <Icon name="chevron_left" size={32} />
        </div>
        <div
          className={`${styles.step} ${styles.next}`}
          onClick={() => p.onStep(1)}
          aria-label="Next picture"
        >
          <Icon name="chevron_right" size={32} />
        </div>
      </div>
      <div className={styles.actions}>
        {actions.map((a) => (
          <div key={a.label} className={styles.action} style={{ color: a.color }} onClick={a.tap}>
            <Icon name={a.icon} size={28} fill={a.fill} />
            {a.label}
          </div>
        ))}
      </div>
    </Overlay>
  );
});
