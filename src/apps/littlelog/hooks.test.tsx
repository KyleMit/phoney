import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppVisibleContext } from '@/shell/phone/context';
import { useBurst, useTimerNow } from './hooks';

const T0 = new Date(2026, 11, 9, 10, 0, 0).getTime();

beforeEach(() => {
  vi.useFakeTimers({ now: T0 });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('useTimerNow', () => {
  let visible = true;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AppVisibleContext.Provider value={visible}>{children}</AppVisibleContext.Provider>
  );
  const renders = { n: 0 };
  const hook = (origin: number | null) =>
    renderHook(
      (o: number | null) => {
        renders.n++;
        return useTimerNow(o);
      },
      { wrapper, initialProps: origin },
    );

  beforeEach(() => {
    visible = true;
    renders.n = 0;
  });

  it('ticks once a second, on the second, while running', () => {
    const { result } = hook(T0 - 400); // the face reads x.4s now
    act(() => vi.advanceTimersByTime(0));
    expect(result.current).toBe(T0);
    act(() => vi.advanceTimersByTime(604));
    expect(result.current).toBe(T0);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(T0 + 605); // just past the face's next whole second
    const before = renders.n;
    for (let i = 0; i < 3; i++) act(() => vi.advanceTimersByTime(1000));
    expect(renders.n - before).toBe(3);
    expect(result.current).toBe(T0 + 3605);
  });

  it('stays still when stopped', () => {
    const { result } = hook(null);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current).toBe(T0);
    expect(renders.n).toBe(1);
  });

  it('pauses while the app is hidden and catches up when it is back', () => {
    const { result, rerender } = hook(T0);
    act(() => vi.advanceTimersByTime(2000));
    visible = false;
    rerender(T0);
    const frozen = result.current;
    const before = renders.n;
    act(() => vi.advanceTimersByTime(60_000));
    expect(renders.n).toBe(before);
    expect(result.current).toBe(frozen);

    visible = true;
    rerender(T0);
    act(() => vi.advanceTimersByTime(0));
    expect(result.current).toBe(T0 + 62_000);
  });
});

describe('useBurst', () => {
  it('replays with a new id on every fire and clears after a second', () => {
    const { result } = renderHook(() => useBurst());
    act(() => result.current[1]('💧'));
    expect(result.current[0]).toEqual({ id: 1, e: '💧' });
    act(() => vi.advanceTimersByTime(600));
    act(() => result.current[1]('💩'));
    expect(result.current[0]).toEqual({ id: 2, e: '💩' });
    act(() => vi.advanceTimersByTime(600));
    expect(result.current[0]).not.toBeNull(); // the second fire restarted the clock
    act(() => vi.advanceTimersByTime(400));
    expect(result.current[0]).toBeNull();
  });
});
