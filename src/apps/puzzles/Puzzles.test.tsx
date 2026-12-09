import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { fakePhone, renderApp } from '@/test/renderApp';
import Puzzles from './index';

type Phone = ReturnType<typeof fakePhone>['phone'];

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const byId = (id: string) => screen.getByTestId(id);
const cell = (r: number, c: number) => byId(`pz-cell-${r}-${c}`);
const letter = (r: number, c: number) => cell(r, c).querySelector('.letter')!;

/** The options of the last openKeyboard call. */
const keyboard = (phone: Phone): KeyboardOptions => phone.openKeyboard.mock.calls.at(-1)![0];

/** Types a word on the crossword keyboard (as a swipe would). */
const type = (phone: Phone, word: string) =>
  act(() => keyboard(phone).onKey!({ type: 'word', word }));

const saved = (key: string) => JSON.parse(localStorage.getItem(`phoney:puzzles.${key}`)!).d;

/** Opens a game from the Games tab; a crossword's keyboard comes up 60ms later. */
function openGame(game: 'big' | 'mini' | 'match' | 'hive') {
  fireEvent.click(byId(`pz-open-${game}`));
  act(() => vi.advanceTimersByTime(60));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Puzzles home', () => {
  it('shows the games, and Back walks the tabs before leaving', () => {
    const { phone, pressBack } = renderApp(Puzzles);
    expect(screen.getByText(/^Good (morning|afternoon|evening)\.$/)).toBeInTheDocument();
    expect(screen.getByText('The Crossword')).toBeInTheDocument();
    expect(screen.getByText('The Mini')).toBeInTheDocument();
    expect(screen.getByText('Match Up')).toBeInTheDocument();

    click('Friends');
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    click('Invite a friend');
    expect(phone.toast).toHaveBeenLastCalledWith('Invite sent 💌');
    tap('Nudge Grandma');
    expect(phone.toast).toHaveBeenLastCalledWith('You nudged Grandma 👋');
    expect(screen.getByLabelText('Nudge Grandma')).toHaveTextContent('Nudged ✓');
    tap('Nudge Grandma');
    expect(phone.toast).toHaveBeenCalledTimes(2);

    click('Me');
    expect(screen.getByText('42')).toBeInTheDocument();
    click('Medals');
    expect(phone.toast).toHaveBeenLastCalledWith('Keep solving to earn more medals! 🏅');

    expect(pressBack('puzzles')).toBe(true);
    expect(screen.getByText('The Crossword')).toBeInTheDocument();
    expect(pressBack('puzzles')).toBe(false);
  });
});

