import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { usePhone } from '../phone/context';
import { clipToRect, type PhoneRect } from '../layers/placement';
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
  origin: PhoneRect;
  closing: boolean;
  /** Bottom inset in px (nav bar + keyboard when open). */
  bottom: number;
  keyboardOpen: boolean;
  onClose(): void;
  onExited(seq: number): void;
}

const VOICE_MS = 1900;
// In case the CSS opacity transition is skipped or interrupted.
const EXIT_FALLBACK_MS = 580;

/**
 * "Search for anything": a typed word becomes one big picture.
 * The shell re-keys this component per request, so the request only seeds
 * initial state; the mount effect performs its side effects.
 */
export function SearchScreen({
  request,
  origin,
  closing,
  bottom,
  keyboardOpen,
  onClose,
  onExited,
}: Props) {
  const { openKeyboard: openHostKeyboard, closeKeyboard, setKbValue, sound } = usePhone();
  const [text, setText] = useState(request.kind === 'word' ? (request.word ?? '') : '');
  const [focus, setFocus] = useState(request.kind === 'type');
  const [listening, setListening] = useState(request.kind === 'voice');
  const [heroN, setHeroN] = useState(request.kind === 'word' ? 1 : 0);
  const [expanded, setExpanded] = useState(false);
  const keyboardOwner = useRef<object | null>(null);
  const voiceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useLayoutEffect(() => {
    if (closing) return;
    // Let the initial clip paint before changing the transition's destination.
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setExpanded(true));
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, [closing]);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => onExited(request.seq), EXIT_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [closing, onExited, request.seq]);

  const openKeyboard = (value: string) => {
    const owner = {};
    keyboardOwner.current = owner;
    openHostKeyboard({
      value,
      enter: 'search',
      max: 40,
      onChange: setText,
      onSubmit: (v) => {
        closeKeyboard();
        sound('pop');
        return v;
      },
      onClose: () => {
        if (keyboardOwner.current !== owner) return;
        keyboardOwner.current = null;
        setFocus(false);
      },
    });
  };

  const showWord = (word: string) => {
    setListening(false);
    setText(word);
    setHeroN((n) => n + 1);
  };

  const startListening = () => {
    sound('pop');
    closeKeyboard();
    clearTimeout(voiceTimer.current);
    voiceTimer.current = setTimeout(() => {
      showWord(pick(PICS).word);
      sound('success');
    }, VOICE_MS);
  };

  const focusField = (value: string) => {
    clearTimeout(voiceTimer.current);
    setListening(false);
    setFocus(true);
    openKeyboard(value);
  };

  const voice = () => {
    setListening(true);
    setText('');
    startListening();
  };

  const startRequest = useEffectEvent(() => {
    if (request.kind === 'type') openKeyboard('');
    else if (request.kind === 'voice') startListening();
  });

  // The request is keyed by the shell, so viewport or service changes do not restart it.
  useEffect(() => {
    if (!closing) startRequest();
  }, [closing]);

  const stopInputs = useCallback(() => {
    clearTimeout(voiceTimer.current);
    if (!keyboardOwner.current) return;
    keyboardOwner.current = null;
    closeKeyboard();
  }, [closeKeyboard]);

  useLayoutEffect(() => {
    if (closing) stopInputs();
  }, [closing, stopInputs]);
  useLayoutEffect(() => stopInputs, [stopInputs]);

  const searchFor = (word: string) => {
    closeKeyboard();
    sound('pop');
    showWord(word);
  };

  const clear = () => {
    setText('');
    setHeroN(0);
    setKbValue('');
    if (!keyboardOwner.current) focusField('');
  };

  const hit = listening ? null : findPic(text);
  // The hero is re-keyed on every tap, so its animation restarts each time.
  const heroClass = heroN === 0 ? styles.heroPop : styles.heroJump;

  const screenClass = [styles.screen, closing ? styles.closing : expanded ? styles.expanded : null]
    .filter(Boolean)
    .join(' ');
  const screenStyle = { bottom, '--search-pill-clip': clipToRect(origin, 27) } as CSSProperties;

  return (
    <div
      className={screenClass}
      style={screenStyle}
      data-testid="search"
      inert={closing}
      aria-hidden={closing}
      onTransitionEnd={(event) => {
        if (closing && event.target === event.currentTarget && event.propertyName === 'opacity') {
          onExited(request.seq);
        }
      }}
    >
      <div className={styles.content}>
        <div className={styles.bar}>
          <button type="button" className={styles.btn} onClick={onClose} aria-label="Close search">
            <Icon name="arrow_back" size={26} />
          </button>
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
                  sound('boing');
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
    </div>
  );
}
