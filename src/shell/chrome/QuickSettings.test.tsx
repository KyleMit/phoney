import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { quickStore } from '../hooks/useQuickSettings';
import { QuickSettings } from './QuickSettings';

afterEach(() => vi.useRealTimers());

it.each([
  { end: 140, dismiss: false },
  { end: 240, dismiss: true },
])('uses distance when a swipe reverses and releases at x=$end', ({ end, dismiss }) => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(360);
  const onDismiss = vi.fn();
  render(
    <QuickSettings
      open
      scale={1}
      quick={quickStore.get()}
      notifications={[{ app: 'clock', id: 1, time: '10:00', title: 'Timer', text: 'Time is up' }]}
      onToggle={vi.fn()}
      onBrightness={vi.fn()}
      onOpenNotification={vi.fn()}
      onDismissNotification={onDismiss}
      onClearNotifications={vi.fn()}
      onSettings={vi.fn()}
      onClose={vi.fn()}
      startSwipe={vi.fn()}
    />,
  );

  const title = screen.getByText('Timer');
  const pointer = (type: string, x: number, time: number) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      pointerId: 1,
      pointerType: 'touch',
      clientX: x,
    });
    Object.defineProperty(event, 'timeStamp', { value: time });
    fireEvent(title, event);
  };
  // Both releases have a fast negative velocity but stay right of the start.
  pointer('pointerdown', 100, 0);
  pointer('pointermove', 330, 40);
  pointer('pointermove', 330, 140);
  pointer('pointermove', end, 165);
  pointer('pointerup', end, 170);
  act(() => vi.advanceTimersByTime(200));

  if (dismiss) {
    expect(onDismiss).toHaveBeenCalledExactlyOnceWith(1);
  } else {
    expect(onDismiss).not.toHaveBeenCalled();
  }
});
