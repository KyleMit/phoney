import { useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { Icon } from '@/shell/Icon';
import { usePhone } from '@/shell/phone/context';
import { useTimeouts } from '@/lib/timers';
import type { CamState } from '../actions';
import { useChatterActions } from '../context';
import { SCENES } from '../data/media';
import { PEOPLE, type ChatId } from '../data/people';
import { useLightStatusBar } from '../hooks';
import { containDialogFocus } from './dialogFocus';
import styles from './CameraSheet.module.css';

export interface CameraHandle {
  retake(): boolean;
}

interface Props {
  ref?: Ref<CameraHandle>;
  sb: number;
  chat: ChatId;
  cam: CamState;
  onSend(i: number): void;
  onGallery(): void;
  onClose(): void;
}

const FLASH_MS = 450;
const BLINK_MS = 120;
const FLIP_MS = 400;

/** The viewfinder is a pretend scene. Capture only prepares it for review. */
export function CameraSheet({ ref, sb, chat, cam, onSend, onGallery, onClose }: Props) {
  useLightStatusBar();
  const phone = usePhone();
  const act = useChatterActions();
  const timers = useTimeouts();
  const captureTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeButton = useRef<HTMLButtonElement>(null);
  const shutterButton = useRef<HTMLButtonElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);
  const sent = useRef(false);
  const [shot, setShot] = useState<number | null>(null);
  const [shutter, setShutter] = useState<'flash' | 'blink' | null>(null);
  const [flipping, setFlipping] = useState(false);
  const scene = SCENES[shot ?? cam.i]!;
  const last = cam.last !== null ? SCENES[cam.last] : undefined;
  const ready = shot !== null && shutter === null;
  useLayoutEffect(() => {
    const focus = ready
      ? sendButton.current
      : (shot === null ? shutterButton : closeButton).current;
    focus?.focus({ preventScroll: true });
  }, [ready, shot]);

  const retake = () => {
    if (shot === null) return false;
    timers.clear(captureTimer.current);
    setShot(null);
    setShutter(null);
    return true;
  };
  useImperativeHandle(ref, () => ({ retake }));

  const takePhoto = () => {
    if (shot !== null || flipping) return;
    phone.sound('shutter');
    phone.vibrate(25);
    setShot(cam.i);
    setShutter(cam.flash ? 'flash' : 'blink');
    captureTimer.current = timers.set(() => setShutter(null), cam.flash ? FLASH_MS : BLINK_MS);
  };

  const flip = () => {
    if (flipping || shot !== null) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      act.flipCam();
      return;
    }
    setFlipping(true);
    timers.set(act.flipCam, FLIP_MS / 2);
    timers.set(() => setFlipping(false), FLIP_MS);
  };

  const send = () => {
    if (shot === null || shutter !== null || sent.current) return;
    sent.current = true;
    onSend(shot);
  };

  return (
    <section
      className={styles.camera}
      style={{ paddingTop: sb }}
      role="dialog"
      aria-label="Camera"
      aria-modal="true"
      onKeyDown={containDialogFocus}
      data-testid="camera"
    >
      <div className={styles.top}>
        <button
          ref={closeButton}
          type="button"
          className={styles.camButton}
          onClick={onClose}
          aria-label="Close camera"
        >
          <Icon name="close" size={28} />
        </button>
        {shot === null && (
          <button
            type="button"
            className={styles.camButton}
            onClick={act.toggleFlash}
            aria-label="Flash"
            aria-pressed={cam.flash}
          >
            <Icon name={cam.flash ? 'flash_on' : 'flash_off'} size={26} fill />
          </button>
        )}
      </div>
      <div className={styles.finder}>
        <div
          className={`${styles.scene} ${flipping ? styles.flipScene : ''}`}
          style={{ background: scene.bg }}
          data-testid="camera-scene"
        >
          <span className={styles.mainEmoji}>{scene.e}</span>
          <span className={styles.cornerEmoji}>{scene.e2}</span>
        </div>
        {shot === null && <div className={styles.grid} />}
        {shutter && <div className={styles[shutter]} data-shutter={shutter} aria-hidden="true" />}
      </div>
      <div className={styles.bottom}>
        {ready ? (
          <div className={styles.preview}>
            <button type="button" className={styles.retake} onClick={retake}>
              <Icon name="refresh" size={22} />
              Retake
            </button>
            <button ref={sendButton} type="button" className={styles.send} onClick={send}>
              Send to {PEOPLE[chat].name}
              <span className={styles.sendGlyph}>
                <Icon name="send" size={22} fill />
              </span>
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className={styles.thumbnail}
              style={{ background: last?.bg ?? '#333' }}
              onClick={onGallery}
              aria-label="Gallery"
              disabled={shot !== null || flipping}
            >
              {last?.e}
            </button>
            <button
              ref={shutterButton}
              type="button"
              className={`${styles.shutter} ${shutter ? styles.shutterPressed : ''}`}
              onClick={takePhoto}
              aria-label="Take photo"
              disabled={shot !== null || flipping}
            >
              <span />
            </button>
            <button
              type="button"
              className={styles.flip}
              onClick={flip}
              aria-label="Flip camera"
              disabled={shot !== null}
              aria-disabled={flipping || undefined}
            >
              <Icon name="cameraswitch" size={28} />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
