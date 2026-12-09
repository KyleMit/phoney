import { memo, useCallback, useRef, useState } from 'react';
import '@/styles/fonts/zilla-slab.css';
import '@/styles/fonts/libre-franklin.css';
import type { AppProps } from '@/shell/phone/types';
import { useBackHandler } from '@/shell/phone/context';
import { OverlayBackContext } from './hooks';
import type { Game, Tab, View } from './types';
import { Home } from './components/Home';
import { Crossword } from './components/Crossword';
import { MatchUp } from './components/MatchUp';
import { LetterHive } from './components/LetterHive';
import styles from './Puzzles.module.css';

/**
 * Crossword, Mini, Match Up and Letter Hive, in the style of a newspaper
 * puzzles app. Ported from Puzzles.dc.html.
 *
 * The root only navigates (home tabs, which game is open). Each game keeps
 * its own state and overlays and handles Back for them first.
 */
function Puzzles({ phone, sb }: AppProps) {
  const [view, setView] = useState<View>('home');
  const [tab, setTab] = useState<Tab>('games');
  const [nudged, setNudged] = useState<Readonly<Record<string, boolean>>>({});
  const [solved, setSolved] = useState(0);

  // The open game's "close my sheet / win card" handler.
  const overlayBack = useRef<(() => boolean) | null>(null);
  const registerOverlayBack = useCallback((fn: (() => boolean) | null) => {
    overlayBack.current = fn;
  }, []);

  const exit = useCallback(() => {
    phone.closeKeyboard();
    setView('home');
  }, [phone]);

  useBackHandler('puzzles', () => {
    if (overlayBack.current?.()) return true;
    if (view !== 'home') exit();
    else if (tab !== 'games') setTab('games');
    else return false;
    return true;
  });

  const open = useCallback(
    (g: Game) => {
      phone.sound(g === 'match' ? 'whoosh' : 'open');
      setView(g);
    },
    [phone],
  );

  const goTab = useCallback(
    (t: Tab) => {
      phone.sound('tap');
      setTab(t);
    },
    [phone],
  );

  const nudge = useCallback(
    (name: string) => {
      if (nudged[name]) return;
      phone.sound('pop');
      phone.toast(`You nudged ${name} 👋`);
      setNudged((n) => ({ ...n, [name]: true }));
    },
    [phone, nudged],
  );

  const countSolve = useCallback(() => setSolved((n) => n + 1), []);

  return (
    <div className={styles.root}>
      <OverlayBackContext.Provider value={registerOverlayBack}>
        {view === 'home' && (
          <Home
            sb={sb}
            tab={tab}
            onTab={goTab}
            onOpen={open}
            nudged={nudged}
            onNudge={nudge}
            solved={solved}
          />
        )}
        {(view === 'big' || view === 'mini') && (
          <Crossword key={view} id={view} sb={sb} onExit={exit} onSolved={countSolve} />
        )}
        {view === 'match' && <MatchUp sb={sb} onExit={exit} onSolved={countSolve} />}
        {view === 'hive' && <LetterHive sb={sb} onExit={exit} />}
      </OverlayBackContext.Provider>
    </div>
  );
}

export default memo(Puzzles);
