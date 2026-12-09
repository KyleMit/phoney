import { memo, type Dispatch, type SetStateAction } from 'react';
import type { DtmfKey } from '@/shell/phone/types';
import { useCallLog, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { KEYS } from '../data/keypad';
import { appendDigit, fmtNum, numFontSize } from '../dialer';
import { dialRequest, findById, findByNumber } from '../contacts';
import type { Contact } from '../types';
import { HeaderButton } from './common';
import styles from './Keypad.module.css';

interface Props {
  num: string;
  setNum: Dispatch<SetStateAction<string>>;
  contacts: readonly Contact[];
  onAdd(num: string): void;
  onMore(): void;
}

/** The dial pad: DTMF keys, the formatted number, and who it belongs to. */
export const Keypad = memo(function Keypad({ num, setNum, contacts, onAdd, onMore }: Props) {
  const phone = usePhone();
  const log = useCallLog();
  const match = findByNumber(contacts, num);

  const press = (d: DtmfKey) => {
    phone.sound(`dtmf-${d}`);
    phone.vibrate(8);
    setNum((n) => appendDigit(n, d));
  };

  const backspace = () => {
    phone.sound('key');
    setNum((n) => n.slice(0, -1));
  };

  const call = () => {
    if (num) {
      phone.call(dialRequest(contacts, num));
      return;
    }
    // Nothing typed: bring back the last contact called, like a real dialer.
    const last = findById(contacts, log[0]?.id ?? null);
    if (last) {
      setNum(last.num);
      phone.sound('tap');
    } else {
      phone.toast('Type a number to call 📞');
    }
  };

  return (
    <div className={styles.keypad}>
      <div className={styles.top}>
        <HeaderButton icon="more_vert" label="More options" onClick={onMore} />
      </div>
      <div className={styles.display}>
        <div
          className={styles.num}
          style={{ fontSize: numFontSize(num) }}
          data-testid="phone-number"
        >
          {fmtNum(num)}
        </div>
        {match && <div className={styles.match}>{match.name}</div>}
        {!match && num.length >= 3 && (
          <div className={styles.add} onClick={() => onAdd(num)}>
            Add to Contacts
          </div>
        )}
      </div>
      <div className={styles.keys}>
        {KEYS.map((k) => (
          <div key={k.d} className={styles.key} onClick={() => press(k.d)} aria-label={k.d}>
            <div className={styles.digit}>{k.d}</div>
            <div className={styles.letters}>{k.l}</div>
          </div>
        ))}
      </div>
      <div className={styles.bottom}>
        <div className={styles.cell}>
          {num ? (
            <div
              className={styles.video}
              onClick={() => phone.call(dialRequest(contacts, num, true))}
              aria-label="Video call"
            >
              <Icon name="videocam" size={30} fill />
            </div>
          ) : null}
        </div>
        <div className={styles.cell}>
          <div className={styles.call} onClick={call} aria-label="Call">
            <Icon name="call" size={34} fill />
          </div>
        </div>
        <div className={styles.cell}>
          {num ? (
            <div className={styles.bksp} onClick={backspace} aria-label="Backspace">
              <Icon name="backspace" size={28} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
});
