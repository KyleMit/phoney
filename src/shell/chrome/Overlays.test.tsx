import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { PhoneNotification } from '../hooks/useNotifications';
import { HeadsUp } from './Overlays';

const notification: PhoneNotification = {
  id: 1,
  app: 'clock',
  title: 'Timer',
  text: 'Time is up',
  time: '10:00',
};

function touch(el: HTMLElement, type: string, y: number, at: number, detail = 0) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'touch',
    clientY: y,
    detail,
  });
  Object.defineProperty(event, 'timeStamp', { value: at });
  fireEvent(el, event);
}

it('ignores a touch release retargeted to a replacement card', () => {
  const onOpen = vi.fn();
  const props = { scale: 1, top: 40, leaving: false, onOpen, onDismiss: vi.fn() };
  const next = { ...notification, id: 2 };
  const { rerender } = render(<HeadsUp key={notification.id} n={notification} {...props} />);

  touch(screen.getByTestId('heads-up'), 'pointerdown', 80, 0);
  rerender(<HeadsUp key={next.id} n={next} {...props} />);
  const card = screen.getByTestId('heads-up');
  touch(card, 'pointerup', 80, 60);
  touch(card, 'click', 80, 61, 1);
  expect(onOpen).not.toHaveBeenCalled();

  touch(card, 'pointerdown', 80, 80);
  touch(card, 'pointerup', 80, 120);
  touch(card, 'click', 80, 121, 1);
  expect(onOpen).toHaveBeenCalledExactlyOnceWith(next);
});

it.each([
  { first: 100, end: 60, dismiss: true },
  { first: 120, end: 82, dismiss: false },
])('requires an upward release to dismiss by velocity at y=$end', ({ first, end, dismiss }) => {
  const onDismiss = vi.fn();
  render(
    <HeadsUp
      n={notification}
      scale={1}
      top={40}
      leaving={false}
      onOpen={vi.fn()}
      onDismiss={onDismiss}
    />,
  );
  const card = screen.getByTestId('heads-up');
  touch(card, 'pointerdown', 80, 0);
  touch(card, 'pointermove', first, 20);
  touch(card, 'pointermove', first, 140);
  touch(card, 'pointerup', end, 160);

  if (dismiss) expect(onDismiss).toHaveBeenCalledExactlyOnceWith(notification.id);
  else expect(onDismiss).not.toHaveBeenCalled();
});
