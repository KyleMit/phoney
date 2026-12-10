import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { AppVisibleContext, PhoneContext } from '@/shell/phone/context';
import { fakePhone, renderApp } from '@/test/renderApp';
import Chatter from './index';
import { seedThreads } from './data/chats';
import { menuStore, mutedStore, threadsStore } from './store';

type Phone = ReturnType<typeof fakePhone>['phone'];

const kb = (phone: Phone): KeyboardOptions => phone.openKeyboard.mock.lastCall![0];
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const click = (el: Element) => fireEvent.click(el);
const thread = () => screen.getByTestId('thread');
/** jsdom has no AnimationEvent, so React listens for the prefixed name there; fire both. */
const animationEnd = (el: Element) => {
  fireEvent.animationEnd(el);
  fireEvent(el, new Event('webkitAnimationEnd', { bubbles: true }));
};

/** Opens a chat from the list. */
function openChat(id: string) {
  click(screen.getByTestId(`chat-row-${id}`));
}

/** Types `text` into the open composer and presses send on the keyboard. */
function typeAndSend(phone: Phone, text: string) {
  click(screen.getByTestId('composer-field'));
  const o = kb(phone);
  act(() => o.onChange?.(text));
  act(() => void o.onSubmit?.(text));
}

const pointer = { pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0 };

function hold(message: HTMLElement) {
  fireEvent.pointerDown(message, { ...pointer, clientX: 100, clientY: 100 });
  tick(400);
  fireEvent.pointerUp(message, { ...pointer, clientX: 100, clientY: 100 });
}

