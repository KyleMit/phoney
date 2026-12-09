import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { renderApp } from '@/test/renderApp';
import * as model from './model';
import Chatter from './index';

// Every text bubble calls isBig() when it renders: a cheap render counter.
vi.mock('./model', async (importOriginal) => {
  const m = await importOriginal<typeof import('./model')>();
  return { ...m, isBig: vi.fn(m.isBig) };
});

describe('Chatter re-renders', () => {
  it('typing into the composer does not re-render the conversation', () => {
    const { phone } = renderApp(Chatter);
    fireEvent.click(screen.getByTestId('chat-row-mom'));
    fireEvent.click(screen.getByTestId('composer-field'));
    const kb: KeyboardOptions = phone.openKeyboard.mock.lastCall![0];
    const renders = vi.mocked(model.isBig).mock.calls.length;
    expect(renders).toBeGreaterThan(0);

    act(() => kb.onChange?.('H'));
    act(() => kb.onChange?.('Hi'));
    expect(screen.getByText('Hi')).toBeInTheDocument();
    expect(vi.mocked(model.isBig).mock.calls.length).toBe(renders);

    // Sending adds one bubble: only the new row renders.
    act(() => void kb.onSubmit?.('Hi'));
    expect(vi.mocked(model.isBig).mock.calls.length).toBe(renders + 1);
  });
});
