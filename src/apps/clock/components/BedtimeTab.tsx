import { memo, type Dispatch, type SetStateAction } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { BED_TOGGLES, type BedToggle } from '../data/bedtime';
import { bump, sleepLength } from '../bedtime';
import { fmtMinutes } from '../time';
import type { Bedtime } from '../types';
import { Switch } from './common';
import styles from './BedtimeTab.module.css';

interface Props {
  bedtime: Bedtime;
  setBedtime: Dispatch<SetStateAction<Bedtime>>;
  /** Sleep sounds: the lullaby Clock started is playing. */
  sounds: boolean;
  onSounds(on: boolean): void;
}

/** Bedtime: sleep ring, bedtime / wake-up times (tap: +15 min), and three switches. */
export const BedtimeTab = memo(function BedtimeTab({
  bedtime: b,
  setBedtime,
  sounds,
  onSounds,
}: Props) {
  const phone = usePhone();
  const isOn: Record<BedToggle, boolean> = { bedMode: b.bedMode, sounds, sunrise: b.sunrise };

  const later = (key: 'bed' | 'wake') => () => {
    phone.sound('tap');
    setBedtime((x) => ({ ...x, [key]: bump(x[key]) }));
  };

  const toggle = (key: BedToggle) => {
    phone.sound('toggle');
    if (key === 'sounds') {
      onSounds(!sounds);
      return;
    }
    if (key === 'bedMode') phone.toast(b.bedMode ? 'Bedtime mode off' : 'Shh… bedtime mode on 🌙');
    setBedtime((x) => ({ ...x, [key]: !x[key] }));
  };

  return (
    <div className={styles.bedtime}>
      <div className={styles.card}>
        <div className={styles.ringBox}>
          <div className={styles.ring}>
            <div className={styles.ringInner}>
              <div className={styles.sleepLen}>{sleepLength(b.bed, b.wake)}</div>
              <div className={styles.ofSleep}>of sleep</div>
            </div>
          </div>
        </div>
        <div className={styles.times}>
          <div className={styles.time} onClick={later('bed')}>
            <div className={styles.timeHead}>
              <Icon name="bedtime" size={20} fill />
              Bedtime
            </div>
            <div className={styles.timeValue}>{fmtMinutes(b.bed)}</div>
          </div>
          <div className={styles.time} onClick={later('wake')}>
            <div className={styles.timeHead}>
              <Icon name="wb_sunny" size={20} fill />
              Wake up
            </div>
            <div className={styles.timeValue}>{fmtMinutes(b.wake)}</div>
          </div>
        </div>
      </div>
      {BED_TOGGLES.map((t) => {
        const on = isOn[t.key];
        return (
          <div key={t.key} className={styles.toggle} onClick={() => toggle(t.key)}>
            <span className={styles.emoji}>{t.emoji}</span>
            <div className={styles.toggleText}>
              <div className={styles.toggleLabel}>{t.label}</div>
              <div className={styles.toggleSub}>{on && t.subOn ? t.subOn : t.sub}</div>
            </div>
            <Switch on={on} label={t.label} />
          </div>
        );
      })}
    </div>
  );
});