describe('Crossword', () => {
  it('solves The Mini with the crossword keyboard and celebrates', () => {
    const { phone } = renderApp(Puzzles);
    fireEvent.click(byId('pz-open-mini'));
    expect(phone.sound).toHaveBeenLastCalledWith('open');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(60));
    expect(keyboard(phone)).toMatchObject({ variant: 'crossword' });
    expect(byId('pz-clue')).toHaveTextContent('1A Birthday ___ 💌');
    expect(cell(0, 0)).toHaveClass('sel');
    expect(cell(0, 3)).toHaveClass('word');

    act(() => keyboard(phone).onKey!({ type: 'char', ch: 'C' }));
    expect(letter(0, 0)).toHaveTextContent('C');
    expect(cell(0, 1)).toHaveClass('sel');
    // Backspace on an empty square steps back and clears the one before.
    act(() => keyboard(phone).onKey!({ type: 'backspace' }));
    expect(letter(0, 0)).toHaveTextContent('');
    expect(cell(0, 0)).toHaveClass('sel');
    act(() => keyboard(phone).onKey!({ type: 'enter' })); // ignored

    act(() => vi.advanceTimersByTime(3000));
    expect(byId('pz-timer')).toHaveTextContent('0:03');
    type(phone, 'card');
    expect(byId('pz-clue')).toHaveTextContent('5A Play ___ (a place for fun)');
    type(phone, 'area');
    type(phone, 'rear');
    expect(phone.closeKeyboard).not.toHaveBeenCalled();
    type(phone, 'dart');

    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(phone.vibrate).toHaveBeenLastCalledWith(60);
    expect(byId('pz-win')).toHaveTextContent('You solved it!');
    expect(byId('pz-win')).toHaveTextContent('Finished in 0:03. Amazing!');
    expect(saved('crosswords').mini.fill['3,3']).toEqual({ ch: 'T' });

    // The timer stops on a solved grid.
    act(() => vi.advanceTimersByTime(5000));
    expect(byId('pz-timer')).toHaveTextContent('0:03');

    click('Back to puzzles');
    expect(screen.getByText('The Crossword')).toBeInTheDocument();
    click('Me');
    expect(screen.getByText('43')).toBeInTheDocument();
    expect(byId('pz-medals')).toHaveTextContent('🏅');
  });

  it('a wrong fill celebrates too, then Check marks the letters to fix', () => {
    const { phone } = renderApp(Puzzles);
    openGame('big');
    type(phone, 'hello');
    type(phone, 'noble');
    type(phone, 'yells');
    type(phone, 'oxaevn'); // the Down-only squares; X should be E
    expect(byId('pz-win')).toHaveTextContent('You filled it in!');
    expect(phone.closeKeyboard).toHaveBeenCalled();

    click('Check my answers');
    expect(screen.queryByTestId('pz-win')).toBeNull();
    expect(letter(3, 0)).toHaveClass('wrong');
    expect(cell(3, 0).querySelector('.strike')).not.toBeNull();
    expect(letter(1, 0)).not.toHaveClass('wrong');

    // Fix it: tapping a square brings the keyboard back.
    const opens = phone.openKeyboard.mock.calls.length;
    fireEvent.click(cell(3, 0));
    expect(phone.openKeyboard).toHaveBeenCalledTimes(opens + 1);
    act(() => keyboard(phone).onKey!({ type: 'char', ch: 'E' }));
    expect(byId('pz-win')).toHaveTextContent('You solved it!');

    click('Play again');
    expect(phone.sound).toHaveBeenLastCalledWith('open');
    expect(letter(0, 0)).toHaveTextContent('');
    expect(byId('pz-timer')).toHaveTextContent('0:00');
    expect(cell(0, 0)).toHaveClass('sel');
    expect(keyboard(phone)).toMatchObject({ variant: 'crossword' });
  });

  it('Back closes a sheet, then the win card, then leaves the crossword', () => {
    const { phone, pressBack } = renderApp(Puzzles);
    openGame('mini');
    tap('More');
    expect(phone.closeKeyboard).toHaveBeenCalledTimes(1);
    expect(byId('pz-sheet')).toHaveTextContent('Clear puzzle');
    expect(pressBack('puzzles')).toBe(true);
    expect(screen.queryByTestId('pz-sheet')).toBeNull();
    expect(byId('pz-grid')).toBeInTheDocument();

    type(phone, 'cardarearear');
    type(phone, 'darx');
    expect(byId('pz-win')).toBeInTheDocument();
    expect(pressBack('puzzles')).toBe(true);
    expect(screen.queryByTestId('pz-win')).toBeNull();
    expect(byId('pz-grid')).toBeInTheDocument();

    expect(pressBack('puzzles')).toBe(true);
    expect(screen.queryByTestId('pz-grid')).toBeNull();
    expect(screen.getByText('The Mini')).toBeInTheDocument();
    expect(pressBack('puzzles')).toBe(false);
  });

  it('tap, clue bar, clue list, pencil, reveal and clear', () => {
    const { phone } = renderApp(Puzzles);
    openGame('big');

    // Tapping the selected square turns Down; the clue bar follows.
    fireEvent.click(cell(0, 0));
    expect(byId('pz-clue')).toHaveTextContent('1D Bees make it 🍯');
    fireEvent.click(byId('pz-clue'));
    expect(byId('pz-clue')).toHaveTextContent('1A Friendly greeting 👋');
    tap('Next clue');
    expect(byId('pz-clue')).toHaveTextContent('4A Like a knight or a queen 👑');
    tap('Previous clue');
    tap('Previous clue');
    expect(byId('pz-clue')).toHaveTextContent('3D Where cookies bake 🍪');

    tap('Clues');
    expect(byId('pz-sheet')).toHaveTextContent('ACROSS');
    expect(byId('pz-sheet')).toHaveTextContent('DOWN');
    click('Sticker on a jar 🏷️');
    expect(screen.queryByTestId('pz-sheet')).toBeNull();
    expect(byId('pz-clue')).toHaveTextContent('2D Sticker on a jar 🏷️');
    expect(cell(0, 2)).toHaveClass('sel');

    tap('Pencil');
    expect(phone.toast).toHaveBeenLastCalledWith('Pencil on ✏️');
    act(() => keyboard(phone).onKey!({ type: 'char', ch: 'L' }));
    expect(letter(0, 2)).toHaveClass('pencil');
    tap('Pencil');
    expect(phone.toast).toHaveBeenLastCalledWith('Pencil off ✏️');

    // ••• on the keyboard reveals the square.
    act(() => keyboard(phone).onKey!({ type: 'more' }));
    expect(phone.sound).toHaveBeenLastCalledWith('coin');
    expect(letter(1, 2)).toHaveTextContent('A');
    expect(letter(1, 2)).toHaveClass('revealed');

    tap('More');
    click('🔤 Reveal word');
    expect(letter(4, 2)).toHaveTextContent('L');
    expect(saved('crosswords').big.fill['0,2']).toEqual({ ch: 'L', revealed: true });

    tap('More');
    click('🧽 Clear puzzle');
    expect(phone.sound).toHaveBeenLastCalledWith('swipe');
    expect(letter(0, 2)).toHaveTextContent('');
    expect(saved('crosswords').big.fill).toEqual({});

    tap('Puzzle info');
    expect(byId('pz-sheet')).toHaveTextContent('Difficulty: Easy 🌱');
    fireEvent.click(byId('pz-scrim'));
    expect(screen.queryByTestId('pz-sheet')).toBeNull();
  });

  it('settings hide the timer and are saved', () => {
    renderApp(Puzzles);
    openGame('mini');
    act(() => vi.advanceTimersByTime(2000));
    expect(byId('pz-timer')).toHaveTextContent('0:02');
    tap('Settings');
    click('Show timer');
    expect(byId('pz-timer')).toHaveTextContent('');
    expect(saved('settings')).toEqual({ showTimer: false, skipFilled: true });
  });

  it('remembers letters and time, and ignores corrupt saves', () => {
    localStorage.setItem(
      'phoney:puzzles.crosswords',
      JSON.stringify({
        v: 1,
        d: { mini: { fill: { '0,0': { ch: 'C' }, '0,1': { ch: 'A', pencil: true } }, secs: 75 } },
      }),
    );
    const first = renderApp(Puzzles);
    openGame('mini');
    expect(letter(0, 0)).toHaveTextContent('C');
    expect(letter(0, 1)).toHaveClass('pencil');
    expect(cell(0, 2)).toHaveClass('sel'); // first empty square
    expect(byId('pz-timer')).toHaveTextContent('1:15');
    act(() => vi.advanceTimersByTime(1000));
    tap('Back');
    expect(saved('crosswords').mini.secs).toBe(76);
    first.unmount();

    localStorage.setItem(
      'phoney:puzzles.crosswords',
      JSON.stringify({ v: 1, d: { mini: { fill: [], secs: 'x' } } }),
    );
    renderApp(Puzzles);
    openGame('mini');
    expect(letter(0, 0)).toHaveTextContent('');
    expect(byId('pz-timer')).toHaveTextContent('0:00');
  });

  it('a solved crossword stays solved and locked when reopened', () => {
    const rows = ['CARD', 'AREA', 'REAR', 'DART'];
    const fill: Record<string, { ch: string }> = {};
    rows.forEach((row, r) => [...row].forEach((ch, c) => (fill[`${r},${c}`] = { ch })));
    localStorage.setItem(
      'phoney:puzzles.crosswords',
      JSON.stringify({ v: 1, d: { mini: { fill, secs: 42 } } }),
    );
    const { phone } = renderApp(Puzzles);
    openGame('mini');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    expect(byId('pz-timer')).toHaveTextContent('0:42');
    fireEvent.click(cell(1, 1));
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    expect(screen.queryByTestId('pz-win')).toBeNull();
  });

  it('closes its keyboard when the app root leaves it', () => {
    const { phone, unmount } = renderApp(Puzzles);
    openGame('mini');
    expect(phone.openKeyboard).toHaveBeenCalledTimes(1);
    unmount();
    expect(phone.closeKeyboard).toHaveBeenCalled();
  });
});

