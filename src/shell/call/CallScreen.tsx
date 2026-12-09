import { memo, useEffect, useRef, useState } from 'react';
import type { DtmfKey, SoundName } from '../phone/types';
import type { IconName } from '../iconNames';
import { Icon } from '../Icon';
import { useElapsed } from '@/lib/useElapsed';
import { fmtDuration } from '@/lib/time';
import { pick } from '@/lib/random';
import type { CallState, CallToggle } from './callState';
import styles from './CallScreen.module.css';

const WAVE = [0.7, 0.5, 0.9, 0.6, 0.8, 0.55, 0.75];
const KEYPAD: ReadonlyArray<[DtmfKey, string]> = [
  ['1', ''],
  ['2', 'ABC'],
  ['3', 'DEF'],
  ['4', 'GHI'],
  ['5', 'JKL'],
  ['6', 'MNO'],
  ['7', 'PQRS'],
  ['8', 'TUV'],
  ['9', 'WXYZ'],
  ['*', ''],
  ['0', '+'],
  ['#', ''],
];
const HEARTS = ['❤️', '💖', '😘', '🥰', '⭐', '🎉', '👋'];

interface Heart {
  id: number;
  x: number;
  e: string;
}

interface Props {
  call: CallState;
  sbH: number;
  sound(name: SoundName): void;
  onToggle(key: CallToggle): void;
  onDtmf(key: DtmfKey): void;
  onEnd(): void;
}

let heartId = 0;

export const CallScreen = memo(function CallScreen({
  call: c,
  sbH,
  sound,
  onToggle,
  onDtmf,
  onEnd,
}: Props) {
  const secs = useElapsed(c.t0);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const heartTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(heartTimer.current), []);

  const sendHearts = () => {
    sound('pop');
    const add = Array.from({ length: 5 }, () => ({
      id: heartId++,
      x: 15 + Math.round(Math.random() * 65),
      e: pick(HEARTS),
    }));
    setHearts((h) => [...h, ...add].slice(-15));
    clearTimeout(heartTimer.current);
    heartTimer.current = setTimeout(() => setHearts([]), 2400);
  };

  const status =
    c.phase === 'calling'
      ? c.video
        ? 'Video calling…'
        : 'Calling…'
      : c.phase === 'ended'
        ? 'Call ended'
        : c.held
          ? 'On hold'
          : fmtDuration(secs);

  const buttons: Array<{ icon: IconName; label: string; on: boolean; tap(): void }> = [
    { icon: 'volume_up', label: 'Speaker', on: c.speaker, tap: () => onToggle('speaker') },
    { icon: c.muted ? 'mic_off' : 'mic', label: 'Mute', on: c.muted, tap: () => onToggle('muted') },
    { icon: 'dialpad', label: 'Keypad', on: c.keypad, tap: () => onToggle('keypad') },
    {
      icon: c.video && c.camOff ? 'videocam_off' : 'videocam',
      label: c.video ? 'Camera' : 'Video',
      on: c.video && !c.camOff,
      tap: () => onToggle('video'),
    },
    { icon: 'pause', label: 'Hold', on: c.held, tap: () => onToggle('held') },
    { icon: 'favorite', label: 'Hearts', on: false, tap: sendHearts },
  ];

  return (
    <div className={styles.screen} data-testid="call-screen">
      {c.video && (
        <>
          <div className={styles.video} style={{ background: c.bg }}>
            <div className={styles.videoFace} style={{ color: c.fg }}>
              {c.label}
            </div>
          </div>
          <div className={styles.shadeTop} />
          <div className={styles.shadeBottom} />
          <div className={styles.self} style={{ top: sbH + 16 }} onClick={() => onToggle('video')}>
            <Icon name={c.camOff ? 'videocam_off' : 'face'} size={36} fill />
            <span>{c.camOff ? 'Camera off' : 'You'}</span>
          </div>
        </>
      )}
      <div className={styles.name} style={{ marginTop: sbH + (c.video ? 40 : 70) }}>
        {c.name}
      </div>
      <div className={styles.status}>{status}</div>
      {c.digits && <div className={styles.digits}>{c.digits}</div>}
      {!c.video && !c.keypad && (
        <>
          <div className={styles.avatarWrap}>
            {c.phase === 'calling' && (
              <>
                <div className={styles.ring} style={{ background: c.bg }} />
                <div className={styles.ring} style={{ background: c.bg }} />
              </>
            )}
            <div
              className={styles.avatar}
              style={{ background: c.bg, color: c.fg, fontSize: c.big }}
            >
              {c.label}
            </div>
          </div>
          {c.phase === 'connected' && !c.held && !c.muted && (
            <div className={styles.wave}>
              {WAVE.map((d, i) => (
                <div
                  key={i}
                  style={{ animationDuration: `${d}s`, animationDelay: `${i * 0.08}s` }}
                />
              ))}
            </div>
          )}
        </>
      )}
      {c.keypad && (
        <div className={styles.keypad}>
          {KEYPAD.map(([d, letters]) => (
            <div key={d} className={styles.dtmf} onClick={() => onDtmf(d)}>
              <div className={styles.dtmfDigit}>{d}</div>
              <div className={styles.dtmfLetters}>{letters}</div>
            </div>
          ))}
        </div>
      )}
      {hearts.map((h) => (
        <div key={h.id} className={styles.heart} style={{ left: `${h.x}%` }}>
          {h.e}
        </div>
      ))}
      <div className={styles.spacer} />
      {c.phase !== 'ended' && (
        <div className={styles.controls}>
          {buttons.map((b) => (
            <div key={b.label} className={styles.control} onClick={b.tap}>
              <div
                className={b.on ? `${styles.controlBtn} ${styles.controlOn}` : styles.controlBtn}
              >
                <Icon name={b.icon} size={28} fill />
              </div>
              <div className={styles.controlLabel}>{b.label}</div>
            </div>
          ))}
        </div>
      )}
      <div className={styles.end} onClick={onEnd} aria-label="End call">
        <Icon name="call_end" size={34} fill />
      </div>
    </div>
  );
});
