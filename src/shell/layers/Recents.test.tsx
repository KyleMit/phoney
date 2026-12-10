import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Recents, RecentsScrim } from './Recents';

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

function recentsFixture() {
  const props = {
    running: ['clock', 'phone'] as const,
    focus: 0,
    dismissing: null,
    recentDrag: null,
    phoneWidth: 400,
    phoneHeight: 800,
    scale: 0.5,
    onDrag: vi.fn(),
    onOpen: vi.fn(),
    onDismiss: vi.fn(),
    onStep: vi.fn(),
    onClose: vi.fn(),
    onCloseAll: vi.fn(),
  };
  const { rerender } = render(<Recents {...props} />);
  const surface = screen.getByTestId('recents');
  function pointer(type: string, clientX: number, clientY: number, at: number) {
    const event = new PointerEvent(type, {
      bubbles: true,
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX,
      clientY,
    });
    Object.defineProperty(event, 'timeStamp', { value: at });
    fireEvent(surface, event);
  }
  return { ...props, pointer, changeFocus: () => rerender(<Recents {...props} focus={1} />) };
}

it('keeps the starting card through focus changes and dismisses a short upward flick', () => {
  const { onDrag, onDismiss, onStep, pointer, changeFocus } = recentsFixture();
  pointer('pointerdown', 100, 160, 0);
  pointer('pointermove', 100, 150, 20);
  expect(onDrag).toHaveBeenLastCalledWith({ id: 'clock', dy: -20 });
  changeFocus();
  pointer('pointerup', 100, 148, 40);
  expect(onDrag).toHaveBeenLastCalledWith(null);
  expect(onDismiss).toHaveBeenCalledWith('clock');
  expect(onStep).not.toHaveBeenCalled();
});

it('uses the first drag direction to page without grabbing a card', () => {
  const { onDrag, onDismiss, onStep, pointer } = recentsFixture();
  pointer('pointerdown', 100, 160, 0);
  pointer('pointermove', 108, 159, 25);
  pointer('pointermove', 127, 80, 80);
  pointer('pointerup', 130, 70, 100);
  expect(onStep).toHaveBeenCalledWith(1);
  expect(onDrag.mock.calls).toEqual([[null]]);
  expect(onDismiss).not.toHaveBeenCalled();
});

it('keeps a card when a fast upward release is still below the starting position', () => {
  const { onDrag, onDismiss, pointer } = recentsFixture();
  // At half scale, these positions are 300, 420, and 330 in phone pixels.
  pointer('pointerdown', 100, 150, 0);
  pointer('pointermove', 100, 210, 100);
  expect(onDrag).toHaveBeenLastCalledWith({ id: 'clock', dy: 0 });
  pointer('pointermove', 100, 210, 220);
  pointer('pointerup', 100, 165, 230);
  expect(onDrag).toHaveBeenLastCalledWith(null);
  expect(onDismiss).not.toHaveBeenCalled();
});
