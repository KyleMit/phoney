import { memo, useState, type Dispatch, type SetStateAction } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { FIELD_LABELS, PAD_KEYS, PRESETS } from '../data/timers';
import { bufFields, bufSeconds, typeDigits } from '../timer';
import styles from './TimerSetup.module.css';

interface Props {
  /** The typed HHMMSS digits (kept by the app, so they survive a tab switch). */
  buf: string;
  setBuf: Dispatch<SetStateAction<string>>;
  onStart(secs: number, now: number): void;
}

/** Timer entry: HH MM SS fields filled from the right, presets, Start and a number pad. */
export const TimerSetup = memo(function TimerSetup({ buf, setBuf, onStart }: Props) {
  const phone = usePhone();
  const [shake, setShake] = useState(0);

  const press = (k: string) => {
    phone.sound('key');
    if (k === '⌫') {
      setBuf((b) => b.slice(0, -1));
      return;
    }
    phone.vibrate(6);
    setBuf((b) => typeDigits(b, k));
  };

  const preset = (b: string) => {
    phone.sound('pop');
    setBuf(b);
  };

  const start = () => {
    const secs = bufSeconds(buf);
    if (!secs) {
      phone.sound('error');
      setShake((n) => n + 1);
      phone.toast('Pick a time first ⏳');
      return;
    }
    phone.sound('pop');
    onStart(secs, Date.now());
  };

  // Two identical keyframes, alternated, so every rejected Start shakes again.
  const shakeClass = shake ? (shake % 2 ? styles.shake : styles.shake2) : '';

  return (
    <div className={`${styles.setup} ${shakeClass}`}>
      <div className={styles.fields} data-testid="timer-digits">
        {bufFields(buf).map((f, i) => (
          <div key={FIELD_LABELS[i]} className={styles.field}>
            <div className={f.on ? `${styles.digits} ${styles.digitsOn}` : styles.digits}>
              {f.value}
            </div>
            <div className={styles.fieldLabel}>{FIELD_LABELS[i]}</div>
          </div>
        ))}
      </div>
      <div className={styles.presets}>
        {PRESETS.map((p) => (
          <div key={p.label} className={styles.preset} onClick={() => preset(p.buf)}>
            {p.label}
          </div>
        ))}
      </div>
      <div className={buf ? `${styles.start} ${styles.startOn}` : styles.start} onClick={start}>
        Start
      </div>
      <div className={styles.pad}>
        {PAD_KEYS.map((k) => (
          <div
            key={k}
            className={styles.key}
            onClick={() => press(k)}
            aria-label={k === '⌫' ? 'Backspace' : k}
          >
            {k === '⌫' ? <Icon name="backspace" size={32} /> : <span>{k}</span>}
          </div>
        ))}
      </div>
    </div>
  );
});
