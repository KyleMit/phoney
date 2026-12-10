import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useNotifications } from './useNotifications';

it('only clears the heads-up when its own notification is removed', () => {
  const { result } = renderHook(useNotifications);
  act(() => {
    result.current.push({ app: 'clock', title: 'Old', text: '' }, true);
    result.current.push({ app: 'clock', title: 'New', text: '' }, true);
  });
  const [newest, oldest] = result.current.list;
  if (!newest || !oldest) throw new Error('Expected two notifications');

  act(() => result.current.remove(oldest.id));
  expect(result.current.list).toEqual([newest]);
  expect(result.current.headsUp).toBe(newest);

  act(() => result.current.remove(newest.id));
  expect(result.current.list).toEqual([]);
  expect(result.current.headsUp).toBeNull();
});

afterEach(() => vi.useRealTimers());

const timerNotification = { app: 'clock', title: 'Timer', text: 'Time is up' } as const;

it('keeps the heads-up mounted during exit and preserves the notification', () => {
  vi.useFakeTimers();
  const { result } = renderHook(useNotifications);
  act(() => result.current.push(timerNotification, true));
  const item = result.current.headsUp;
  act(() => vi.advanceTimersByTime(4499));
  expect(result.current.headsUpLeaving).toBe(false);

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.headsUp).toBe(item);
  expect(result.current.headsUpLeaving).toBe(true);
  act(() => vi.advanceTimersByTime(299));
  expect(result.current.headsUp).toBe(item);

  act(() => vi.advanceTimersByTime(1));
  expect(result.current.headsUp).toBeNull();
  expect(result.current.list).toEqual([item]);
});

it('replaces a swiped notification before its exit completes', () => {
  vi.useFakeTimers();
  const { result } = renderHook(useNotifications);
  act(() => result.current.push(timerNotification, true));
  const first = result.current.headsUp;
  if (!first) throw new Error('Expected a heads-up notification');

  act(() => result.current.dismissHeadsUp(first.id));
  expect(result.current.headsUpLeaving).toBe(true);
  act(() => {
    vi.advanceTimersByTime(100);
    result.current.push({ ...timerNotification, title: 'New timer' }, true);
  });
  expect(result.current.headsUpLeaving).toBe(false);
  act(() => result.current.dismissHeadsUp(first.id));
  act(() => vi.advanceTimersByTime(4400));
  expect(result.current.headsUp?.title).toBe('New timer');
  expect(result.current.headsUpLeaving).toBe(false);
  expect(result.current.list).toHaveLength(2);
});