describe('Match Up', () => {
  const cards = () => screen.getAllByTestId('pz-card');
  const pair = (e: string) => cards().filter((c) => c.dataset.emoji === e);

  it('flips pairs, counts moves and celebrates when all are matched', () => {
    const { phone, pressBack } = renderApp(Puzzles);
    openGame('match');
    expect(phone.sound).toHaveBeenCalledWith('whoosh');
    expect(cards()).toHaveLength(12);
    const emojis = [...new Set(cards().map((c) => c.dataset.emoji!))];
    expect(emojis).toHaveLength(6);

    // A miss turns back over after 900ms.
    const [a] = pair(emojis[0]!);
    const [b] = pair(emojis[1]!);
    fireEvent.click(a!);
    expect(phone.vibrate).toHaveBeenLastCalledWith(8);
    fireEvent.click(b!);
    expect(a).toHaveAttribute('data-state', 'up');
    act(() => vi.advanceTimersByTime(900));
    expect(phone.sound).toHaveBeenLastCalledWith('nav');
    expect(a).toHaveAttribute('data-state', 'down');
    expect(byId('pz-moves')).toHaveTextContent('Moves: 1');

    for (const e of emojis) {
      const [x, y] = pair(e);
      fireEvent.click(x!);
      fireEvent.click(y!);
      act(() => vi.advanceTimersByTime(450));
      expect(phone.sound).toHaveBeenLastCalledWith('coin');
      expect(x).toHaveAttribute('data-state', 'done');
    }
    expect(byId('pz-moves')).toHaveTextContent('Moves: 7');
    expect(screen.queryByTestId('pz-win')).toBeNull();
    act(() => vi.advanceTimersByTime(500));
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(byId('pz-win')).toHaveTextContent('You did it in 7 moves.');

    expect(pressBack('puzzles')).toBe(true);
    expect(screen.queryByTestId('pz-win')).toBeNull();
    expect(pressBack('puzzles')).toBe(true);
    expect(screen.getByText('Match Up')).toBeInTheDocument();
  });

  it('refresh deals a new game and drops a pending flip', () => {
    renderApp(Puzzles);
    openGame('match');
    const e = cards()[0]!.dataset.emoji!;
    const [x, y] = pair(e);
    fireEvent.click(x!);
    fireEvent.click(y!);
    tap('New game');
    act(() => vi.advanceTimersByTime(1000));
    expect(byId('pz-moves')).toHaveTextContent('Moves: 0');
    expect(cards().every((c) => c.dataset.state === 'down')).toBe(true);
  });
});

