import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { channelName, type Directory } from '../model';
import { searchQuery, searchResults, type MatchRange } from '../search';
import type { Channel, SentMap } from '../types';
import styles from './SearchTab.module.css';

interface Props {
  sb: number;
  /** Search text (kept by the app, so it survives tab switches). */
  q: string;
  setQ(q: string): void;
  dir: Directory;
  sent: SentMap;
  recent: readonly string[];
  onOpen(id: string): void;
  onMessage(id: string, msg: string): void;
}

function MatchedText({ text, range }: { text: string; range?: MatchRange }) {
  if (!range) return text;
  const [start, end] = range;
  return (
    <>
      {text.slice(0, start)}
      <span className={styles.match}>{text.slice(start, end)}</span>
      {text.slice(end)}
    </>
  );
}

function BrowsePlaces({ dir, recent, onOpen }: Pick<Props, 'dir' | 'recent' | 'onOpen'>) {
  return (
    <>
      <h2 className={styles.section}>Recent</h2>
      <div className={styles.recent}>
        {recent.map((id) => {
          const ch = dir.byId[id];
          if (!ch) return null;
          return (
            <button
              type="button"
              key={id}
              className={styles.place}
              style={{ backgroundColor: ch.bg }}
              onClick={() => onOpen(id)}
            >
              <span className={styles.placeEmoji} aria-hidden="true">
                {ch.e}
              </span>
              <span className={styles.placeName}>{channelName(ch)}</span>
            </button>
          );
        })}
      </div>
      <h2 className={styles.section}>Friends</h2>
      <div className={styles.friends}>
        {dir.dms.map((id) => {
          const ch = dir.byId[id]!;
          return (
            <button
              type="button"
              key={id}
              className={styles.friend}
              style={{ backgroundColor: ch.bg }}
              aria-label={channelName(ch)}
              onClick={() => onOpen(id)}
            >
              <span aria-hidden="true">{ch.e}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Suggestions({ dir, onChoose }: { dir: Directory; onChoose(ch: Channel): void }) {
  const suggestions = ['dm-bear', 'dm-bunny', 'dm-fox'];
  return (
    <>
      <div className={styles.empty}>
        <span className={styles.emptyEmoji} aria-hidden="true">
          🙈
        </span>
        Nothing here
      </div>
      <div className={styles.suggestions}>
        {suggestions.map((id) => {
          const ch = dir.byId[id];
          if (!ch) return null;
          return (
            <button
              type="button"
              key={id}
              className={styles.suggestion}
              style={{ backgroundColor: ch.bg }}
              onClick={() => onChoose(ch)}
            >
              <span aria-hidden="true">{ch.e}</span>
              {channelName(ch)}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Search keeps the picture browser and results below a fixed keyboard field. */
export const SearchTab = memo(function SearchTab({
  sb,
  q,
  setQ,
  dir,
  sent,
  recent,
  onOpen,
  onMessage,
}: Props) {
  const phone = usePhone();
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLButtonElement>(null);
  const [focus, setFocus] = useState(false);
  const term = searchQuery(q);
  const results = useMemo(() => searchResults(q, dir, sent), [q, dir, sent]);
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [term]);

  const startSearch = (value: string) => {
    // Replacing another field's keyboard fires that field's onClose first.
    phone.openKeyboard({
      value,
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

  const clear = () => {
    setQ('');
    input.current?.focus();
    if (focus) phone.setKbValue('');
    else startSearch('');
  };

  return (
    <>
      <header className={styles.head} style={{ paddingTop: sb }}>
        <div className={styles.bar}>
          <div className={styles.field}>
            <button
              type="button"
              ref={input}
              className={styles.input}
              onClick={() => startSearch(q)}
              aria-label={q ? `Search toybox: ${q}` : 'Search toybox'}
              data-testid="crew-search"
            >
              <Icon name="search" size={26} className={styles.searchIcon} />
              <span className={q ? styles.queryOn : styles.query}>
                {q || (focus ? '' : 'Search toybox')}
              </span>
              {focus && <span className={styles.caret} aria-hidden="true" />}
            </button>
            {q && (
              <button
                type="button"
                className={styles.clear}
                onClick={clear}
                aria-label="Clear search"
              >
                <span className={styles.clearCircle}>
                  <Icon name="close" size={24} />
                </span>
              </button>
            )}
          </div>
        </div>
      </header>
      <div ref={scroller} className={styles.body}>
        {!term ? (
          <BrowsePlaces dir={dir} recent={recent} onOpen={onOpen} />
        ) : results.length > 0 ? (
          results.map((r) => (
            <button
              type="button"
              key={r.key}
              className={styles.result}
              onClick={() => (r.msg === undefined ? onOpen(r.chan) : onMessage(r.chan, r.msg))}
            >
              <span className={styles.avatar} style={{ backgroundColor: r.bg }} aria-hidden="true">
                {r.e}
              </span>
              <span className={styles.resultText}>
                <span className={styles.title}>
                  <MatchedText text={r.title} range={r.titleMatch} />
                </span>
                <span className={styles.sub}>
                  <MatchedText text={r.sub} range={r.subMatch} />
                </span>
              </span>
            </button>
          ))
        ) : (
          <Suggestions
            dir={dir}
            onChoose={(ch) => {
              const name = channelName(ch);
              setQ(name);
              if (focus) phone.setKbValue(name);
            }}
          />
        )}
      </div>
    </>
  );
});
