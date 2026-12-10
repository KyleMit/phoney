import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { PEOPLE, type ChatId } from '../data/people';
import { matchRecipients } from '../search';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './Compose.module.css';
import ink from './Press.module.css';
import { MatchText } from './MatchText';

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
      enter: 'next',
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

  const matches = matchRecipients(to);
  const groups = matches.filter((id) => PEOPLE[id].group);
  const people = matches.filter((id) => !PEOPLE[id].group);
  const rows = (ids: ChatId[]) =>
    ids.map((id) => (
      <button
        key={id}
        type="button"
        className={`${styles.suggest} ${ink.press} ${id === matches[0] ? styles.firstMatch : ''}`}
        onClick={() => open(id)}
      >
        <Avatar id={id} size={48} />
        <span className={styles.suggestName}>
          <MatchText text={PEOPLE[id].name} query={to} />
        </span>
        {id === matches[0] && <span className={styles.openChip}>↵ Open</span>}
      </button>
    ));
  return (
    <div className={styles.screen}>
      <div className={styles.composeHead} style={{ paddingTop: sb }}>
        <div className={styles.composeBar}>
          <button
            type="button"
            className={`${styles.composeBack} ${ink.press} ${ink.round}`}
            onClick={act.goBack}
            aria-label="Back"
          >
            <Icon name="arrow_back" size={26} />
          </button>
          <div className={styles.composeTitle}>New message</div>
        </div>
        <div className={styles.to} onClick={focusTo}>
          <span className={styles.toLabel}>To:</span>
          <span className={to ? styles.toText : styles.placeholder}>{to || 'Name or group'}</span>
          {focus && <span className={styles.caret} />}
        </div>
      </div>
      <div className={styles.body}>
        {!matches.length && <div className={styles.empty}>No matches found</div>}
        {people.length > 0 && (
          <>
            <h2 className={styles.suggestTitle}>People</h2>
            {rows(people)}
          </>
        )}
        {groups.length > 0 && (
          <>
            <h2 className={styles.suggestTitle}>Groups</h2>
            {rows(groups)}
          </>
        )}
      </div>
    </div>
  );
});
