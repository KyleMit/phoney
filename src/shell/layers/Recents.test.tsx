import { act, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RecentsScrim } from './Recents';

afterEach(() => vi.useRealTimers());

it('keeps the scrim through the fade and cancels removal if Recents reopens', () => {
  vi.useFakeTimers();
  const { container, rerender } = render(<RecentsScrim open={false} />);
  expect(container.firstElementChild).toBeNull();

  rerender(<RecentsScrim open />);
  const scrim = container.firstElementChild;
  expect(scrim).not.toBeNull();

  rerender(<RecentsScrim open={false} />);
  act(() => vi.advanceTimersByTime(249));
  expect(container.firstElementChild).toBe(scrim);

  rerender(<RecentsScrim open />);
  act(() => vi.advanceTimersByTime(1));
  expect(container.firstElementChild).toBe(scrim);

  rerender(<RecentsScrim open={false} />);
  act(() => vi.advanceTimersByTime(250));
  expect(container.firstElementChild).toBeNull();
});
