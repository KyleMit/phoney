import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { AVATARS } from '../data/avatars';
import { makeContact } from '../contacts';
import type { SavedContact } from '../types';
import { HeaderButton } from './common';
import styles from './NewContact.module.css';

interface Props {
  /** The number typed on the keypad ("Add to Contacts"), or '' for a made-up one. */
  pendingNum: string;
  /** Index into AVATARS to start on (picked at random when the screen opens). */
  initialAv: number;
  onBack(): void;
  onSave(c: SavedContact): void;
}

/** New contact: a name (pretend keyboard) and an animal picture. */
export const NewContact = memo(function NewContact({
  pendingNum,
  initialAv,
  onBack,
  onSave,
}: Props) {
  const phone = usePhone();
  const [name, setName] = useState('');
  const [av, setAv] = useState(initialAv);
  const [focus, setFocus] = useState(false);
  const focusRef = useRef(false);
  const choice = AVATARS[av] ?? AVATARS[0]!;

  const focusName = useCallback(
    (value: string) => {
      // Open first: replacing another field's keyboard fires that field's onClose.
      phone.openKeyboard({
        value,
        enter: 'done',
        max: 24,
        onChange: setName,
        onSubmit: (v) => {
          phone.closeKeyboard();
          return v;
        },
        onClose: () => {
          focusRef.current = false;
          setFocus(false);
        },
      });
      focusRef.current = true;
      setFocus(true);
    },
    [phone],
  );

  // The keyboard comes up just after the screen does (unless Phone was left meanwhile).
  useEffect(() => {
    const t = setTimeout(() => {
      if (phone.isActive('phone')) focusName('');
    }, 60);
    return () => clearTimeout(t);
  }, [phone, focusName]);

  useEffect(
    () => () => {
      if (focusRef.current) phone.closeKeyboard();
    },
    [phone],
  );

  const save = () => {
    if (!name.trim()) {
      phone.sound('error');
      phone.toast('Type a name first ✏️');
      focusName(name);
      return;
    }
    const c = makeContact(name, choice, pendingNum, Date.now());
    phone.closeKeyboard();
    phone.sound('success');
    phone.toast(`Saved ${c.name} ${c.emoji}`);
    onSave(c);
  };

  const pick = (i: number) => {
    phone.sound('pop');
    setAv(i);
  };

  return (
    <>
      <div className={styles.head}>
        <HeaderButton icon="close" label="Cancel" onClick={onBack} />
        <div className={styles.title}>New contact</div>
        <div
          className={name.trim() ? `${styles.save} ${styles.saveOn}` : styles.save}
          onClick={save}
        >
          Save
        </div>
      </div>
      <div className={styles.scroll}>
        <div className={styles.preview}>
          <div className={styles.bigAv} style={{ background: choice.bg }}>
            {choice.emoji}
          </div>
        </div>
        <div
          className={focus ? `${styles.field} ${styles.fieldOn}` : styles.field}
          onClick={() => focusName(name)}
          data-testid="phone-name"
        >
          <span className={name ? `${styles.text} ${styles.textOn}` : styles.text}>
            {name || (focus ? '' : 'Name')}
          </span>
          {focus && <span className={styles.caret} />}
        </div>
        <div className={styles.section}>Pick a picture</div>
        <div className={styles.grid} data-testid="phone-avatars">
          {AVATARS.map((a, i) => (
            <div
              key={a.emoji}
              className={i === av ? `${styles.pick} ${styles.picked}` : styles.pick}
              style={{ background: a.bg }}
              onClick={() => pick(i)}
            >
              {a.emoji}
            </div>
          ))}
        </div>
      </div>
    </>
  );
});
