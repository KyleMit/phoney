import { act, fireEvent, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import Chatter from './index';

it('opens a clean thread from every intent sequence and keeps the same-chat draft', () => {
  const { phone, sendIntent } = renderApp(Chatter);
  fireEvent.click(screen.getByTestId('chat-row-mom'));
  fireEvent.click(screen.getByTestId('composer-field'));
  act(() => phone.openKeyboard.mock.lastCall?.[0].onChange?.('Later, Mommy'));
  fireEvent.click(screen.getByLabelText('More'));
  fireEvent.click(screen.getByLabelText('Camera'));
  expect(screen.getByTestId('camera')).toBeInTheDocument();

  sendIntent({ chat: 'mom', seq: 1 });
  expect(phone.closeKeyboard).toHaveBeenCalled();
  expect(screen.queryByTestId('camera')).toBeNull();
  expect(screen.getByTestId('composer-field')).toHaveTextContent('Later, Mommy');
  const first = screen.getByTestId('thread').querySelector('[data-intent-highlight]');
  expect(first).toHaveTextContent("Don't forget your snack for later");

  for (const [i, transient] of [
    { action: 'Gallery', testId: 'gallery' },
    { action: 'Effects', testId: 'effects-tray' },
    { action: 'Record', text: 'Recording' },
  ].entries()) {
    fireEvent.click(screen.getByLabelText('More'));
    fireEvent.click(screen.getByLabelText(transient.action));
    if (transient.testId) expect(screen.getByTestId(transient.testId)).toBeInTheDocument();
    else expect(screen.getByText(transient.text!)).toBeInTheDocument();
    sendIntent({ chat: 'mom', msg: `Reply ${i + 1}`, seq: i + 2 });
    if (transient.testId) expect(screen.queryByTestId(transient.testId)).toBeNull();
    else expect(screen.queryByText(transient.text!)).toBeNull();
    expect(screen.getByTestId('composer-field')).toHaveTextContent('Later, Mommy');
    expect(
      within(screen.getByTestId('thread'))
        .getByText(`Reply ${i + 1}`)
        .closest('[data-intent-highlight]'),
    ).toBeInTheDocument();
  }
});
