import { memo, useCallback, useMemo, useState } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { useBackHandler, useIntent } from '@/shell/phone/context';
import { usePersistentState } from '@/lib/usePersistentState';
import { randInt } from '@/lib/random';
import { AVATARS } from './data/avatars';
import { PASTED_NUMBER, SEED_CONTACTS } from './data/contacts';
import { findById, mergeContacts } from './contacts';
import { favoritesStore, savedContactsStore } from './store';
import {
  TABS,
  type Contact,
  type PhoneIntent,
  type SavedContact,
  type Screen,
  type Tab,
} from './types';
import { MoreMenu, TabBar, type MenuItem } from './components/common';
import { Keypad } from './components/Keypad';
import { RecentsTab } from './components/RecentsTab';
import { ContactsTab } from './components/ContactsTab';
import { ContactDetail } from './components/ContactDetail';
import { NewContact } from './components/NewContact';
import styles from './Phone.module.css';

/** Dialer, recents and contacts. Ported from Phone.dc.html. */
function Phone({ phone, sb, intent }: AppProps<PhoneIntent>) {
  const [screen, setScreen] = useState<Screen>('main');
  const [tab, setTab] = useState<Tab>('keypad');
  const [cur, setCur] = useState<string | null>(null);
  const [num, setNum] = useState('');
  const [q, setQ] = useState('');
  const [more, setMore] = useState(false);
  const [draft, setDraft] = useState({ num: '', av: 0 });
  const [saved, setSaved] = usePersistentState(savedContactsStore);
  const [favs, setFavs] = usePersistentState(favoritesStore);
  const contacts = useMemo(() => mergeContacts(SEED_CONTACTS, saved, favs), [saved, favs]);
  const current = findById(contacts, cur);
  const view: Screen = screen === 'detail' && !current ? 'main' : screen;

  useIntent(intent, (it) => {
    if (it.tab && (TABS as readonly string[]).includes(it.tab)) {
      setScreen('main');
      setTab(it.tab);
    }
    if (it.contact && findById(contacts, it.contact)) {
      setScreen('detail');
      setCur(it.contact);
    }
  });

  useBackHandler('phone', () => {
    if (more) setMore(false);
    else if (screen !== 'main') {
      phone.closeKeyboard();
      setScreen('main');
    } else if (tab === 'contacts' && q) {
      phone.closeKeyboard();
      setQ('');
    } else if (tab !== 'keypad') setTab('keypad');
    else return false;
    return true;
  });

  const openMore = useCallback(() => {
    phone.sound('tap');
    setMore(true);
  }, [phone]);
  const closeMore = useCallback(() => setMore(false), []);

  const goTab = useCallback(
    (t: Tab) => {
      phone.sound('tap');
      phone.closeKeyboard();
      setTab(t);
      setMore(false);
    },
    [phone],
  );

  const openContact = useCallback(
    (id: string) => {
      phone.closeKeyboard();
      phone.sound('tap');
      setCur(id);
      setScreen('detail');
    },
    [phone],
  );

  const openNew = useCallback(
    (pendingNum: string) => {
      phone.sound('tap');
      setDraft({ num: pendingNum, av: randInt(0, AVATARS.length - 1) });
      setScreen('new');
    },
    [phone],
  );
  const newContact = useCallback(() => openNew(''), [openNew]);

  const closeScreen = useCallback(() => {
    phone.sound('nav');
    phone.closeKeyboard();
    setScreen('main');
  }, [phone]);

  const saveContact = useCallback(
    (c: SavedContact) => {
      setSaved((list) => [...list, c]);
      setCur(c.id);
      setScreen('detail');
      setNum('');
    },
    [setSaved],
  );

  const toggleFav = useCallback(
    (c: Contact) => {
      phone.sound('pop');
      phone.toast(c.fav ? 'Removed from favorites' : 'Added to favorites ⭐');
      setFavs((f) => ({ ...f, [c.id]: !c.fav }));
    },
    [phone, setFavs],
  );

  const menuItems = (): MenuItem[] => {
    const settings = {
      label: 'Settings',
      tap: () => {
        phone.toast('Settings are locked 🔒');
        setMore(false);
      },
    };
    if (tab === 'recents') {
      return [
        {
          label: 'Clear call history',
          tap: () => {
            phone.sound('swipe');
            phone.toast('Call history is tidy ✨');
            setMore(false);
          },
        },
        settings,
      ];
    }
    return [
      {
        label: 'Speed dial',
        tap: () => {
          setTab('contacts');
          setMore(false);
          phone.toast('Tap a favorite to call fast ⭐');
        },
      },
      {
        label: 'Paste number',
        tap: () => {
          phone.sound('pop');
          setNum(PASTED_NUMBER);
          setMore(false);
          setTab('keypad');
        },
      },
      settings,
    ];
  };

  return (
    <div className={styles.root} style={{ paddingTop: sb }}>
      {view === 'main' && (
        <>
          {tab === 'keypad' && (
            <Keypad
              num={num}
              setNum={setNum}
              contacts={contacts}
              onAdd={openNew}
              onMore={openMore}
            />
          )}
          {tab === 'recents' && (
            <RecentsTab contacts={contacts} onOpen={openContact} onMore={openMore} />
          )}
          {tab === 'contacts' && (
            <ContactsTab
              contacts={contacts}
              q={q}
              setQ={setQ}
              onOpen={openContact}
              onNew={newContact}
              onMore={openMore}
            />
          )}
          <TabBar tab={tab} onTab={goTab} />
        </>
      )}
      {view === 'detail' && current && (
        <ContactDetail
          key={current.id}
          contact={current}
          onBack={closeScreen}
          onToggleFav={toggleFav}
        />
      )}
      {view === 'new' && (
        <NewContact
          pendingNum={draft.num}
          initialAv={draft.av}
          onBack={closeScreen}
          onSave={saveContact}
        />
      )}
      {more && <MoreMenu items={menuItems()} top={sb + 46} onClose={closeMore} />}
    </div>
  );
}

export default memo(Phone);
