import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { PEOPLE, type ChatId } from '../data/people';
import { matchRecipients } from '../search';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './Compose.module.css';

/** New message: type a name in "To:" (live suggestions) or tap a suggestion. */
export const ComposeScreen = memo(function ComposeScreen({ sb }: { sb: number }) {
  const phone = usePhone();
  const act = useChatterActions();
  const timers = useTimeouts();
  const [to, setTo] = useState('');
  const [focus, setFocus] = useState(false);
  const toRef = useRef(to);

  const focusTo = useCallback(() => {
    phone.openKeyboard({
      value: toRef.current,
      max: 30,
      onChange: (v) => {
        toRef.current = v;
        setTo(v);
      },
      onSubmit: (v) => {
        const m = matchRecipients(v)[0];
        if (m) act.openChat(m);
        return v;
      },
      onClose: () => setFocus(false),
    });
    setFocus(true);
  }, [phone, act]);

  // The prototype focuses "To:" 50 ms after the screen opens.
  useEffect(() => {
    const id = timers.set(focusTo, 50);
    return () => timers.clear(id);
  }, [timers, focusTo]);

  const open = (id: ChatId) => {
    phone.sound('tap');
    act.openChat(id);
  };

  return (
    <div className={styles.screen}>
      <div className={styles.composeHead} style={{ paddingTop: sb }}>
        <div className={styles.composeBar}>
          <div className={styles.composeBack} onClick={act.goBack} aria-label="Back">
            <Icon name="arrow_back" size={26} />
          </div>
          <div className={styles.composeTitle}>New message</div>
        </div>
        <div className={styles.to} onClick={focusTo}>
          <span className={styles.toLabel}>To:</span>
          <span className={styles.toText}>{to}</span>
          {focus && <span className={styles.caret} />}
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.suggestTitle}>Suggested</div>
        {matchRecipients(to).map((id) => (
          <div key={id} className={styles.suggest} onClick={() => open(id)}>
            <Avatar id={id} size={48} />
            <div className={styles.suggestName}>{PEOPLE[id].name}</div>
          </div>
        ))}
      </div>
    </div>
  );
});
