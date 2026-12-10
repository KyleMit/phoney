import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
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
