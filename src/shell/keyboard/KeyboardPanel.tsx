import { useState } from 'react';
import type { KeyAction } from '../phone/types';
import type { IconName } from '../iconNames';
import { Icon } from '../Icon';
import { EMOJI_CATEGORIES, GIFS, STICKERS, TEXT_FACES } from './data/emoji';
import styles from './KeyboardPanel.module.css';

export type PanelMode = 'emoji' | 'gif' | 'sticker' | 'kao';

const TABS: ReadonlyArray<{ mode: PanelMode; icon?: IconName; label?: string }> = [
  { mode: 'emoji', icon: 'mood' },
  { mode: 'gif', label: 'GIF' },
  { mode: 'sticker', icon: 'sticky_note_2' },
  { mode: 'kao', label: ':-)' },
];

const TITLES: Partial<Record<PanelMode, string>> = {
  gif: 'GIFs',
  sticker: 'Stickers',
  kao: 'Text faces',
};

interface Props {
  mode: PanelMode;
  recent: readonly string[];
  /** 'abc' returns to the letters; the toggle key never moves. */
  onMode(mode: PanelMode | 'abc'): void;
  onAction(a: KeyAction): void;
  onPickEmoji(ch: string): void;
  onFx(name?: 'key' | 'pop'): void;
}

export function KeyboardPanel({ mode, recent, onMode, onAction, onPickEmoji, onFx }: Props) {
  const [cat, setCat] = useState(0);
  // Snapshot recents when the category opens so tiles don't jump while picking.
  const [recentShown, setRecentShown] = useState(recent);
  const category = EMOJI_CATEGORIES[cat] ?? EMOJI_CATEGORIES[0]!;
  const list = cat === 0 ? recentShown : category.emoji;

  return (
    <>
      <div className={styles.header}>
        <div className={styles.backBtn} onClick={() => onMode('abc')}>
          <Icon name="arrow_back" size={24} />
        </div>
        {mode === 'emoji' ? (
          <div className={styles.cats}>
            {EMOJI_CATEGORIES.map((c, i) => (
              <div
                key={c.icon}
                className={i === cat ? `${styles.cat} ${styles.catOn}` : styles.cat}
                onClick={() => {
                  onFx('key');
                  setCat(i);
                  setRecentShown(recent);
                }}
              >
                <Icon name={c.icon} size={24} fill />
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.title}>{TITLES[mode]}</div>
        )}
      </div>
      <div className={styles.body}>
        {mode === 'emoji' && (
          <>
            <div className={styles.catTitle}>{category.title}</div>
            <div className={styles.emojiGrid}>
              {list.map((ch, i) => (
                <div
                  key={`${ch}-${i}`}
                  className={styles.emoji}
                  onClick={() => {
                    onFx('key');
                    onAction({ type: 'text', text: ch });
                    onPickEmoji(ch);
                  }}
                >
                  {ch}
                </div>
              ))}
            </div>
          </>
        )}
        {mode === 'gif' && (
          <div className={styles.gifGrid}>
            {GIFS.map((g) => (
              <div
                key={g.emoji}
                className={styles.gif}
                style={{ background: g.bg }}
                onClick={() => {
                  onFx('pop');
                  onAction({ type: 'gif', emoji: g.emoji, anim: g.anim, bg: g.bg });
                }}
              >
                <span style={{ animation: g.anim }}>{g.emoji}</span>
              </div>
            ))}
          </div>
        )}
        {mode === 'sticker' && (
          <div className={styles.stickerGrid}>
            {STICKERS.map((e) => (
              <div
                key={e}
                className={styles.sticker}
                onClick={() => {
                  onFx('pop');
                  onAction({ type: 'sticker', emoji: e });
                }}
              >
                {e}
              </div>
            ))}
          </div>
        )}
        {mode === 'kao' && (
          <div className={styles.kaoGrid}>
            {TEXT_FACES.map((e) => (
              <div
                key={e}
                className={styles.kao}
                onClick={() => {
                  onFx('key');
                  onAction({ type: 'text', text: e + ' ' });
                }}
              >
                {e}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={styles.footer}>
        <div className={styles.abc} onClick={() => onMode('abc')}>
          ABC
        </div>
        {TABS.map((t) => (
          <div
            key={t.mode}
            className={mode === t.mode ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => onMode(t.mode)}
          >
            {t.icon && <Icon name={t.icon} size={26} fill />}
            {t.label && <span>{t.label}</span>}
          </div>
        ))}
        <div
          className={styles.bksp}
          onClick={() => {
            onFx('key');
            onAction({ type: 'backspace' });
          }}
        >
          <Icon name="backspace" size={26} />
        </div>
      </div>
    </>
  );
}
