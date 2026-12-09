import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { callRequest, contactRows, faceOf, favorites, isSearching } from '../contacts';
import type { Contact } from '../types';
import { Avatar, HeaderButton } from './common';
import styles from './ContactsTab.module.css';

interface Props {
  contacts: readonly Contact[];
  /** Search text (kept by the app so it survives tab switches and Back can clear it). */
  q: string;
  setQ(q: string): void;
  onOpen(id: string): void;
  onNew(): void;
  onMore(): void;
}

/** Contacts: search, favorites quick-dial, and the A–Z list. */
export const ContactsTab = memo(function ContactsTab(p: Props) {
  const { contacts, q, setQ, onOpen } = p;
  const phone = usePhone();
  const [focus, setFocus] = useState(false);
  const focusRef = useRef(false);
  const rows = useMemo(() => contactRows(contacts, q), [contacts, q]);
  const favs = useMemo(() => favorites(contacts), [contacts]);

  const startSearch = () => {
    phone.sound('tap');
    // Open first: replacing another field's keyboard fires that field's onClose.
    phone.openKeyboard({
      value: q,
      enter: 'search',
      max: 30,
      onChange: setQ,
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
  };

  // Leaving the tab while searching takes the keyboard down with it.
  useEffect(
    () => () => {
      if (focusRef.current) phone.closeKeyboard();
    },
    [phone],
  );

  const call = useCallback((c: Contact) => phone.call(callRequest(c)), [phone]);

  return (
    <>
      <div className={styles.head}>
        <div className={styles.title}>Contacts</div>
        <HeaderButton icon="add" size={28} label="New contact" onClick={p.onNew} />
        <HeaderButton icon="more_vert" label="More options" onClick={p.onMore} />
      </div>
      <div className={styles.scroll}>
        <div
          className={q ? `${styles.search} ${styles.searchFilled}` : styles.search}
          onClick={startSearch}
          data-testid="phone-search"
        >
          <Icon name="search" size={22} className={styles.searchIcon} />
          <span className={styles.query}>{q || (focus ? '' : 'Search')}</span>
          {focus && <span className={styles.caret} />}
        </div>
        {!isSearching(q) && favs.length > 0 && (
          <>
            <div className={styles.section}>Favorites</div>
            <div className={styles.favs}>
              {favs.map((c) => (
                <Favorite key={c.id} contact={c} onCall={call} />
              ))}
            </div>
          </>
        )}
        <div className={styles.card}>
          {rows.map((r) => (
            <Row key={r.contact.id} contact={r.contact} letter={r.letter} onOpen={onOpen} />
          ))}
          {rows.length === 0 && <div className={styles.empty}>No contacts found</div>}
        </div>
      </div>
    </>
  );
});

const Favorite = memo(function Favorite(p: { contact: Contact; onCall(c: Contact): void }) {
  return (
    <div
      className={styles.fav}
      onClick={() => p.onCall(p.contact)}
      aria-label={`Call ${p.contact.name}`}
    >
      <Avatar face={faceOf(p.contact)} size={66} className={styles.favAv}>
        <div className={styles.badge}>
          <Icon name="call" size={14} fill />
        </div>
      </Avatar>
      <div className={styles.favName}>{p.contact.name}</div>
    </div>
  );
});

const Row = memo(function Row(p: { contact: Contact; letter: string; onOpen(id: string): void }) {
  return (
    <>
      {p.letter && <div className={styles.letter}>{p.letter}</div>}
      <div className={styles.row} onClick={() => p.onOpen(p.contact.id)}>
        <Avatar face={faceOf(p.contact)} size={44} className={styles.av} />
        <div className={styles.name}>{p.contact.name}</div>
      </div>
    </>
  );
});
