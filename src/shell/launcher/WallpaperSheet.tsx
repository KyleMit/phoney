import { useDrag } from '../gestures/useDrag';
import { WallpaperView } from './Launcher';
import { WALLPAPERS, isWallpaperName, type WallpaperName } from './wallpapers';
import styles from './WallpaperSheet.module.css';

const choices = Object.keys(WALLPAPERS).filter(isWallpaperName);

interface Props {
  open: boolean;
  scale: number;
  selected: WallpaperName;
  onSelect(name: WallpaperName): void;
  onClose(): void;
}

export function WallpaperSheet({ open, scale, selected, onSelect, onClose }: Props) {
  const { bind } = useDrag({
    scale,
    axis: 'y',
    shouldStart: () => open,
    onEnd({ dy, vy }) {
      if (open && dy > 0 && (dy > 60 || vy > 0.5)) onClose();
    },
  });

  return (
    <div className={open ? `${styles.layer} ${styles.open}` : styles.layer} inert={!open}>
      <div className={styles.backdrop} data-testid="wallpaper-backdrop" onClick={onClose} />
      <div className={styles.sheet} role="dialog" aria-label="Wallpaper" {...bind}>
        <div className={styles.handle} aria-hidden="true" />
        <div className={styles.title}>Wallpaper</div>
        <div className={styles.choices}>
          {choices.map((name) => (
            <button
              key={name}
              type="button"
              className={styles.choice}
              aria-pressed={selected === name}
              onClick={() => onSelect(name)}
            >
              <span className={styles.thumbnail} aria-hidden="true">
                <WallpaperView wp={WALLPAPERS[name]} />
              </span>
              <span>{name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
