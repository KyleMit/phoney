import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useToast } from './useToast';

afterEach(() => vi.useRealTimers());

it('keeps the toast mounted for its exit after it expires', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useToast(200));
  act(() => result.current.show('Hello'));
  act(() => vi.advanceTimersByTime(199));
  expect(result.current.toast).toMatchObject({ text: 'Hello', leaving: false });

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.toast).toMatchObject({ text: 'Hello', leaving: true });
  act(() => vi.advanceTimersByTime(219));
  expect(result.current.toast).not.toBeNull();
  act(() => vi.advanceTimersByTime(1));
  expect(result.current.toast).toBeNull();
});

it('replaces an exiting toast and gives same-tick messages unique keys', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useToast(250));
  act(() => result.current.show('First'));
  const first = result.current.toast;
  act(() => vi.advanceTimersByTime(250));
  expect(result.current.toast?.leaving).toBe(true);

  act(() => result.current.show('Second'));
  const second = result.current.toast;
  act(() => result.current.show('Third'));
  const third = result.current.toast;
  expect(new Set([first?.key, second?.key, third?.key]).size).toBe(3);
  act(() => vi.advanceTimersByTime(220));
  expect(result.current.toast).toBe(third);
  expect(third).toMatchObject({ text: 'Third', leaving: false });
  act(() => vi.advanceTimersByTime(30));
  expect(result.current.toast).toMatchObject({ text: 'Third', leaving: true });
});