describe('Letter Hive', () => {
  const hex = (ch: string) => fireEvent.click(byId(`pz-hex-${ch}`));

  it('makes words from the hive and saves them', () => {
    const { phone, pressBack } = renderApp(Puzzles);
    openGame('hive');
    expect(phone.sound).toHaveBeenCalledWith('open');

    hex('P');
    hex('A');
    expect(byId('pz-word')).toHaveTextContent('PA');
    click('Enter');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(byId('pz-msg')).toHaveTextContent('Too short');
    expect(byId('pz-word')).toHaveClass('shake');

    click('Delete');
    hex('L');
    hex('A');
    hex('Y');
    expect(byId('pz-word')).toHaveTextContent('PLAY');
    click('Enter');
    expect(phone.sound).toHaveBeenLastCalledWith('coin');
    expect(byId('pz-msg')).toHaveTextContent('Nice! +4');
    expect(byId('pz-score')).toHaveTextContent('4');
    expect(screen.getByText('Good Start')).toBeInTheDocument();
    expect(saved('hive')).toEqual(['PLAY']);
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.queryByTestId('pz-msg')).toBeNull();

    for (const ch of 'PLAY') hex(ch);
    click('Enter');
    expect(byId('pz-msg')).toHaveTextContent('Already found');
    for (const ch of 'NNN') hex(ch);
    click('Enter');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(byId('pz-msg')).toHaveTextContent('Good try! 🌟');

    fireEvent.click(byId('pz-found'));
    expect(byId('pz-found')).toHaveTextContent('You have found 1 wordPLAY');

    tap('Shuffle');
    expect(phone.sound).toHaveBeenLastCalledWith('whoosh');

    tap('How to play');
    expect(byId('pz-sheet')).toHaveTextContent('Every word needs the yellow letter');
    expect(pressBack('puzzles')).toBe(true);
    expect(screen.queryByTestId('pz-sheet')).toBeNull();
    expect(pressBack('puzzles')).toBe(true);
    expect(screen.getByText('The Crossword')).toBeInTheDocument();

    openGame('hive');
    expect(byId('pz-found')).toHaveTextContent('You have found 1 word');
  });
});
