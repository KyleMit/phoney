import { useState } from 'react';
import type { IconName } from '@/shell/iconNames';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { PEOPLE, type ChatId } from '../data/people';
import { THEMES, type ThemeId } from '../data/themes';
import { SCENES } from '../data/media';
import { chatStatus, fmtTime } from '../model';
import type { MuteUntil } from '../store';
import type { CamState } from '../actions';
import { useChatterActions } from '../context';
import { useLightStatusBar } from '../hooks';
import { Avatar } from './Avatar';
import styles from './Sheets.module.css';

interface InfoProps {
  chat: ChatId;
  theme: ThemeId;
  quick: string;
  muted: MuteUntil | undefined;
  onMute(): void;
  onCall(video: boolean): void;
  vanish: boolean;
  active: boolean;
  sb: number;
  onClose(): void;
}

interface InfoItem {
  icon: IconName;
  label: string;
  tap(): void;
}

/** The ⓘ sheet: call, video, profile, mute, theme, quick reaction... */
export function InfoSheet({
  chat,
  theme,
  quick,
  muted,
  onMute,
  onCall,
  vanish,
  active,
  sb,
  onClose,
}: InfoProps) {
  const act = useChatterActions();
  const p = PEOPLE[chat];
  const status = chatStatus(chat, active);
  const btns: (InfoItem & { on?: boolean })[] = [
    { icon: 'call', label: 'Audio', tap: () => onCall(false) },
    { icon: 'videocam', label: 'Video', tap: () => onCall(true) },
    { icon: 'person', label: 'Profile', tap: () => act.tapToast(`${p.name} 💛`) },
    {
      icon: muted ? 'notifications_off' : 'notifications',
      label: muted ? 'Unmute' : 'Mute',
      on: muted !== undefined,
      tap: muted ? () => act.setMute(chat) : onMute,
    },
  ];
  const rows: (InfoItem & { value: string })[] = [
    {
      icon: 'palette',
      label: 'Theme',
      value: THEMES[theme].name,
      tap: () => act.cycleTheme(chat, theme),
    },
    {
      icon: 'add_reaction',
      label: 'Quick reaction',
      value: quick,
      tap: () => act.cycleQuick(chat, quick),
    },
    {
      icon: 'timer',
      label: 'Disappearing messages',
      value: vanish ? 'On' : 'Off',
      tap: () => act.toggleMenu('vanish'),
    },
    {
      icon: 'search',
      label: 'Search in conversation',
      value: '',
      tap: () => act.tapToast('No matches found 🔍'),
    },
  ];

  return (
    <div className={styles.info} style={{ paddingTop: sb }} data-testid="info-sheet">
      <div className={styles.infoTop}>
        <div className={styles.back} onClick={onClose} aria-label="Close">
          <Icon name="arrow_back" size={26} />
        </div>
      </div>
      <div className={styles.profile}>
        <Avatar id={chat} size={96} />
        <div className={styles.profileName}>{p.name}</div>
        {status && <div className={styles.profileStatus}>{status}</div>}
      </div>
      <div className={styles.btns}>
        {btns.map((b) => (
          <div key={b.label} className={styles.btn} onClick={b.tap}>
            <div className={b.on ? `${styles.btnIcon} ${styles.btnIconOn}` : styles.btnIcon}>
              <Icon name={b.icon} size={24} fill />
            </div>
            <div className={styles.btnLabel}>{b.label}</div>
          </div>
        ))}
      </div>
      {muted !== undefined && (
        <div className={styles.muteSubtitle}>
          {muted === 'forever'
            ? 'Muted until you turn it back on'
            : `Muted until ${fmtTime(new Date(muted))}`}
        </div>
      )}
      {rows.map((r) => (
        <div key={r.label} className={styles.row} onClick={r.tap}>
          <Icon name={r.icon} size={24} fill className={styles.rowIcon} />
          <div className={styles.rowLabel}>{r.label}</div>
          <div className={styles.rowValue}>{r.value}</div>
        </div>
      ))}
    </div>
  );
}

/** Bottom sheet of pretend photos; tapping one sends it. */
export function GallerySheet({ onPick, onClose }: { onPick(i: number): void; onClose(): void }) {
  return (
    <>
      <div className={styles.scrim} onClick={onClose} />
      <div className={styles.gallery} data-testid="gallery">
        <div className={styles.grip} />
        <div className={styles.galleryTitle}>Gallery</div>
        <div className={styles.grid}>
          {SCENES.map((s, i) => (
            <div
              key={i}
              className={styles.tile}
              style={{ background: s.bg }}
              onClick={() => onPick(i)}
            >
              {s.e}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

interface CameraProps {
  sb: number;
  cam: CamState;
  onShoot(i: number): void;
  onGallery(): void;
  onClose(): void;
}

export const FLASH_MS = 450;

/** Pretend camera: a scene in the viewfinder, flip, flash toggle, shutter sends it. */
export function CameraSheet({ sb, cam, onShoot, onGallery, onClose }: CameraProps) {
  useLightStatusBar();
  const phone = usePhone();
  const act = useChatterActions();
  const timers = useTimeouts();
  const [flashing, setFlashing] = useState(false);
  const scene = SCENES[cam.i]!;
  const last = cam.last !== null ? SCENES[cam.last] : undefined;

  const shoot = () => {
    if (flashing) return;
    phone.sound('shutter');
    phone.vibrate(25);
    setFlashing(true);
    const i = cam.i;
    timers.set(() => {
      setFlashing(false);
      onShoot(i);
    }, FLASH_MS);
  };

  return (
    <div className={styles.camera} style={{ paddingTop: sb }} data-testid="camera">
      <div className={styles.camTop}>
        <div className={styles.camBtn} onClick={onClose} aria-label="Close camera">
          <Icon name="close" size={28} />
        </div>
        <div className={styles.camBtn} onClick={act.toggleFlash} aria-label="Flash">
          <Icon name={cam.flash ? 'flash_on' : 'flash_off'} size={26} fill />
        </div>
      </div>
      <div className={styles.viewfinder} style={{ background: scene.bg }}>
        <span className={styles.camEmoji}>{scene.e}</span>
        <span className={styles.camEmoji2}>{scene.e2}</span>
        <div className={`${styles.gridLine} ${styles.v1}`} />
        <div className={`${styles.gridLine} ${styles.v2}`} />
        <div className={`${styles.gridLine} ${styles.h1}`} />
        <div className={`${styles.gridLine} ${styles.h2}`} />
        {flashing && <div className={styles.flash} />}
      </div>
      <div className={styles.camBottom}>
        <div
          className={styles.camLast}
          style={{ background: last?.bg ?? '#333' }}
          onClick={onGallery}
          aria-label="Gallery"
        >
          {last?.e}
        </div>
        <div className={styles.shutter} onClick={shoot} aria-label="Take photo">
          <div className={styles.shutterIn} />
        </div>
        <div className={styles.flip} onClick={act.flipCam} aria-label="Flip camera">
          <Icon name="cameraswitch" size={28} />
        </div>
      </div>
    </div>
  );
}
