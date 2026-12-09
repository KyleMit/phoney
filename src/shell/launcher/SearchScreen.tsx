import { useCallback, useEffect, useRef, useState } from 'react';
import { usePhone } from '../phone/context';
import { Icon } from '../Icon';
import { pick } from '@/lib/random';
import { CATEGORY_BG, PICS, TRY_WORDS, findPic, picFor, relatedPics } from './searchData';
import styles from './SearchScreen.module.css';

export interface SearchRequest {
  kind: 'type' | 'voice' | 'word';
  word?: string;
  seq: number;
}

interface Props {
  request: SearchRequest;
  /** Bottom inset in px (nav bar + keyboard when open). */
  bottom: number;
  keyboardOpen: boolean;
  onClose(): void;
}

const VOICE_MS = 1900;

/**
 * "Search for anything": a typed word becomes one big picture.
 * The shell re-keys this component per request, so the request only seeds
 * initial state; the mount effect performs its side effects.
 */
export function SearchScreen({ request, bottom, keyboardOpen, onClose }: Props) {
  const phone = usePhone();
  const [initial] = useState(request);
  const [text, setText] = useState(initial.kind === 'word' ? (initial.word ?? '') : '');
  const [focus, setFocus] = useState(initial.kind === 'type');
  const [listening, setListening] = useState(initial.kind === 'voice');
  const [heroN, setHeroN] = useState(initial.kind === 'word' ? 1 : 0);
  const focusRef = useRef(focus);
  const voiceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const setFocused = (f: boolean) => {
    focusRef.current = f;
    setFocus(f);
  };

  const openKeyboard = useCallback(
    (value: string) => {
      phone.openKeyboard({
        value,
        enter: 'search',
        max: 40,
        onChange: setText,
        onSubmit: (v) => {
          phone.closeKeyboard();
          phone.sound('pop');
          return v;
        },
        onClose: () => {
          focusRef.current = false;
          setFocus(false);
        },
      });
    },
    [phone],
  );

  const showWord = useCallback((word: string) => {
    setListening(false);
    setText(word);
    setHeroN((n) => n + 1);
  }, []);

  const startListening = useCallback(() => {
    phone.sound('pop');
    phone.closeKeyboard();
    clearTimeout(voiceTimer.current);
    voiceTimer.current = setTimeout(() => {
      showWord(pick(PICS).word);
      phone.sound('success');
    }, VOICE_MS);
  }, [phone, showWord]);

  const focusField = (value: string) => {
    setListening(false);
    setFocused(true);
    openKeyboard(value);
  };

  const voice = () => {
    setListening(true);
    setText('');
    startListening();
  };

  // Side effects of the launcher's request (type / voice); a word needs none.
  useEffect(() => {
    if (initial.kind === 'type') openKeyboard('');
    else if (initial.kind === 'voice') startListening();
  }, [initial, openKeyboard, startListening]);

  useEffect(
    () => () => {
      clearTimeout(voiceTimer.current);
      if (focusRef.current) phone.closeKeyboard();
    },
    [phone],
  );

  const searchFor = (word: string) => {
    phone.closeKeyboard();
    phone.sound('pop');
    showWord(word);
  };

  const clear = () => {
    setText('');
    setHeroN(0);
    phone.setKbValue('');
    if (!focusRef.current) focusField('');
  };

  const hit = listening ? null : findPic(text);
  // The hero is re-keyed on every tap, so its animation restarts each time.
  const heroClass = heroN === 0 ? styles.heroPop : styles.heroJump;

  return (
    <div className={styles.screen} style={{ bottom }} data-testid="search">
      <div className={styles.bar}>
        <div className={styles.btn} onClick={onClose}>
          <Icon name="arrow_back" size={26} />
        </div>
        <div className={styles.field} onClick={() => focusField(text)}>
          <span className={styles.text}>{text}</span>
          {focus && keyboardOpen && <span className={styles.caret} />}
          {!text && !listening && <span className={styles.placeholder}>Search for anything</span>}
        </div>
        {text && (
          <div className={styles.btn} onClick={clear}>
            <Icon name="close" size={24} />
          </div>
        )}
        <div className={`${styles.btn} ${styles.mic}`} onClick={voice}>
          <Icon name="mic" size={26} fill />
        </div>
      </div>
      <div className={styles.body}>
        {listening && (
          <div className={styles.listening}>
            <div className={styles.micRing}>
              <div className={styles.micDot}>
                <Icon name="mic" size={52} fill />
              </div>
            </div>
            <div>Listening…</div>
          </div>
        )}
        {!listening && !text.trim() && (
          <>
            <div className={styles.hint}>Try searching</div>
            <div className={styles.tryGrid}>
              {TRY_WORDS.map((w) => {
                const p = picFor(w);
                return (
                  <div
                    key={w}
                    className={styles.try}
                    style={{ background: CATEGORY_BG[p.cat] }}
                    onClick={() => searchFor(w)}
                  >
                    <span className={styles.tryEmoji}>{p.emoji}</span>
                    <span>{w}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {hit && (
          <>
            <div
              className={styles.hero}
              style={{ background: CATEGORY_BG[hit.cat] }}
              onClick={() => {
                phone.sound('boing');
                setHeroN((n) => n + 1);
              }}
            >
              <div key={heroN} className={`${styles.heroEmoji} ${heroClass}`}>
                {hit.emoji}
              </div>
              <div className={styles.heroWord}>{hit.word}</div>
            </div>
            <div className={styles.moreTitle}>More like this</div>
            <div className={styles.relatedGrid}>
              {relatedPics(hit).map((r) => (
                <div key={r.word} className={styles.related} onClick={() => searchFor(r.word)}>
                  <span className={styles.relatedEmoji}>{r.emoji}</span>
                  <span className={styles.relatedWord}>{r.word}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
