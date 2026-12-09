import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { KeyAction } from '@/shell/phone/types';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { fmtDuration } from '@/lib/time';
import { usePersistentState } from '@/lib/usePersistentState';
import {
  PUZZLES,
  applyEdit,
  checkPuzzle,
  clearFill,
  completion,
  currentWord,
  editForKey,
  flipDir,
  isBlack,
  isSolved,
  selectWord,
  startSession,
  stepClue,
  tapCell,
  type CwEdit,
  type CwSession,
} from '../crossword';
import { burst } from '../confetti';
import { CONFETTI_COUNT } from '../data/confetti';
import { useOverlayBack, useStableCallback } from '../hooks';
import { loadCrossword, saveCrossword, settingsStore } from '../store';
import type { ConfettiPiece, CrosswordSettings, PuzzleId, WinCard, Word } from '../types';
import { ClueBar, CrosswordGrid, Timer } from './CrosswordParts';
import { CrosswordSheet, type CwSheet } from './CrosswordSheet';
import { WinOverlay } from './WinOverlay';
import styles from './Crossword.module.css';

interface Props {
  id: PuzzleId;
  sb: number;
  /** Back to the Games tab (closes the keyboard). */
  onExit(): void;
  /** A finished grid (counts on the Me tab). */
  onSolved(): void;
}

interface CwWin {
  kind: 'solved' | 'filled';
  secs: number;
  confetti: ConfettiPiece[];
}

function winCard(w: CwWin): WinCard {
  return w.kind === 'solved'
    ? {
        e: '🎉',
        title: 'You solved it!',
        sub: `Finished in ${fmtDuration(w.secs)}. Amazing!`,
        primary: 'Back to puzzles',
        secondary: 'Play again',
      }
    : {
        e: '🌟',
        title: 'You filled it in!',
        sub: 'Great job! Want to see which letters to fix?',
        primary: 'Check my answers',
        secondary: 'Back to puzzles',
      };
}

/**
 * A crossword: grid, clue bar, tools and sheets. Letters come from the
 * pretend keyboard's crossword variant. Progress and solve time are saved.
 */
