import { memo, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { usePersistentState } from '@/lib/usePersistentState';
import { HEX_POS, HIVE, HIVE_HELP, MAX_TYPED, RANKS, VALID_WORDS } from '../data/hive';
import { foundLabel, judgeGuess, rankIndex, scoreOf } from '../hive';
import { useOverlayBack } from '../hooks';
import { shuffle } from '../match';
import { hiveStore } from '../store';
import { Sheet } from './Sheet';
import anim from '../animations.module.css';
import styles from './LetterHive.module.css';

interface Props {
  sb: number;
  onExit(): void;
}

const VALID = new Set(VALID_WORDS);
const MSG_MS = 1200;

/** Letter Hive: tap letters to make words with the centre letter. Found words are saved. */
export const LetterHive = memo(function LetterHive({ sb, onExit }: Props) {
  const phone = usePhone();
  const timeouts = useTimeouts();
  const [found, setFound] = usePersistentState(hiveStore);
  const [outer, setOuter] = useState<readonly string[]>(HIVE.outer);
  const [typed, setTyped] = useState('');
  /** The message bubble; `n` re-keys it so each message floats up afresh. */
  const [msg, setMsg] = useState<{ text: string; n: number } | null>(null);
  /** Counts shakes; re-keys the word row so every mistake shakes. */
  const [shake, setShake] = useState(0);
  const [showFound, setShowFound] = useState(false);
  const [help, setHelp] = useState(false);
  const msgTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const score = scoreOf(found);
  const ri = rankIndex(score);

  useOverlayBack(() => {
    if (!help) return false;
    setHelp(false);
    return true;
  });

  const say = (text: string, shakeRow: boolean) => {
    timeouts.clear(msgTimer.current);
    setMsg((m) => ({ text, n: (m?.n ?? 0) + 1 }));
    if (shakeRow) setShake((n) => n + 1);
    msgTimer.current = timeouts.set(() => setMsg(null), MSG_MS);
  };

  const tapLetter = (ch: string) => {
    if (typed.length >= MAX_TYPED) return;
    phone.sound('key');
    phone.vibrate(6);
    setTyped(typed + ch);
  };

  const del = () => {
    phone.sound('key');
    setTyped(typed.slice(0, -1));
  };

  const mix = () => {
    phone.sound('whoosh');
    setOuter(shuffle(outer));
  };

  const enter = () => {
    const v = judgeGuess(typed, found, VALID);
    phone.sound(v.sound);
    if (v.add) setFound([...found, v.add]);
    if (v.clear) setTyped('');
    say(v.msg, v.shake);
  };

  const toggleFound = () => {
    phone.sound('tap');
    setShowFound(!showFound);
  };

  const back = () => {
    phone.sound('nav');
    onExit();
  };

  const openHelp = () => {
    phone.sound('tap');
    setHelp(true);
  };
  const closeHelp = () => setHelp(false);

  const hexes = [HIVE.center, ...outer];

  return (
    <>
      <div className={styles.head} style={{ paddingTop: sb }}>
        <div className={styles.bar}>
          <div className={styles.btn} onClick={back} aria-label="Back">
            <Icon name="arrow_back" size={28} />
          </div>
          <div className={styles.title}>Letter Hive</div>
          <div className={styles.btn} onClick={openHelp} aria-label="How to play">
            <Icon name="help" size={26} />
          </div>
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.rankRow}>
          <div className={styles.rank}>{RANKS[ri]}</div>
          <div className={styles.dots}>
            <div className={styles.line} />
            {RANKS.map((r, i) => (
              <div key={r} className={i <= ri ? `${styles.dot} ${styles.dotOn}` : styles.dot} />
            ))}
          </div>
          <div className={styles.score} data-testid="pz-score">
            {score}
          </div>
        </div>
        <div className={styles.found} onClick={toggleFound} data-testid="pz-found">
          {foundLabel(found.length)}
          {showFound && found.length > 0 && (
            <div className={styles.foundList}>
              {found.map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </div>
          )}
        </div>
        <div
          key={shake}
          className={shake ? `${styles.wordRow} ${anim.shake}` : styles.wordRow}
          data-testid="pz-word"
        >
          <div className={styles.word}>
            {[...typed].map((ch, i) => (
              <span key={i} className={ch === HIVE.center ? styles.center : undefined}>
                {ch}
              </span>
            ))}
            <span className={`${styles.caret} ${anim.blink}`} />
          </div>
          {msg && (
            <div key={msg.n} className={`${styles.msg} ${anim.float}`} data-testid="pz-msg">
              {msg.text}
            </div>
          )}
        </div>
        <div className={styles.hive}>
          {hexes.map((ch, i) => {
            const [x, y] = HEX_POS[i] ?? [0, 0];
            return (
              // Keyed by letter, so Shuffle slides each hex to its new spot.
              <div
                key={ch}
                className={i === 0 ? `${styles.hex} ${styles.hexCenter}` : styles.hex}
                style={{ left: x, top: y }}
                onClick={() => tapLetter(ch)}
                data-testid={`pz-hex-${ch}`}
              >
                {ch}
              </div>
            );
          })}
        </div>
        <div className={styles.actions}>
          <div className={styles.pill} onClick={del}>
            Delete
          </div>
          <div className={styles.round} onClick={mix} aria-label="Shuffle">
            <Icon name="sync" size={26} />
          </div>
          <div className={styles.pill} onClick={enter}>
            Enter
          </div>
        </div>
      </div>
      {help && (
        <Sheet
          title="How to play"
          rows={HIVE_HELP.map((label) => ({ label, tap: closeHelp }))}
          onClose={closeHelp}
        />
      )}
    </>
  );
});
