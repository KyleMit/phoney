import { useNow } from '@/lib/useNow';
import { longDate } from '../home';
import type { CrosswordSettings, Dir, Puzzle, Word } from '../types';
import { Sheet, type SheetRow } from './Sheet';

export type CwSheet = 'clues' | 'info' | 'settings' | 'more';

interface Props {
  sheet: CwSheet;
  puzzle: Puzzle;
  /** The clue the cursor is on (highlighted in the list). */
  word: Word | undefined;
  settings: CrosswordSettings;
  onClose(): void;
  onPick(w: Word): void;
  onToggle(setting: keyof CrosswordSettings): void;
  onReveal(what: 'square' | 'word'): void;
  onCheck(): void;
  onClear(): void;
}

const DIRS: readonly [Dir, string][] = [
  ['A', 'ACROSS'],
  ['D', 'DOWN'],
];

/** The crossword's sheets: clue list, puzzle info, settings, and ⋮ (reveal / check / clear). */
export function CrosswordSheet(p: Props) {
  const now = useNow();
  let title: string | undefined;
  let rows: SheetRow[];
  switch (p.sheet) {
    case 'clues':
      title = 'Clues';
      rows = DIRS.flatMap(([dir, head]): SheetRow[] => [
        { head },
        ...p.puzzle.words
          .filter((w) => w.dir === dir)
          .map((w) => ({
            num: String(w.num),
            label: w.clue,
            selected: w === p.word,
            tap: () => p.onPick(w),
          })),
      ]);
      break;
    case 'info':
      title = p.puzzle.title;
      rows = [longDate(now), 'Difficulty: Easy 🌱', 'Tip: tap a clue to switch direction'].map(
        (label) => ({ label, tap: p.onClose }),
      );
      break;
    case 'settings':
      title = 'Settings';
      rows = [
        { label: 'Show timer', toggle: p.settings.showTimer, tap: () => p.onToggle('showTimer') },
        {
          label: 'Skip filled squares',
          toggle: p.settings.skipFilled,
          tap: () => p.onToggle('skipFilled'),
        },
      ];
      break;
    case 'more':
      rows = [
        { label: '💡 Reveal square', tap: () => p.onReveal('square') },
        { label: '🔤 Reveal word', tap: () => p.onReveal('word') },
        { label: '✅ Check puzzle', tap: p.onCheck },
        { label: '🧽 Clear puzzle', tap: p.onClear },
      ];
      break;
  }
  return <Sheet title={title} rows={rows} onClose={p.onClose} />;
}
