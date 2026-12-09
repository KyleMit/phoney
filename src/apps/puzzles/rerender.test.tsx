import { createElement, memo, type FunctionComponent } from 'react';
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { renderApp } from '@/test/renderApp';
import type { CellProps } from './components/CrosswordCell';
import Puzzles from './index';

const renders = vi.hoisted(() => ({ cells: 0 }));

// Wraps the real grid square in an identical memo that counts its renders.
vi.mock('./components/CrosswordCell', async (importOriginal) => {
  const m = await importOriginal<typeof import('./components/CrosswordCell')>();
  const Inner = (m.Cell as unknown as { type: FunctionComponent<CellProps> }).type;
  const Cell = memo(function CountedCell(p: CellProps) {
    renders.cells++;
    return createElement(Inner, p);
  });
  return { ...m, Cell };
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Crossword re-renders', () => {
  it('typing re-renders only the squares that changed; the timer re-renders none', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Puzzles);
    fireEvent.click(screen.getByTestId('pz-open-big'));
    act(() => vi.advanceTimersByTime(60));
    const kb: KeyboardOptions = phone.openKeyboard.mock.lastCall![0];
    expect(renders.cells).toBe(25);

    // H: the typed square and the next one (the cursor moved).
    renders.cells = 0;
    act(() => kb.onKey!({ type: 'char', ch: 'H' }));
    expect(renders.cells).toBe(2);

    // E: also the previous square, whose pop ends.
    renders.cells = 0;
    act(() => kb.onKey!({ type: 'char', ch: 'E' }));
    expect(renders.cells).toBe(3);

    renders.cells = 0;
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByTestId('pz-timer')).toHaveTextContent('0:03');
    expect(renders.cells).toBe(0);
  });
});
