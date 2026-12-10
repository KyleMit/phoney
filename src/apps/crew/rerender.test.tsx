import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { renderApp } from '@/test/renderApp';
import * as model from './model';
import Crew from './index';

// Cheap render counters: every message row calls reactionChips() when it
// renders, and the channel screen calls channelMeta() once per render.
vi.mock('./model', async (importOriginal) => {
  const m = await importOriginal<typeof import('./model')>();
  return { ...m, reactionChips: vi.fn(m.reactionChips), channelMeta: vi.fn(m.channelMeta) };
});

const rowRenders = () => vi.mocked(model.reactionChips).mock.calls.length;
const channelRenders = () => vi.mocked(model.channelMeta).mock.calls.length;

describe('Crew re-renders', () => {
  it('typing re-renders only the composer; a send or a reaction only its row', () => {
    const { phone } = renderApp(Crew);
    fireEvent.click(screen.getByText('general'));
    fireEvent.click(screen.getByTestId('crew-composer'));
    const kb: KeyboardOptions = phone.openKeyboard.mock.lastCall![0];
    const rows = rowRenders();
    const channel = channelRenders();
    expect(rows).toBeGreaterThan(0);

    act(() => kb.onChange?.('H'));
    act(() => kb.onChange?.('Hi'));
    expect(screen.getByTestId('crew-composer')).toHaveTextContent('Hi');
    expect(rowRenders()).toBe(rows);
    expect(channelRenders()).toBe(channel);

    // Sending adds one message: only the new row renders.
    act(() => void kb.onSubmit?.('Hi'));
    expect(rowRenders()).toBe(rows + 1);

    // Reacting re-renders just the message reacted to.
    const before = rowRenders();
    const row = screen.getByText('Hi').closest<HTMLElement>('[data-testid="crew-msg"]')!;
    fireEvent.click(within(row).getByLabelText('Add reaction'));
    expect(rowRenders()).toBe(before);
    fireEvent.click(within(screen.getByTestId('crew-sheet')).getByRole('button', { name: /❤️/ }));
    expect(rowRenders()).toBe(before + 1); // Only the reacting message updates.
  });
});
