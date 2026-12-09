import { memo } from 'react';
import type { LauncherId } from './phone/types';
import type { IconName } from './iconNames';
import { Icon } from './Icon';
import styles from './AppIcon.module.css';

interface IconSpec {
  bg: string;
  glyph?: IconName;
  fg?: string;
}

/** Icon colours (design tokens: "App icons"). */
const APP_ICON_SPECS: Record<LauncherId, IconSpec> = {
  phone: { bg: '#2fb36a', glyph: 'call', fg: '#ffffff' },
  chatter: { bg: '#2f74f5', glyph: 'sms', fg: '#ffffff' },
  hubbub: { bg: '#ffffff', glyph: 'forum', fg: '#ff5a1f' },
  puzzles: { bg: '#141414' },
  littlelog: { bg: '#2bc3df', glyph: 'child_care', fg: '#ffffff' },
  crew: { bg: '#1f3d64', glyph: 'tag', fg: '#ffffff' },
  clock: { bg: '#4a63e7' },
  calculator: { bg: '#8f4c3e', glyph: 'calculate', fg: '#ffffff' },
  files: { bg: '#f4b400', glyph: 'folder', fg: '#ffffff' },
  mochi: { bg: '#c3eef5' },
  drawer: { bg: '#2c3337' },
};

const W = '#ffffff';
const B = '#141414';
const PUZZLE_CELLS = [W, W, B, W, W, W, B, W, W];

export interface AppIconProps {
  app: LauncherId;
  size?: number;
}

/** Round launcher icon. Ported from AppIcon.dc.html. */
export const AppIcon = memo(function AppIcon({ app, size = 56 }: AppIconProps) {
  const spec = APP_ICON_SPECS[app];
  const gap = Math.max(1, Math.round(size * 0.035));
  const bw = Math.max(1.5, size * 0.035);
  const dot = Math.round(size * 0.13);
  return (
    <div
      className={styles.icon}
      style={{
        width: size,
        height: size,
        background: spec.bg,
        boxShadow: size >= 40 ? '0 2px 6px rgba(0,0,0,.18)' : 'none',
      }}
    >
      {spec.glyph && (
        <Icon name={spec.glyph} size={Math.round(size * 0.5)} fill style={{ color: spec.fg }} />
      )}
      {app === 'puzzles' && (
        <div className={styles.puzzleGrid} style={{ gap, borderRadius: gap }}>
          {PUZZLE_CELLS.map((c, i) => (
            <div key={i} style={{ background: c }} />
          ))}
        </div>
      )}
      {app === 'clock' && (
        <div className={styles.clockFace}>
          <div className={styles.clockHour} />
          <div className={styles.clockMinute} />
          <div className={styles.clockPin} />
        </div>
      )}
      {app === 'mochi' && (
        <div className={styles.mochiFace} style={{ borderWidth: bw }}>
          <div className={styles.mochiEyeL} />
          <div className={styles.mochiEyeR} />
          <div className={styles.mochiCheekL} />
          <div className={styles.mochiCheekR} />
          <div className={styles.mochiMouth} style={{ borderBottomWidth: bw }} />
        </div>
      )}
      {app === 'drawer' && (
        <div className={styles.drawerDots} style={{ gap: Math.round(size * 0.085) }}>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} style={{ width: dot, height: dot }} />
          ))}
        </div>
      )}
    </div>
  );
});
