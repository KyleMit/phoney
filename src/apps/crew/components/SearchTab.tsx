import { memo, useMemo, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { Directory } from '../model';
import { searchResults } from '../search';
import type { SentMap } from '../types';
import styles from './Lists.module.css';

interface Props {
  /** Search text (kept by the app, so it survives tab switches). */
  q: string;
  setQ(q: string): void;
  dir: Directory;
  sent: SentMap;
  recent: readonly string[];
  onOpen(id: string): void;
}

/** Search: recent channels, or channels and messages matching the query. */
export const SearchTab = memo(function SearchTab({ q, setQ, dir, sent, recent, onOpen }: Props) {
  const phone = usePhone();
  const [focus, setFocus] = useState(false);
  const results = useMemo(() => searchResults(q, dir, sent, recent), [q, dir, sent, recent]);

  const startSearch = () => {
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
      onClose: () => setFocus(false),
    });
    setFocus(true);
  };

  return (
    <>
      <div className={styles.search} onClick={startSearch} data-testid="crew-search">
        <Icon name="search" size={24} className={styles.searchIcon} />
        <span className={q ? `${styles.query} ${styles.queryOn}` : styles.query}>
          {q || (focus ? '' : 'Search toybox')}
        </span>
        {focus && <span className={styles.caret} />}
      </div>
      {results.map((r) => (
        <div key={r.key} className={styles.result} onClick={() => onOpen(r.chan)}>
          <div className={styles.resAv} style={{ background: r.bg }}>
            {r.e}
          </div>
          <div className={styles.text}>
            <div className={styles.resTitle}>{r.title}</div>
            <div className={styles.resSub}>{r.sub}</div>
          </div>
        </div>
      ))}
    </>
  );
});
