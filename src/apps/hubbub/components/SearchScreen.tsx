import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { TRENDING } from '../data/search';
import { useActions } from '../context';
import { search, trendingQuery, type SearchResult } from '../search';
import type { Post } from '../types';
import shared from '../Hubbub.module.css';
import styles from './SearchScreen.module.css';

interface Props {
  sb: number;
  /** The query (kept by the app, so coming back from a result shows the same results). */
  q: string;
  /** Posts that can be found (hidden ones are left out). */
  posts: readonly Post[];
}

/** The keyboard comes up just after the screen does. */
const FOCUS_DELAY_MS = 40;

/** Search: trending topics, then communities and posts matching what's typed. */
export const SearchScreen = memo(function SearchScreen({ sb, q, posts }: Props) {
  const phone = usePhone();
  const actions = useActions();
  const [focus, setFocusState] = useState(false);
  const focusRef = useRef(false);
  const results = useMemo(() => search(q, posts), [q, posts]);
  const blank = !q.trim();

  const setFocus = (f: boolean) => {
    focusRef.current = f;
    setFocusState(f);
  };

  const focusField = useCallback(
    (value: string) => {
      // Open first: replacing another field's keyboard fires that field's onClose.
      phone.openKeyboard({
        value,
        enter: 'search',
        max: 30,
        onChange: actions.setQuery,
        onSubmit: (v) => {
          phone.closeKeyboard();
          return v;
        },
        onClose: () => {
          focusRef.current = false;
          setFocusState(false);
        },
      });
      focusRef.current = true;
      setFocusState(true);
    },
    [phone, actions],
  );

  // A new search brings the keyboard up (not coming back to results from a post).
  const [startBlank] = useState(blank);
  const qRef = useRef(q);
  useEffect(() => {
    qRef.current = q;
  });
  useEffect(() => {
    if (!startBlank) return;
    const t = setTimeout(() => {
      if (phone.isActive('hubbub')) focusField(qRef.current);
    }, FOCUS_DELAY_MS);
    return () => clearTimeout(t);
  }, [phone, focusField, startBlank]);

  useEffect(
    () => () => {
      if (focusRef.current) phone.closeKeyboard();
    },
    [phone],
  );

  const trend = (label: string) => {
    phone.closeKeyboard();
    setFocus(false);
    actions.setQuery(trendingQuery(label));
  };

  const open = (r: SearchResult) => {
    if (r.kind === 'comm') actions.openComm(r.comm);
    else actions.openPost(r.postId);
  };

  return (
    <>
      <div className={styles.head} style={{ paddingTop: sb }}>
        <div className={styles.bar}>
          <div className={shared.btn} onClick={actions.goBack} aria-label="Back">
            <Icon name="arrow_back" size={26} />
          </div>
          <div className={styles.field} onClick={() => focusField(q)} data-testid="hb-search">
            <Icon name="search" size={22} className={styles.icon} />
            <span className={q ? `${styles.q} ${styles.qOn}` : styles.q}>
              {q || (focus ? '' : 'Search Hubbub')}
            </span>
            {focus && <span className={`${shared.caret} ${shared.caretSearch}`} />}
          </div>
        </div>
      </div>
      <div className={styles.scroll}>
        {blank && (
          <>
            <div className={styles.section}>Trending today</div>
            {TRENDING.map((label) => (
              <div key={label} className={styles.trend} onClick={() => trend(label)}>
                <Icon name="trending_up" size={22} className={styles.trendIcon} />
                <span className={styles.trendLabel}>{label}</span>
              </div>
            ))}
          </>
        )}
        {results.map((r) => (
          <div key={r.key} className={styles.result} onClick={() => open(r)}>
            <div
              className={r.kind === 'comm' ? `${styles.pic} ${styles.picComm}` : styles.pic}
              style={{ background: r.bg }}
            >
              {r.e}
            </div>
            <div className={styles.info}>
              <div className={styles.title}>{r.title}</div>
              <div className={styles.sub}>{r.sub}</div>
            </div>
          </div>
        ))}
        {!blank && results.length === 0 && (
          <div className={styles.none}>No results for &quot;{q}&quot; 🔍</div>
        )}
      </div>
    </>
  );
});