beforeEach(() => {
  vi.useFakeTimers();
  // Deterministic auto-replies: no reaction, shortest delays, a text answer.
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Chatter', () => {
  it('lists chats (pinned first) and opens one, marking it read', () => {
    const { phone } = renderApp(Chatter);
    const rows = screen.getAllByTestId(/^chat-row-/).map((r) => r.dataset.testid);
    expect(rows.slice(0, 3)).toEqual(['chat-row-mom', 'chat-row-dad', 'chat-row-grandma']);
    openChat('mom');
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(within(thread()).getByText('Good morning sunshine ☀️')).toBeInTheDocument();
    expect(
      within(thread().closest('[data-screen="thread-mom-chat"]')!).getByText('Mommy'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Back'));
    expect(screen.getByTestId('chat-row-mom')).not.toHaveClass('unread');
  });

  it('sends a typed message and gets an auto-reply with typing dots', () => {
    const { phone } = renderApp(Chatter);
    openChat('dad');
    typeAndSend(phone, 'Hi Daddy');
    expect(within(thread()).getByText('Hi Daddy')).toBeInTheDocument();
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(screen.queryByTestId('typing')).toBeNull();

    tick(1400); // typing starts after 0.7–1.4 s
    expect(screen.getByTestId('typing')).toBeInTheDocument();
    tick(2600); // ...and the answer lands 1.3–2.6 s later
    expect(screen.queryByTestId('typing')).toBeNull();
    expect(phone.sound).toHaveBeenLastCalledWith('recv');
    expect(phone.notify).not.toHaveBeenCalled();
    expect(screen.getAllByTestId('msg').at(-1)).toHaveTextContent('Good job!! 👏');

    const saved = JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d;
    expect(saved.dad.msgs.at(-2)).toMatchObject({ from: 'me', text: 'Hi Daddy' });
  });

  it('hides activity in chats, friend profiles and the People tab when status is off', () => {
    renderApp(Chatter);
    expect(screen.getByTestId('chat-row-grandma')).toHaveTextContent('1h');
    click(screen.getByLabelText('menu'));
    const status = screen.getByRole('switch', { name: 'Active status' });
    click(status);
    expect(status).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText(/you won't see when friends are active/i)).toBeInTheDocument();
    click(screen.getByLabelText('people'));
    expect(screen.queryByText('Active now · 4')).not.toBeInTheDocument();
    expect(screen.queryByText('Others')).not.toBeInTheDocument();
    click(screen.getByRole('button', { name: 'Grandma' }));
    expect(screen.queryByText(/active 1h ago/i)).not.toBeInTheDocument();
    click(screen.getByLabelText('Info'));
    expect(screen.queryByText(/active 1h ago/i)).not.toBeInTheDocument();
    click(screen.getByLabelText('Close'));
    click(screen.getByLabelText('Back'));
    click(screen.getByLabelText('chats'));
    expect(screen.getByTestId('chat-row-grandma')).not.toHaveTextContent('1h');
  });

  it('silences incoming replies and notifications while keeping send feedback', () => {
    const { phone } = renderApp(Chatter);
    click(screen.getByLabelText('menu'));
    click(screen.getByRole('switch', { name: 'Notification sounds' }));
    click(screen.getByLabelText('chats'));
    openChat('dad');
    typeAndSend(phone, 'Hi Daddy');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    tick(4000);
    expect(screen.getAllByTestId('msg').at(-1)).toHaveTextContent('Good job!!');
    expect(phone.sound).not.toHaveBeenCalledWith('recv');

    typeAndSend(phone, 'A second hello');
    phone.isActive.mockReturnValue(false);
    tick(4000);
    expect(phone.notify).toHaveBeenCalledWith(
      expect.objectContaining({ app: 'chatter', silent: true }),
    );
  });

  it('restores separate drafts across navigation and reload, then clears the sent draft', () => {
    const { phone, unmount } = renderApp(Chatter);
    openChat('dad');
    click(screen.getByTestId('composer-field'));
    act(() => kb(phone).onChange?.('Later, Daddy'));
    tick(299);
    expect(localStorage.getItem('phoney:chatter.drafts')).toBeNull();
    tick(1);
    expect(JSON.parse(localStorage.getItem('phoney:chatter.drafts')!).d).toEqual({
      dad: 'Later, Daddy',
    });

    click(screen.getByLabelText('Back'));
    openChat('mom');
    click(screen.getByTestId('composer-field'));
    expect(kb(phone).value).toBe('');
    act(() => kb(phone).onChange?.('Later, Mommy'));
    unmount();

    const reopened = renderApp(Chatter);
    openChat('mom');
    expect(screen.getByTestId('composer-field')).toHaveTextContent('Later, Mommy');
    click(screen.getByTestId('composer-field'));
    expect(kb(reopened.phone).value).toBe('Later, Mommy');
    click(screen.getByLabelText('Send'));
    expect(within(thread()).getByText('Later, Mommy')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('phoney:chatter.drafts')!).d).toEqual({
      dad: 'Later, Daddy',
    });

    click(screen.getByLabelText('Back'));
    openChat('dad');
    expect(screen.getByTestId('composer-field')).toHaveTextContent('Later, Daddy');
  });

  it('notifies (with an intent back to the chat) when the reply lands in the background', () => {
    const fake = fakePhone();
    const { phone } = renderApp(Chatter, { phone: fake });
    openChat('grandma');
    typeAndSend(phone, 'Cookies!');
    phone.isActive.mockReturnValue(false);
    tick(4000);
    expect(phone.notify).toHaveBeenCalledWith({
      app: 'chatter',
      title: 'Grandma',
      text: 'Good job!! 👏',
      intent: { chat: 'grandma' },
    });
    phone.isActive.mockReturnValue(true);
    fireEvent.click(screen.getByLabelText('Back'));
    expect(screen.getByTestId('chat-row-grandma')).toHaveClass('unread');
  });

  it('keeps replies quiet during a timed mute and clears the mute badge on expiry', () => {
    const { phone } = renderApp(Chatter);
    openChat('bunny');
    click(screen.getByLabelText('Info'));
    click(screen.getByText('Mute'));
    expect(screen.getByRole('dialog', { name: 'Mute notifications' })).toBeInTheDocument();
    click(screen.getByRole('button', { name: '15 minutes' }));
    expect(screen.getByText('Unmute')).toBeInTheDocument();
    expect(screen.getByText(/^Muted until /)).toBeInTheDocument();
    click(screen.getByLabelText('Close'));

    const before = screen.getAllByTestId('msg').length;
    click(screen.getByLabelText('Quick reaction'));
    expect(screen.getAllByTestId('msg').at(-1)).toHaveTextContent('🥕');
    expect(phone.vibrate).toHaveBeenLastCalledWith(20);
    click(screen.getByLabelText('Back'));
    tick(5000);
    expect(phone.sound).not.toHaveBeenCalledWith('recv');
    expect(phone.notify).not.toHaveBeenCalled();
    expect(
      within(screen.getByTestId('chat-row-bunny')).getByLabelText('Muted conversation'),
    ).toBeInTheDocument();
    openChat('bunny');
    expect(screen.getAllByTestId('msg')).toHaveLength(before + 2);

    click(screen.getByLabelText('Back'));
    tick(15 * 60_000 - 5000);
    expect(
      within(screen.getByTestId('chat-row-bunny')).queryByLabelText('Muted conversation'),
    ).not.toBeInTheDocument();
    openChat('bunny');
    click(screen.getByLabelText('Quick reaction'));
    tick(5000);
    expect(phone.sound).toHaveBeenLastCalledWith('recv');
  });

  it('previews a theme on the thread, lets Back discard it, and persists Select', () => {
    const { pressBack } = renderApp(Chatter);
    openChat('dad');
    click(screen.getByLabelText('Info'));
    click(screen.getByText('Theme'));
    const pass = screen.getByRole('dialog', { name: 'Chat theme' });
    click(within(pass).getByRole('button', { name: 'Mint' }));
    expect(thread().closest('[style*="--ch-bg"]')).toHaveStyle('--ch-accent: #127a53');
    expect(pressBack('chatter')).toBe(true);
    expect(thread().closest('[style*="--ch-bg"]')).toHaveStyle('--ch-accent: #2f6fed');
    expect(screen.getByRole('button', { name: 'Info' })).toHaveFocus();

    tick(320);
    click(screen.getByLabelText('Info'));
    click(screen.getByText('Theme'));
    const pick = screen.getByRole('dialog', { name: 'Chat theme' });
    click(within(pick).getByRole('button', { name: 'Lavender' }));
    click(within(pick).getByRole('button', { name: 'Select' }));
    expect(screen.getByRole('button', { name: 'Info' })).toHaveFocus();
    expect(JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.dad.theme).toBe(
      'lavender',
    );
  });

  it('keeps the same timeline and scroll position while Info covers the thread', () => {
    renderApp(Chatter);
    openChat('mom');
    tick(320);
    const original = thread();
    original.scrollTop = -400;
    fireEvent.scroll(original);

    click(screen.getByRole('button', { name: 'Info' }));
    tick(320);
    expect(original.closest('[data-screen="chat"]')).toHaveAttribute('inert');
    expect(thread()).toBe(original);

    click(screen.getByLabelText('Close'));
    tick(320);
    expect(thread()).toBe(original);
    expect(thread().scrollTop).toBe(-400);
  });

  it('keeps both routes briefly while only the active route can interact', () => {
    const { pressBack } = renderApp(Chatter);
    const search = screen.getByTestId('chat-search');
    openChat('dad');
    expect(search.closest('[data-screen="list"]')).toHaveAttribute('inert');
    expect(thread().closest('[data-screen="thread-dad-chat"]')).not.toHaveAttribute('inert');
    tick(320);
    expect(search).not.toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    const leaving = thread().closest('[data-screen="thread-dad-chat"]');
    expect(leaving).toHaveAttribute('inert');
    tick(320);
    expect(leaving).not.toBeInTheDocument();
  });

  it('picks one full custom emoji while preserving the original quick reaction until a pick', () => {
    const { phone } = renderApp(Chatter);
    openChat('bunny');
    click(screen.getByLabelText('Info'));
    click(screen.getByText('Quick reaction'));
    const dialog = screen.getByRole('dialog', { name: 'Quick reaction' });
    expect(within(dialog).getByRole('button', { name: '🥕' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    click(within(dialog).getByRole('button', { name: 'More emoji' }));
    expect(kb(phone).mode).toBe('emoji');
    act(() => kb(phone).onChange?.('not an emoji'));
    expect(dialog).toBeInTheDocument();
    expect(phone.setKbValue).toHaveBeenLastCalledWith('');
    act(() => kb(phone).onChange?.('👍🏽🐶'));
    expect(dialog).not.toBeInTheDocument();
    click(screen.getByLabelText('Close'));
    expect(screen.getByLabelText('Quick reaction')).toHaveTextContent('👍🏽');
    expect(JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.bunny.quick).toBe('👍🏽');
  });

  it('discards the custom emoji keyboard session when the quick picker is dismissed', () => {
    const { phone } = renderApp(Chatter);
    openChat('bunny');
    click(screen.getByLabelText('Info'));
    click(screen.getByText('Quick reaction'));
    click(screen.getByRole('button', { name: 'More emoji' }));
    const session = kb(phone);
    phone.closeKeyboard.mockClear();
    click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(phone.closeKeyboard).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog', { name: 'Quick reaction' })).toBeNull();

    act(() => session.onChange?.('🎈'));
    click(screen.getByLabelText('Close'));
    expect(screen.getByLabelText('Quick reaction')).toHaveTextContent('🥕');
  });

  it('opens individual conversations from group members', () => {
    renderApp(Chatter);
    openChat('family');
    click(screen.getByLabelText('Info'));
    const info = screen.getByTestId('info-sheet');
    expect(within(info).queryByText('Profile')).toBeNull();
    expect(within(info).getByText('Chat members · 6')).toBeInTheDocument();
    click(within(info).getByRole('button', { name: /^Grandpa/ }));
    expect(thread().closest('[data-screen="thread-grandpa-chat"]')).toBeInTheDocument();
  });

  it('a tap shows time, while holding lifts the bubble and offers reactions', () => {
    const { phone } = renderApp(Chatter);
    openChat('dad');
    const bubble = within(thread()).getByText('Bubbles!!');
    click(bubble);
    expect(screen.getByTestId('bubble-time')).toHaveTextContent(/\d:\d\d [AP]M/);
    expect(screen.queryByRole('dialog', { name: 'React to message' })).toBeNull();
    hold(bubble);
    expect(phone.vibrate).toHaveBeenLastCalledWith(10);
    click(within(screen.getByRole('dialog', { name: 'React to message' })).getByText('😮'));
    expect(phone.vibrate).toHaveBeenLastCalledWith(15);
    const row = screen.getAllByTestId('msg').at(-1)!;
    expect(row).toHaveClass('reacted');
    act(() => {
      vi.advanceTimersToNextFrame();
    });
    expect(row).toHaveTextContent('😮');
  });

  it('a vertical move cancels holding, and the scrim dismisses from anywhere', () => {
    renderApp(Chatter);
    openChat('dad');
    const bubble = within(thread()).getByText('Bubbles!!');
    fireEvent.pointerDown(bubble, { ...pointer, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(bubble, { ...pointer, clientX: 100, clientY: 115 });
    tick(450);
    expect(screen.queryByRole('dialog', { name: 'React to message' })).toBeNull();
    fireEvent.pointerUp(bubble, { ...pointer, clientX: 100, clientY: 115 });
    hold(bubble);
    click(screen.getByTestId('reaction-scrim'));
    expect(screen.queryByRole('dialog', { name: 'React to message' })).toBeNull();
  });

  it('closes the reaction keyboard on dismissal and ignores the expired callback', () => {
    const { phone } = renderApp(Chatter);
    openChat('dad');
    hold(within(thread()).getByText('Bubbles!!'));
    click(screen.getByRole('button', { name: 'More reactions' }));
    const session = kb(phone);
    expect(session.mode).toBe('emoji');
    phone.closeKeyboard.mockClear();

    fireEvent.scroll(thread());
    expect(phone.closeKeyboard).not.toHaveBeenCalled();
    fireEvent.wheel(screen.getByTestId('reaction-scrim'));
    expect(phone.closeKeyboard).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog', { name: 'React to message' })).toBeNull();
    act(() => session.onChange?.('🎈'));
    expect(screen.getByRole('button', { name: 'Show 1 reaction' })).toHaveTextContent('❤️');
  });

  it('dismisses an overlay before clearing the reply underneath it', () => {
    const { pressBack } = renderApp(Chatter);
    openChat('mom');
    const bubble = within(thread()).getByText('Good morning sunshine ☀️');
    fireEvent.pointerDown(bubble, { ...pointer, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(bubble, { ...pointer, clientX: 165, clientY: 100 });
    fireEvent.pointerUp(bubble, { ...pointer, clientX: 165, clientY: 100 });
    expect(screen.getByText('Replying to Mommy')).toBeInTheDocument();

    click(screen.getByLabelText('Gallery'));
    expect(screen.getByTestId('gallery')).toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.queryByTestId('gallery')).toBeNull();
    expect(screen.getByText('Replying to Mommy')).toBeInTheDocument();

    hold(bubble);
    expect(pressBack('chatter')).toBe(true);
    expect(screen.queryByRole('dialog', { name: 'React to message' })).toBeNull();
    expect(screen.getByText('Replying to Mommy')).toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.queryByText('Replying to Mommy')).toBeNull();
  });

  it('keeps the other person’s reaction when you remove your own', () => {
    renderApp(Chatter);
    openChat('mom');
    const bubble = within(thread()).getByText('Yes!! We went down the big slide');
    hold(bubble);
    click(within(screen.getByRole('dialog', { name: 'React to message' })).getByText('😮'));
    act(() => {
      vi.advanceTimersToNextFrame();
    });
    click(screen.getByRole('button', { name: 'Show 2 reactions' }));
    expect(screen.getByRole('dialog', { name: 'Reactions' })).toHaveTextContent('Mommy');
    click(screen.getByRole('button', { name: 'Remove your 😮 reaction' }));
    expect(screen.getByRole('button', { name: 'Show 1 reaction' })).toHaveTextContent('💜');
  });

  it('progresses the newest outgoing message from sending to seen', () => {
    const { phone } = renderApp(Chatter);
    openChat('dad');
    typeAndSend(phone, 'Is it time to play?');
    expect(screen.getByRole('status')).toHaveTextContent('Sending');
    tick(180);
    expect(screen.getByRole('status')).toHaveTextContent('Delivered');
    tick(1250);
    expect(screen.getByLabelText('Seen by Daddy')).toBeInTheDocument();
  });

  it('swipes toward the center for a reply and preserves its message reference', () => {
    const { phone } = renderApp(Chatter);
    openChat('playgroup');
    const bubble = within(thread()).getByText(/I'll bring the bubbles/);
    fireEvent.pointerDown(bubble, { ...pointer, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(bubble, { ...pointer, clientX: 165, clientY: 100 });
    fireEvent.pointerUp(bubble, { ...pointer, clientX: 165, clientY: 100 });
    expect(screen.getByText('Replying to Kitty')).toBeInTheDocument();
    typeAndSend(phone, 'I can help!');
    expect(screen.queryByText('Replying to Kitty')).toBeNull();
    const reply = screen.getAllByTestId('msg').at(-1)!;
    expect(reply).toHaveTextContent('I can help!');
    click(within(reply).getByRole('button', { name: /I'll bring the bubbles/ }));
    expect(screen.getByTestId('bubble-time')).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.playgroup;
    expect(stored.msgs.at(-1)).toMatchObject({ replyTo: 4 });
  });

  it('Back closes the picker, then the tray, then the chat, then other tabs', () => {
    const { pressBack } = renderApp(Chatter);
    openChat('dad');
    click(screen.getByLabelText('Effects'));
    expect(screen.getByText('Balloons')).toBeInTheDocument();
    hold(within(thread()).getByText('Bubbles!!'));
    expect(screen.getByText('😢')).toBeInTheDocument();

    expect(pressBack('chatter')).toBe(true);
    expect(screen.queryByText('😢')).toBeNull();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.queryByText('Balloons')).toBeNull();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.getByTestId('chat-search')).toBeInTheDocument();

    click(screen.getByLabelText('people'));
    expect(screen.getByText('Active now · 4')).toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.getByTestId('chat-search')).toBeInTheDocument();
    expect(pressBack('chatter')).toBe(false);
  });

  it('plays balloons from the effects tray', () => {
    const { phone } = renderApp(Chatter);
    openChat('mom');
    click(screen.getByLabelText('Effects'));
    click(screen.getByText('Balloons'));
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(screen.getByTestId('effect').children).toHaveLength(18);
    expect(screen.getAllByTestId('msg').at(-1)).toHaveTextContent('🎈🎈🎈');
    tick(5900);
    expect(screen.queryByTestId('effect')).toBeNull();
    const previous = screen.getAllByTestId('msg').length;
    click(screen.getByRole('button', { name: 'Sent with balloons · Replay' }));
    expect(screen.getByTestId('effect').children).toHaveLength(18);
    expect(screen.getAllByTestId('msg')).toHaveLength(previous);
  });

  it('sends standalone confetti and persists its replay tag', () => {
    const { phone } = renderApp(Chatter);
    openChat('mom');
    typeAndSend(phone, '🎉');
    expect(screen.getByTestId('effect').children).toHaveLength(80);
    expect(screen.getByRole('button', { name: 'Sent with confetti · Replay' })).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.mom.msgs.at(-1),
    ).toMatchObject({
      type: 'text',
      text: '🎉',
      effect: 'confetti',
    });
  });

  it('tags a stand-alone quick emoji while preserving its quote', () => {
    const saved = threadsStore.get();
    threadsStore.set({ ...saved, mom: { ...saved.mom, quick: '🎈' } });
    renderApp(Chatter);
    openChat('mom');
    const original = within(thread()).getByText('Good morning sunshine ☀️');
    const replyTo = Number(original.closest<HTMLElement>('[data-msg-id]')?.dataset.msgId);
    fireEvent.pointerDown(original, { ...pointer, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(original, { ...pointer, clientX: 165, clientY: 100 });
    fireEvent.pointerUp(original, { ...pointer, clientX: 165, clientY: 100 });
    expect(screen.getByText('Replying to Mommy')).toBeInTheDocument();
    click(screen.getByLabelText('Quick reaction'));

    expect(screen.getByTestId('effect').children).toHaveLength(18);
    expect(threadsStore.get().mom.msgs.at(-1)).toMatchObject({
      type: 'text',
      text: '🎈',
      effect: 'balloons',
      replyTo,
    });
    expect(screen.queryByText('Replying to Mommy')).toBeNull();
  });

  it('rolls once and settles on the saved face', () => {
    renderApp(Chatter);
    openChat('dad');
    click(screen.getByLabelText('Effects'));
    click(screen.getByRole('button', { name: 'Roll dice' }));
    expect(screen.getByLabelText('Rolling dice')).toBeInTheDocument();
    tick(960);
    expect(screen.getByText('Rolled a 6')).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.dad.msgs.at(-1),
    ).toMatchObject({
      type: 'dice',
      value: 6,
    });
  });

  it.each([
    { setting: 'enabled', notif: true, muted: false, receive: [['recv']] },
    { setting: 'disabled', notif: false, muted: false, receive: [] },
    { setting: 'muted', notif: true, muted: true, receive: [] },
  ])('uses notification policy for incoming dice when $setting', ({ notif, muted, receive }) => {
    vi.mocked(Math.random).mockReturnValue(0.5);
    menuStore.set({ ...menuStore.get(), notif });
    if (muted) mutedStore.set({ dad: 'forever' });
    const { phone } = renderApp(Chatter);
    openChat('dad');
    click(screen.getByLabelText('Effects'));
    click(screen.getByRole('button', { name: 'Roll dice' }));
    phone.sound.mockClear();

    tick(960);
    expect(phone.sound.mock.calls).toEqual([['tap'], ['tap'], ['tap']]);
    phone.sound.mockClear();
    tick(2040);
    expect(threadsStore.get().dad.msgs.at(-1)).toMatchObject({ type: 'dice', from: 'them' });
    expect(screen.getByLabelText('Rolling dice')).toBeInTheDocument();
    tick(960);
    expect(screen.queryByLabelText('Rolling dice')).not.toBeInTheDocument();
    expect(phone.sound.mock.calls).toEqual(receive);
    expect(phone.notify).not.toHaveBeenCalled();
  });

  it('settles an interrupted die without restarting its bounce sounds on return', () => {
    const { phone } = fakePhone();
    const ui = (visible: boolean) => (
      <PhoneContext.Provider value={phone}>
        <AppVisibleContext.Provider value={visible}>
          <Chatter phone={phone} sb={0} />
        </AppVisibleContext.Provider>
      </PhoneContext.Provider>
    );
    const { rerender } = render(ui(true));
    openChat('dad');
    click(screen.getByLabelText('Effects'));
    click(screen.getByRole('button', { name: 'Roll dice' }));
    expect(screen.getByLabelText('Rolling dice')).toBeInTheDocument();
    phone.sound.mockClear();
    tick(400);
    expect(phone.sound.mock.calls).toEqual([['tap']]);

    rerender(ui(false));
    expect(screen.getByLabelText('Rolled a 6')).toBeInTheDocument();
    tick(100);
    rerender(ui(true));
    expect(screen.getByLabelText('Rolled a 6')).toBeInTheDocument();
    expect(screen.queryByLabelText('Rolling dice')).not.toBeInTheDocument();
    tick(960);
    expect(phone.sound.mock.calls).toEqual([['tap']]);
  });

  it('re-folds the revealed tools on the next keystroke', () => {
    const { phone } = renderApp(Chatter);
    openChat('puppy');
    click(screen.getByTestId('composer-field'));
    const keyboard = kb(phone);
    act(() => keyboard.onChange?.('H'));
    const effects = screen.getByLabelText('Effects');
    expect(effects.closest('[inert]')).not.toBeNull();
    click(screen.getByLabelText('More'));
    expect(effects.closest('[inert]')).toBeNull();
    act(() => keyboard.onChange?.('Hi'));
    expect(effects.closest('[inert]')).not.toBeNull();
  });

  it('records and sends a voice note', () => {
    const { phone } = renderApp(Chatter);
    openChat('puppy');
    click(screen.getByLabelText('Record'));
    expect(screen.getByTestId('voice-recording')).toBeInTheDocument();
    tick(3200);
    expect(screen.getByText('0:03')).toBeInTheDocument();
    click(screen.getByLabelText('Send recording'));
    expect(screen.queryByTestId('voice-recording')).toBeNull();
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    const last = screen.getAllByTestId('msg').at(-1)!;
    expect(last).toHaveTextContent('0:03');
    click(within(last).getByLabelText('Play voice message'));
    expect(phone.sound).toHaveBeenLastCalledWith('babble');
    expect(within(last).getByLabelText('Pause voice message')).toBeInTheDocument();
    tick(3200);
    expect(within(last).getByLabelText('Play voice message')).toBeInTheDocument();
  });

  it('stops recording and pauses playback on calls made from Info', () => {
    const { phone } = renderApp(Chatter);
    openChat('dad');
    click(screen.getByLabelText('Record'));
    tick(2000);
    click(screen.getByLabelText('Info'));
    click(screen.getByRole('button', { name: 'Audio' }));
    expect(phone.call).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'dad' }));
    tick(5000);
    click(screen.getByRole('button', { name: 'Close' }));
    tick(320);
    const preview = screen.getByTestId('voice-recording');
    expect(within(preview).queryByLabelText('Stop recording')).toBeNull();
    expect(preview).toHaveTextContent('0:02');
    expect(within(thread()).queryByLabelText('Play voice message')).toBeNull();

    click(within(preview).getByLabelText('Play voice message'));
    expect(within(preview).getByLabelText('Pause voice message')).toBeInTheDocument();
    click(screen.getByLabelText('Info'));
    click(screen.getByRole('button', { name: 'Video' }));
    expect(phone.call).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'dad', video: true }),
    );
    phone.sound.mockClear();
    tick(5000);
    expect(phone.sound).not.toHaveBeenCalledWith('babble');
    click(screen.getByRole('button', { name: 'Close' }));
    tick(320);
    expect(
      within(screen.getByTestId('voice-recording')).getByLabelText('Play voice message'),
    ).toBeInTheDocument();
  });

  it('previews camera captures and sends only after explicit confirmation', () => {
    const { phone, pressBack } = renderApp(Chatter);
    openChat('auntie');
    const before = screen.getAllByTestId('msg').length;
    click(screen.getByLabelText('Camera'));
    expect(phone.setTone).toHaveBeenLastCalledWith('chatter', 'light');
    click(screen.getByLabelText('Take photo'));
    expect(phone.sound).toHaveBeenLastCalledWith('shutter');
    expect(screen.getByTestId('camera').querySelector('[data-shutter]')).toHaveAttribute(
      'data-shutter',
      'blink',
    );
    tick(120);
    expect(screen.getAllByTestId('msg')).toHaveLength(before);
    expect(screen.getByText('Retake')).toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.getByLabelText('Take photo')).toBeInTheDocument();
    expect(screen.queryByText('Retake')).not.toBeInTheDocument();

    click(screen.getByLabelText('Flash'));
    click(screen.getByLabelText('Take photo'));
    expect(screen.getByTestId('camera').querySelector('[data-shutter]')).toHaveAttribute(
      'data-shutter',
      'flash',
    );
    tick(450);
    click(screen.getByRole('button', { name: 'Send to Auntie' }));
    expect(screen.queryByTestId('camera')).toBeNull();
    expect(phone.setTone).toHaveBeenLastCalledWith('chatter', 'dark');
    expect(screen.getAllByTestId('msg').at(-1)).toHaveTextContent('🐶⚽');
  });

  it('selects gallery photos in tap order and does not send until asked', () => {
    renderApp(Chatter);
    openChat('mom');
    const before = screen.getAllByTestId('msg').length;
    const original = within(thread()).getByText('Good morning sunshine ☀️');
    const replyTo = Number(original.closest<HTMLElement>('[data-msg-id]')?.dataset.msgId);
    fireEvent.pointerDown(original, { ...pointer, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(original, { ...pointer, clientX: 165, clientY: 100 });
    fireEvent.pointerUp(original, { ...pointer, clientX: 165, clientY: 100 });
    expect(screen.getByText('Replying to Mommy')).toBeInTheDocument();
    click(screen.getByLabelText('Gallery'));
    const gallery = within(screen.getByTestId('gallery'));
    click(gallery.getByRole('button', { name: 'Photo 2' }));
    click(gallery.getByRole('button', { name: 'Photo 1' }));
    expect(gallery.getByRole('button', { name: 'Photo 2' })).toHaveTextContent('1');
    expect(gallery.getByRole('button', { name: 'Photo 1' })).toHaveTextContent('2');
    expect(screen.getAllByTestId('msg')).toHaveLength(before);

    click(gallery.getByRole('button', { name: 'Send 2' }));
    const photos = screen.getAllByTestId('msg').slice(before);
    expect(photos).toHaveLength(2);
    expect(photos[0]).toHaveTextContent('🏖️🐚');
    expect(photos[1]).toHaveTextContent('🐶⚽');
    const saved = JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.mom.msgs;
    expect(saved.at(-2).replyTo).toBe(replyTo);
    expect(saved.at(-1).replyTo).toBeUndefined();
    expect(screen.queryByText('Replying to Mommy')).toBeNull();
  });

  it('keeps search separate from Chats, highlights matches and clears the query before exiting', () => {
    const { phone, pressBack } = renderApp(Chatter);
    click(screen.getByTestId('chat-search'));
    const searchFrame = document.querySelector<HTMLElement>('[data-screen="search"]')!;
    expect(within(searchFrame).getByText('Search')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Chatter tabs' })).not.toBeInTheDocument();
    act(() => kb(phone).onChange?.('grand'));
    const rows = within(searchFrame)
      .getAllByTestId(/^chat-row-/)
      .map((r) => r.dataset.testid);
    expect(rows).toEqual(['chat-row-grandma', 'chat-row-grandpa']);
    expect(
      within(searchFrame).getByTestId('chat-row-grandma').querySelector('strong'),
    ).toHaveTextContent('Grand');
    act(() => kb(phone).onChange?.('zzz'));
    expect(within(searchFrame).getByText('No chats found')).toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    expect(within(searchFrame).getByText('Search')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Chatter tabs' })).not.toBeInTheDocument();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.getByTestId('chat-search')).toBeInTheDocument();
    tick(320);
    expect(screen.getAllByTestId(/^chat-row-/)).toHaveLength(11);
  });

  it('previews the next recipient and opens it with the keyboard', () => {
    const { phone } = renderApp(Chatter);
    click(screen.getByLabelText('New message'));
    tick(50);
    expect(screen.getByText('Name or group')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Groups' })).toBeInTheDocument();
    expect(kb(phone).enter).toBe('next');
    act(() => kb(phone).onChange?.('kit'));
    expect(
      within(screen.getByRole('button', { name: /kitty/i })).getByText('↵ Open'),
    ).toBeInTheDocument();
    act(() => void kb(phone).onSubmit?.('kit'));
    expect(within(thread()).getByText('Purrrr 😺 time for a nap')).toBeInTheDocument();
  });

  it('waves back and remembers the wave for the current day', () => {
    vi.setSystemTime(new Date(2026, 11, 10, 11));
    const { phone, unmount } = renderApp(Chatter);
    click(screen.getByLabelText('people'));
    click(screen.getAllByRole('button', { name: '👋 Wave' })[0]!);
    expect(phone.vibrate).toHaveBeenLastCalledWith(15);
    expect(phone.toast).not.toHaveBeenCalled();
    tick(600);
    expect(screen.getByText('✓ Waved')).toBeInTheDocument();
    tick(5000);
    click(screen.getByRole('button', { name: 'Mommy' }));
    expect(screen.getByText('Mommy waved back')).toBeInTheDocument();
    unmount();
    const reopened = renderApp(Chatter);
    click(screen.getByLabelText('people'));
    expect(screen.getByText('✓ Waved')).toBeInTheDocument();
    reopened.unmount();
    vi.setSystemTime(new Date(2026, 11, 11, 11));
    renderApp(Chatter);
    click(screen.getByLabelText('people'));
    expect(screen.queryByText('✓ Waved')).not.toBeInTheDocument();
  });

  it('archives conversations and restores them from Menu', () => {
    const { pressBack } = renderApp(Chatter);
    fireEvent.contextMenu(screen.getByTestId('chat-row-dad'), { button: 2 });
    expect(screen.getByRole('dialog', { name: 'Chat actions' })).toBeInTheDocument();
    click(screen.getByRole('button', { name: 'Archive' }));
    expect(screen.queryByTestId('chat-row-dad')).not.toBeInTheDocument();
    click(screen.getByLabelText('menu'));
    click(screen.getByRole('button', { name: 'Archived chats' }));
    expect(screen.getByTestId('chat-row-dad')).toBeInTheDocument();
    openChat('dad');
    expect(pressBack('chatter')).toBe(true);
    expect(screen.getByLabelText('Back from archived chats')).toBeInTheDocument();
    click(screen.getByRole('button', { name: 'Unarchive Daddy' }));
    expect(screen.getByText('No archived chats')).toBeInTheDocument();
    click(screen.getByLabelText('Back from archived chats'));
    click(screen.getByLabelText('chats'));
    expect(screen.getByTestId('chat-row-dad')).toBeInTheDocument();
  });

  it('handles the action sheet before search Back and gives its buttons focus', () => {
    const { phone, pressBack } = renderApp(Chatter);
    click(screen.getByTestId('chat-search'));
    act(() => kb(phone).onChange?.('grand'));
    const search = within(document.querySelector<HTMLElement>('[data-screen="search"]')!);
    const row = search.getByTestId('chat-row-grandma');
    row.focus();
    fireEvent.keyDown(row, { key: 'F10', shiftKey: true });
    const dialog = screen.getByRole('dialog', { name: 'Chat actions' });
    expect(within(dialog).getByRole('button', { name: 'Pin' })).toHaveFocus();
    expect(pressBack('chatter')).toBe(true);
    expect(dialog).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
    expect(search.queryByTestId('chat-row-mom')).not.toBeInTheDocument();
  });

  it('keeps new alerts highlighted until you leave and anchors a reaction alert', () => {
    const { pressBack } = renderApp(Chatter);
    click(screen.getByLabelText('alerts'));
    expect(screen.getAllByLabelText('New')).toHaveLength(2);
    click(screen.getByRole('button', { name: /Daddy reacted/ }));
    expect(
      within(thread()).getByText('Bubbles!!').closest('[data-intent-highlight]'),
    ).not.toBeNull();
    expect(pressBack('chatter')).toBe(true);
    expect(screen.queryByLabelText('New')).not.toBeInTheDocument();
  });

  it('keeps an alert usable with a saved copy of the older fixture', () => {
    const threads = seedThreads();
    threads.dad.msgs = threads.dad.msgs.map((m) =>
      m.type === 'text' && m.text === 'Bubbles!!' ? { ...m, reacts: { me: '👍' } } : m,
    );
    threadsStore.set(threads);
    renderApp(Chatter);
    click(screen.getByLabelText('alerts'));
    click(screen.getByRole('button', { name: /Daddy reacted/ }));
    expect(threadsStore.get().dad.msgs.at(-1)).toMatchObject({
      text: 'Bubbles!!',
      reacts: { me: '👍', dad: '❤️' },
    });
  });

  it('opens a chat from an intent, adding their message', () => {
    const { sendIntent } = renderApp(Chatter);
    sendIntent({ chat: 'bear', msg: 'Honey?', seq: 1 });
    expect(screen.getByText('Bear')).toBeInTheDocument();
    expect(screen.getAllByTestId('msg').at(-1)).toHaveTextContent('Honey?');
    sendIntent({ chat: 'nobody', seq: 2 });
    expect(screen.getByText('Bear')).toBeInTheDocument();
  });

  it('keeps the story ring order until the viewer closes, then moves seen rings back', () => {
    const { phone, pressBack } = renderApp(Chatter);
    const ringOrder = () =>
      screen.getAllByTestId(/^story-(me|dad|grandma|auntie|bunny)$/).map((el) => el.dataset.testid);
    const initialOrder = ringOrder();
    click(screen.getByTestId('story-dad'));
    expect(phone.sound).toHaveBeenLastCalledWith('open');
    expect(screen.getByText('Big hike today')).toBeInTheDocument();
    animationEnd(screen.getByTestId('story-progress'));
    expect(screen.getByText('Handstand!')).toBeInTheDocument();
    animationEnd(screen.getByTestId('story-progress'));
    expect(screen.getByText('My garden')).toBeInTheDocument();
    expect(ringOrder()).toEqual(initialOrder);
    expect(pressBack('chatter')).toBe(true);
    expect(screen.getByTestId('story')).toBeInTheDocument();
    tick(370);
    expect(screen.queryByTestId('story')).toBeNull();
    expect(ringOrder()).toEqual([
      'story-me',
      'story-auntie',
      'story-bunny',
      'story-dad',
      'story-grandma',
    ]);
    const ring = (id: string) => screen.getByTestId(`story-${id}`).firstElementChild;
    expect(ring('dad')).toHaveClass('ringSeen');
    expect(ring('grandma')).toHaveClass('ringSeen');
    expect(ring('auntie')).toHaveClass('ringNew');
  });

  it('persists the exact card behind a text reply and shows it in the chat after an intent', () => {
    const { phone, sendIntent } = renderApp(Chatter);
    click(screen.getByTestId('story-dad'));
    animationEnd(screen.getByTestId('story-progress'));
    click(screen.getByText('Send message…'));
    act(() => void kb(phone).onSubmit?.('   '));
    expect(phone.toast).not.toHaveBeenCalled();
    act(() => kb(phone).onChange?.('Good landing'));
    act(() => void kb(phone).onSubmit?.('Good landing'));
    expect(phone.toast).toHaveBeenCalledWith('Sent to Daddy');
    expect(screen.getByTestId('story')).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d;
    expect(saved.dad.msgs.at(-1)).toMatchObject({
      from: 'me',
      text: 'Good landing',
      storyReply: { emoji: '🤸', caption: 'Handstand!' },
    });

    sendIntent({ chat: 'dad', seq: 1 });
    expect(screen.queryByTestId('story')).toBeNull();
    const reply = screen.getAllByTestId('msg').at(-1)!;
    expect(reply).toHaveTextContent('Replied to your story');
    expect(reply).toHaveTextContent('Handstand!');
    expect(reply).toHaveTextContent('Good landing');
  });

  it('adds a quick reaction as a small reply card instead of a standalone emoji', () => {
    const { sendIntent } = renderApp(Chatter);
    click(screen.getByTestId('story-auntie'));
    click(screen.getByText('Send message…'));
    click(screen.getByRole('button', { name: 'React 🔥' }));
    expect(within(screen.getByTestId('story')).getAllByText('🔥')).toHaveLength(2);
    sendIntent({ chat: 'auntie', seq: 1 });
    const reply = screen.getAllByTestId('msg').at(-1)!;
    expect(reply).toHaveTextContent('Replied to your story');
    expect(reply).toHaveTextContent('Bird friends');
    expect(reply).toHaveTextContent('🔥');
  });

  it('stops voice recording into a preview while background replies still notify', () => {
    const { phone } = fakePhone();
    const ui = (visible: boolean) => (
      <PhoneContext.Provider value={phone}>
        <AppVisibleContext.Provider value={visible}>
          <Chatter phone={phone} sb={0} />
        </AppVisibleContext.Provider>
      </PhoneContext.Provider>
    );
    const { rerender } = render(ui(true));
    openChat('kitty');
    typeAndSend(phone, 'Nap?');
    click(screen.getByLabelText('Record'));

    phone.isActive.mockReturnValue(false);
    rerender(ui(false));
    tick(5000);
    const recording = within(screen.getByTestId('voice-recording'));
    expect(recording.getByText('0:01')).toBeInTheDocument();
    expect(phone.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Kitty' }));

    phone.isActive.mockReturnValue(true);
    rerender(ui(true));
    tick(400);
    expect(recording.getByText('0:01')).toBeInTheDocument();
    expect(recording.getByLabelText('Play voice message')).toBeInTheDocument();
  });
});
