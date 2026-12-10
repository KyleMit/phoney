import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useLockScreen } from './useLockScreen';

it('keeps the new lock when a previous exit timer finishes as the phone becomes visible', () => {
  vi.useFakeTimers();
  const start = new Date('2026-12-09T10:00:00Z');
  vi.setSystemTime(start);
  let visibility: DocumentVisibilityState = 'visible';
  const state = vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  const { result, unmount } = renderHook(() => useLockScreen(true));

  try {
    act(() => result.current.unlock());
    expect(result.current.leaving).toBe(true);
    act(() => {
      visibility = 'hidden';
      document.dispatchEvent(new Event('visibilitychange'));
      vi.setSystemTime(start.getTime() + 30_000);
      visibility = 'visible';
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(300);
    });

    expect(result.current.locked).toBe(true);
    expect(result.current.leaving).toBe(false);
  } finally {
    unmount();
    state.mockRestore();
    vi.useRealTimers();
  }
});
