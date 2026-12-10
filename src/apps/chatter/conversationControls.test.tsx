import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import Chatter from './index';
import { threadsStore } from './store';

const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const click = (node: Element) => fireEvent.click(node);
const openChat = (chat: string) => click(screen.getByTestId(`chat-row-${chat}`));
const vanishMessage = 'See you after the rain';
const thread = () => screen.getByTestId('thread');

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
});
afterEach(() => vi.useRealTimers());

it('highlights every literal hit, steps through messages, and restores the same scroll position', () => {
  const { phone, pressBack, sendIntent } = renderApp(Chatter);
  sendIntent({ chat: 'dad', msg: 'More bubbles!!?', seq: 1 });
  const scroller = thread();
  scroller.scrollTop = -105;
  const scrollTo = vi.fn();
  Object.defineProperty(scroller, 'scrollTo', { value: scrollTo });
  click(screen.getByLabelText('Info'));
  tick(320);
  expect(thread()).toBe(scroller);
  click(screen.getByText('Search in conversation', { exact: true }));
  act(() => phone.openKeyboard.mock.lastCall?.[0].onChange?.('bubbles!!'));
  const header = within(screen.getByTestId('thread-search'));
  expect(header.getByText('1 of 2')).toBeInTheDocument();
  expect(scroller.querySelectorAll('mark')).toHaveLength(2);
  expect(scroller.querySelector('[data-search-selected]')).toHaveTextContent('More bubbles!!?');

  click(header.getByRole('button', { name: 'Next match' }));
  expect(header.getByText('2 of 2')).toBeInTheDocument();
  expect(scroller.querySelector('[data-search-selected]')).toHaveTextContent('Bubbles!!');
  expect(pressBack('chatter')).toBe(true);
  expect(screen.queryByTestId('thread-search')).toBeNull();
  expect(scrollTo).toHaveBeenCalledWith({ top: -105 });
  expect(scroller.querySelector('mark')).toBeNull();
});

it('keeps the selected message when a new reply matches the search', () => {
  const { phone, sendIntent } = renderApp(Chatter);
  sendIntent({ chat: 'dad', msg: 'More bubbles!!?', seq: 1 });
  click(screen.getByTestId('composer-field'));
  act(() => phone.openKeyboard.mock.lastCall?.[0].onSubmit?.('Hi Daddy'));
  click(screen.getByLabelText('Info'));
  click(screen.getByText('Search in conversation', { exact: true }));
  act(() => phone.openKeyboard.mock.lastCall?.[0].onChange?.('!!'));
  const header = within(screen.getByTestId('thread-search'));
  click(header.getByRole('button', { name: 'Next match' }));
  const match = thread().querySelector('[data-search-selected]');
  expect(match).toHaveTextContent('Bubbles!!');
  expect(header.getByText('2 of 2')).toBeInTheDocument();

  tick(4500);
  expect(thread().querySelector('[data-search-selected]')).toBe(match);
  expect(header.getByText('3 of 3')).toBeInTheDocument();
  click(header.getByRole('button', { name: 'Next match' }));
  expect(thread().querySelector('[data-search-selected]')).toHaveTextContent('Good job!!');
});

it('restores the visible message and its offset when the timeline shifts during search', () => {
  const { pressBack } = renderApp(Chatter);
  openChat('dad');
  const scroller = thread();
  const row = within(scroller).getByText('Bubbles!!').closest('[data-msg-id]')!;
  scroller.scrollTop = -105;
  let contentShift = 0;
  Object.defineProperty(scroller, 'offsetWidth', { value: 100 });
  vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 100, 300));
  vi.spyOn(row, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 180 + contentShift - (scroller.scrollTop + 105), 100, 20),
  );

  click(screen.getByLabelText('Info'));
  click(screen.getByText('Search in conversation', { exact: true }));
  scroller.scrollTop = -210;
  contentShift = -45;
  expect(pressBack('chatter')).toBe(true);
  expect(row.getBoundingClientRect().top).toBe(180);
  expect(scroller.scrollTop).toBe(-150);
});

it('uses the menu as a master switch and only purges seen vanishing messages in the current chat', () => {
  const { phone, pressBack } = renderApp(Chatter);
  openChat('dad');
  click(screen.getByLabelText('Info'));
  expect(screen.queryByText('Disappearing messages')).toBeNull();
  expect(pressBack('chatter')).toBe(true);
  expect(pressBack('chatter')).toBe(true);
  click(screen.getByLabelText('menu'));
  click(screen.getByRole('switch', { name: 'Vanish mode' }));
  click(screen.getByLabelText('chats'));
  openChat('dad');
  click(screen.getByLabelText('Info'));
  click(screen.getByText('Disappearing messages'));
  expect(screen.getByText('Seen messages disappear when you leave this chat.')).toBeInTheDocument();
  expect(phone.setTone).toHaveBeenLastCalledWith('chatter', 'light');
  click(screen.getByLabelText('Info'));
  tick(320);
  expect(phone.setTone).toHaveBeenLastCalledWith('chatter', 'light');
  click(screen.getByLabelText('Close'));
  tick(320);
  click(screen.getByTestId('composer-field'));
  act(() => phone.openKeyboard.mock.lastCall?.[0].onSubmit?.(vanishMessage));
  tick(4500);
  expect(
    threadsStore
      .get()
      .dad.msgs.some((m) => m.type === 'text' && m.text === vanishMessage && m.vanishing),
  ).toBe(true);
  expect(pressBack('chatter')).toBe(true);
  expect(
    threadsStore.get().dad.msgs.some((m) => m.type === 'text' && m.text === vanishMessage),
  ).toBe(false);
  expect(threadsStore.get().dad.msgs.some((m) => m.type === 'text' && m.text === 'Bubbles!!')).toBe(
    true,
  );
  openChat('mom');
  expect(screen.queryByText('Seen messages disappear when you leave this chat.')).toBeNull();
  expect(phone.setTone).toHaveBeenLastCalledWith('chatter', 'dark');
});
