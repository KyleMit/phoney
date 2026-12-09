import { memo } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { CATEGORIES, DEVICE_STORAGE, STORAGE_ROWS, type StorageRow } from '../data/home';
import type { Picture } from '../data/images';
import { imageName, storageSummary } from '../catalog';
import type { ListScreen } from '../types';
import { IconButton } from './common';
import styles from './Home.module.css';

/** Recent-files card thumbnails. */
const THUMBS = 4;
const USAGE = storageSummary(DEVICE_STORAGE);

interface Props {
  /** Pictures not in the trash (the first few are the recent thumbnails). */
  images: readonly Picture[];
  /** How many files Recent files lists. */
  recentCount: number;
  onScreen(s: ListScreen): void;
  onImage(id: string): void;
  onMenu(): void;
  onShare(): void;
  onSearch(): void;
}

/** "My Files": categories, recent thumbnails, storage card and the search pill. */
export const Home = memo(function Home(p: Props) {
  const phone = usePhone();
  const tapStorage = (r: StorageRow) => {
    if (!r.toast) return p.onShare();
    phone.sound('tap');
    phone.toast(r.toast);
  };

  return (
    <>
      <div className={styles.head}>
        <div className={styles.title}>My Files</div>
        <IconButton icon="more_vert" label="More options" onClick={p.onMenu} />
      </div>
      <div className={styles.scroll}>
        <div className={styles.cats}>
          {CATEGORIES.map((c) => (
            <div key={c.screen} className={styles.cat} onClick={() => p.onScreen(c.screen)}>
              <div className={styles.catIcon} style={{ color: c.color }}>
                {c.icon && <Icon name={c.icon} size={32} fill />}
                {c.text && <span className={styles.catText}>{c.text}</span>}
              </div>
              <div className={styles.catLabel}>{c.label}</div>
            </div>
          ))}
        </div>

        <div className={styles.recent}>
          <div className={styles.recentHead} onClick={() => p.onScreen('recent')}>
            <div className={styles.recentTitle}>{p.recentCount} new files added recently</div>
            <div className={styles.dot} />
            <div className={styles.grow} />
            <Icon name="chevron_right" size={26} />
          </div>
          <div className={styles.thumbs}>
            {p.images.slice(0, THUMBS).map((img) => (
              <Thumb key={img.id} picture={img} onOpen={p.onImage} />
            ))}
          </div>
        </div>

        <div className={styles.section}>Storage</div>
        <div className={styles.storage}>
          {STORAGE_ROWS.map((r) => {
            const usage = r.id === 'internal';
            return (
              <div key={r.id} className={styles.storageRow} onClick={() => tapStorage(r)}>
                <Icon name={r.icon} size={30} style={{ color: r.color }} />
                <div className={styles.storageText}>
                  <div className={styles.storageTop}>
                    <div className={styles.storageTitle}>{r.title}</div>
                    {usage && <div className={styles.storageRight}>{USAGE.label}</div>}
                  </div>
                  <div className={styles.storageSub} style={{ color: r.subColor }}>
                    {usage ? `${USAGE.pct}% used` : r.sub}
                  </div>
                  {usage && (
                    <div className={styles.bar}>
                      <div className={styles.barFill} style={{ width: `${USAGE.pct}%` }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.searchPill} onClick={p.onSearch} data-testid="files-search-pill">
        <Icon name="search" size={30} className={styles.searchIcon} />
        <span className={styles.searchLabel}>Search</span>
        <Icon name="mic" size={28} />
      </div>
    </>
  );
});

const Thumb = memo(function Thumb(p: { picture: Picture; onOpen(id: string): void }) {
  const name = imageName(p.picture);
  return (
    <div
      className={styles.thumb}
      style={{ background: p.picture.bg }}
      onClick={() => p.onOpen(p.picture.id)}
    >
      {p.picture.e}
      <div className={styles.thumbName}>{name}</div>
    </div>
  );
});
