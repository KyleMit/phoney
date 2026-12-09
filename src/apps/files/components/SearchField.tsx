import { useCallback, useEffect, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import styles from './SearchField.module.css';

/** Typed with the pretend keyboard, which comes up as soon as Search opens. */
export function SearchField({ q, setQ }: { q: string; setQ(q: string): void }) {
  const phone = usePhone();
  const [focus, setFocus] = useState(true);
  // Whether the keyboard is up for this field (read in callbacks and cleanup).
  const focusRef = useRef(false);

  const openKeyboard = useCallback(
    (value: string) => {
      // Open first: replacing a field's keyboard fires that field's onClose.
      phone.openKeyboard({
        value,
        enter: 'search',
        max: 30,
        onChange: setQ,
        onSubmit: (v) => {
          phone.closeKeyboard();
          return v;
        },
        onClose: () => {
          if (!focusRef.current) return;
          focusRef.current = false;
          setFocus(false);
        },
      });
      focusRef.current = true;
    },
    [phone, setQ],
  );

  // Search opens with the keyboard up; leaving Search takes it down.
  useEffect(() => {
    openKeyboard('');
    return () => {
      if (!focusRef.current) return;
      focusRef.current = false;
      phone.closeKeyboard();
    };
  }, [phone, openKeyboard]);

  const tap = () => {
    openKeyboard(q);
    setFocus(true);
  };

  return (
    <div className={styles.field} onClick={tap} data-testid="files-search">
      <Icon name="search" size={26} className={styles.icon} />
      <span className={q ? `${styles.query} ${styles.filled}` : styles.query}>
        {q || (focus ? '' : 'Search files')}
      </span>
      {focus && <span className={styles.caret} />}
    </div>
  );
}
