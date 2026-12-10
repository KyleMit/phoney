import type { CSSProperties } from 'react';
import { Icon } from '@/shell/Icon';
import { QUICKS, THEMES, THEME_ORDER, type ThemeId } from '../data/themes';
import { BottomSheet } from './BottomSheet';
import styles from './InfoPickers.module.css';

export function ThemeSwatch({ theme, small = false }: { theme: ThemeId; small?: boolean }) {
  const t = THEMES[theme];
  const style = {
    '--swatch-background': t.bg,
    '--swatch-bubble': `linear-gradient(135deg, ${t.outTop}, ${t.outBottom})`,
  } as CSSProperties;
  return (
    <span
      className={styles.swatch}
      data-small={small || undefined}
      style={style}
      aria-hidden="true"
    />
  );
}

export function ThemePicker({
  selected,
  onPreview,
  onSelect,
  onClose,
}: {
  selected: ThemeId;
  onPreview(theme: ThemeId): void;
  onSelect(): void;
  onClose(): void;
}) {
  return (
    <BottomSheet title="Chat theme" onClose={onClose}>
      <div className={styles.themes} aria-label="Themes">
        {THEME_ORDER.map((theme) => (
          <button
            type="button"
            key={theme}
            aria-pressed={selected === theme}
            onClick={() => onPreview(theme)}
          >
            <ThemeSwatch theme={theme} />
            {THEMES[theme].name}
          </button>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={styles.primary} onClick={onSelect}>
          Select
        </button>
      </div>
    </BottomSheet>
  );
}

export function QuickPicker({
  current,
  onPick,
  onMore,
  onClose,
}: {
  current: string;
  onPick(emoji: string): void;
  onMore(): void;
  onClose(): void;
}) {
  return (
    <BottomSheet title="Quick reaction" onClose={onClose}>
      <div className={styles.reactions}>
        {[current, ...QUICKS.filter((emoji) => emoji !== current)].map((emoji) => (
          <button
            type="button"
            key={emoji}
            aria-pressed={current === emoji}
            onClick={() => onPick(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
      <button type="button" className={styles.more} onClick={onMore}>
        <Icon name="mood" size={22} />
        More emoji
      </button>
    </BottomSheet>
  );
}