export const Crossword = memo(function Crossword({ id, sb, onExit, onSolved }: Props) {
  const phone = usePhone();
  const visible = useAppVisible();
  const p = PUZZLES[id];
  const [settings, setSettings] = usePersistentState(settingsStore);
  const [saved] = useState(() => loadCrossword(id));
  const [s, setS] = useState(() => startSession(p, saved.fill));
  const [sheet, setSheet] = useState<CwSheet | null>(null);
  const [win, setWin] = useState<CwWin | null>(null);
  const [timer, setTimer] = useState({ key: 0, start: saved.secs });
  /** The session as of the last change (handlers read this, so back-to-back keys never see stale state). */
  const sRef = useRef(s);
  const secsRef = useRef(saved.secs);
  const kbOpen = useRef(false);
  const solved = isSolved(p, s.fill);
  const skip = settings.skipFilled;

  const celebrate = (kind: CwWin['kind']) => {
    phone.closeKeyboard();
    phone.sound('success');
    phone.vibrate(60);
    onSolved();
    setWin({ kind, secs: secsRef.current, confetti: burst(CONFETTI_COUNT) });
  };

  const commit = (next: CwSession) => {
    const prev = sRef.current;
    if (next === prev) return;
    sRef.current = next;
    setS(next);
    const done = completion(p, prev.fill, next.fill);
    if (done) celebrate(done);
  };

  const edit = (e: CwEdit) => {
    const prev = sRef.current;
    const next = applyEdit(p, prev, e, skip);
    if (e.type === 'reveal' && next !== prev) phone.sound('coin');
    commit(next);
  };

  const onKey = useStableCallback((a: KeyAction) => {
    const e = editForKey(a);
    if (e) edit(e);
  });

  /** Brings up the crossword keyboard (not on a solved grid: it's locked until cleared). */
  const openKb = useStableCallback(() => {
    if (isSolved(p, sRef.current.fill)) return;
    // Open first: replacing our own earlier keyboard fires its onClose.
    phone.openKeyboard({
      variant: 'crossword',
      onKey,
      onClose: () => {
        kbOpen.current = false;
      },
    });
    kbOpen.current = true;
  });

  // The keyboard comes up just after the screen (unless Puzzles was left meanwhile),
  // and goes away with it.
  useEffect(() => {
    const t = setTimeout(() => {
      if (phone.isActive('puzzles')) openKb();
    }, 60);
    return () => {
      clearTimeout(t);
      if (kbOpen.current) phone.closeKeyboard();
    };
  }, [phone, openKb]);

  // Save on every change of letters, when the app is hidden, and on leaving.
  const save = useStableCallback(() =>
    saveCrossword(id, { fill: sRef.current.fill, secs: secsRef.current }),
  );
  useEffect(() => {
    save();
  }, [s.fill, save]);
  useEffect(() => {
    if (!visible) save();
  }, [visible, save]);
  useEffect(() => save, [save]);

  const onTick = useCallback((secs: number) => {
    secsRef.current = secs;
  }, []);
  const restartTimer = () => {
    secsRef.current = 0;
    setTimer((t) => ({ key: t.key + 1, start: 0 }));
  };

  /* ---------- grid and clue bar ---------- */

  const tap = useStableCallback((r: number, c: number) => {
    if (isBlack(p, { r, c })) return;
    phone.sound('tap');
    commit(tapCell(p, sRef.current, { r, c }));
    openKb();
  });

  const stepTo = (d: 1 | -1) => {
    phone.sound('tap');
    commit(stepClue(p, sRef.current, d, skip));
  };

  const flip = () => {
    const next = flipDir(p, sRef.current);
    if (next !== sRef.current) {
      phone.sound('tap');
      commit(next);
    }
    openKb();
  };

  /* ---------- tools and sheets ---------- */

  const openSheet = (which: CwSheet) => {
    phone.sound('tap');
    phone.closeKeyboard();
    setSheet(which);
  };

  const togglePencil = () => {
    const cur = sRef.current;
    phone.sound('toggle');
    phone.toast(cur.pencil ? 'Pencil off ✏️' : 'Pencil on ✏️');
    commit({ ...cur, pencil: !cur.pencil });
  };

  const tools: { icon: IconName; label: string; on: boolean; tap(): void }[] = [
    {
      icon: 'format_list_bulleted',
      label: 'Clues',
      on: sheet === 'clues',
      tap: () => openSheet('clues'),
    },
    { icon: 'info', label: 'Puzzle info', on: false, tap: () => openSheet('info') },
    { icon: 'edit', label: 'Pencil', on: s.pencil, tap: togglePencil },
    { icon: 'settings', label: 'Settings', on: false, tap: () => openSheet('settings') },
    { icon: 'more_vert', label: 'More', on: false, tap: () => openSheet('more') },
  ];

  const closeSheet = () => setSheet(null);

  const pickWord = (w: Word) => {
    phone.sound('tap');
    setSheet(null);
    commit(selectWord(sRef.current, w));
    openKb();
  };

  const toggleSetting = (k: keyof CrosswordSettings) => {
    phone.sound('toggle');
    setSettings((st) => ({ ...st, [k]: !st[k] }));
  };

  const revealFromSheet = (what: 'square' | 'word') => {
    setSheet(null);
    edit({ type: 'reveal', what });
  };

  const check = () => {
    phone.sound('tap');
    setSheet(null);
    commit(checkPuzzle(sRef.current));
  };

  const clear = () => {
    phone.sound('swipe');
    setSheet(null);
    commit(clearFill(sRef.current));
    restartTimer();
    openKb();
  };

  /* ---------- win card ---------- */

  const winPrimary = () => {
    setWin(null);
    if (win?.kind === 'filled') {
      commit(checkPuzzle(sRef.current));
      phone.sound('tap');
    } else {
      onExit();
    }
  };

  const winSecondary = () => {
    setWin(null);
    if (win?.kind === 'solved') {
      phone.sound('open');
      commit(startSession(p, {}));
      restartTimer();
      openKb();
    } else {
      onExit();
    }
  };

  useOverlayBack(() => {
    if (win) setWin(null);
    else if (sheet) setSheet(null);
    else return false;
    return true;
  });

  const back = () => {
    phone.sound('nav');
    onExit();
  };

  /* ---------- render ---------- */

  const word = currentWord(p, s) ?? p.words[0];

  return (
    <>
      <div className={styles.head} style={{ paddingTop: sb }}>
        <div className={styles.bar}>
          <div className={styles.back} onClick={back} aria-label="Back">
            <Icon name="arrow_back" size={28} />
          </div>
          <Timer
            key={timer.key}
            start={timer.start}
            running={visible && !solved}
            show={settings.showTimer}
            onTick={onTick}
          />
          {tools.map((t) => (
            <div
              key={t.icon}
              className={t.on ? `${styles.tool} ${styles.toolOn}` : styles.tool}
              onClick={t.tap}
              aria-label={t.label}
            >
              <Icon name={t.icon} size={28} fill />
            </div>
          ))}
        </div>
      </div>
      <CrosswordGrid puzzle={p} s={s} word={word} solved={solved} onTap={tap} />
      {word && <ClueBar word={word} onStep={stepTo} onFlip={flip} />}
      {sheet && (
        <CrosswordSheet
          sheet={sheet}
          puzzle={p}
          word={word}
          settings={settings}
          onClose={closeSheet}
          onPick={pickWord}
          onToggle={toggleSetting}
          onReveal={revealFromSheet}
          onCheck={check}
          onClear={clear}
        />
      )}
      {win && (
        <WinOverlay
          card={winCard(win)}
          confetti={win.confetti}
          onPrimary={winPrimary}
          onSecondary={winSecondary}
        />
      )}
    </>
  );
});
