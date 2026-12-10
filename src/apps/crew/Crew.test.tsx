import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppVisibleContext, PhoneContext } from '@/shell/phone/context';
import type { KeyboardOptions } from '@/shell/phone/types';
import { fakePhone, renderApp } from '@/test/renderApp';
import Crew from './index';

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const saved = (name: string) => JSON.parse(localStorage.getItem(`phoney:crew.${name}`)!).d;
const sheet = () => screen.getByTestId('crew-sheet');
const finishSheet = () => act(() => vi.advanceTimersByTime(250));
const section = (key: string) => screen.getByTestId(`crew-section-${key}`);
/** The message row containing `text`. */
const msgRow = (text: string) =>
  within(screen.getByTestId('crew-messages'))
    .getByText(text)
    .closest<HTMLElement>('[data-testid="crew-msg"]')!;

/** The options of the last openKeyboard call. */
function keyboard(phone: ReturnType<typeof fakePhone>['phone']): KeyboardOptions {
  return phone.openKeyboard.mock.calls.at(-1)![0];
}

/** Focuses the composer, types `text`, and taps Send. */
function post(phone: ReturnType<typeof fakePhone>['phone'], text: string) {
  fireEvent.click(screen.getByTestId('crew-composer'));
  act(() => keyboard(phone).onChange!(text));
  tap('Send');
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Crew', () => {
  it('opens a channel, sends, and gets a reaction and a reply', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0); // Bear, "Love it! 🙌", 👍
    const { phone } = renderApp(Crew);
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'light');

    click('general');
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'dark');
    expect(screen.getByText('7 members')).toBeInTheDocument();
    expect(screen.getByTestId('crew-composer')).toHaveTextContent('Message #general');

    fireEvent.click(screen.getByTestId('crew-composer'));
    expect(keyboard(phone)).toMatchObject({ enter: 'send', value: '' });
    act(() => keyboard(phone).onChange!('Hello crew'));
    expect(screen.getByTestId('crew-composer')).toHaveTextContent('Hello crew');
    let ret: string | void = undefined;
    act(() => {
      ret = keyboard(phone).onSubmit!('Hello crew');
    });
    expect(ret).toBe('');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(phone.setKbValue).toHaveBeenLastCalledWith('');
    expect(within(msgRow('Hello crew')).getByText('Me')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1400));
    expect(within(msgRow('Hello crew')).getByLabelText('👍 1')).toBeInTheDocument();
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(screen.getByLabelText('Bear is typing')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1800));
    expect(screen.queryByLabelText('Bear is typing')).toBeNull();
    expect(within(msgRow('Love it! 🙌')).getByText('Bear')).toBeInTheDocument();
    expect(phone.sound).toHaveBeenLastCalledWith('recv');
    expect(phone.notify).not.toHaveBeenCalled();

    const general = saved('sent').general as { who: string; text: string }[];
    expect(general.map((m) => [m.who, m.text])).toEqual([
      ['me', 'Hello crew'],
      ['bear', 'Love it! 🙌'],
    ]);
  });

  it('notifies a reply that lands in the background, unless muted or turned off', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    click('art-club');
    post(phone, 'Pretty!');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    expect(phone.notify).toHaveBeenCalledWith({
      app: 'crew',
      title: '#art-club',
      text: expect.stringMatching(/^\w+: /),
      intent: { chan: 'art-club', msg: expect.any(String) },
    });
    expect(phone.sound).not.toHaveBeenCalledWith('recv');

    phone.isActive.mockReturnValue(true);
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    click('Mute');
    expect(within(sheet()).getByRole('switch', { name: 'Mute' })).toBeChecked();
    pressBack('crew');
    finishSheet();
    expect(phone.sound).toHaveBeenLastCalledWith('toggle');
    expect(saved('muted')).toEqual(['art-club']);
    phone.notify.mockClear();
    post(phone, 'Again');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    expect(phone.notify).not.toHaveBeenCalled();

    // You → Notifications off silences every channel.
    phone.isActive.mockReturnValue(true);
    pressBack('crew');
    click('You');
    const notifications = screen.getByRole('switch', { name: 'Notifications' });
    fireEvent.click(notifications);
    expect(phone.sound).toHaveBeenLastCalledWith('toggle');
    expect(notifications).not.toBeChecked();
    click('Home');
    click('random');
    post(phone, 'Hi');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    expect(phone.notify).not.toHaveBeenCalled();
  });

  it('a reply after leaving marks the channel unread; its notification opens it', () => {
    vi.useFakeTimers();
    const { phone, pressBack, sendIntent } = renderApp(Crew);
    click('random');
    post(phone, 'Hi');
    expect(pressBack('crew')).toBe(true);
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(within(section('starred')).getByText('random').parentElement).not.toHaveClass('unread');
    act(() => vi.advanceTimersByTime(3200));
    expect(phone.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '#random',
        intent: { chan: 'random', msg: expect.any(String) },
      }),
    );
    expect(within(section('starred')).getByText('random').parentElement).toHaveClass('unread');

    const reply = saved('sent').random.at(-1);
    click('DMs');
    sendIntent({ chan: 'random', msg: reply.id, seq: 1 });
    const target = msgRow(reply.text);
    const flash = within(target).getByTestId('crew-message-flash');
    sendIntent({ chan: 'random', msg: reply.id, seq: 2 });
    expect(within(target).getByTestId('crew-message-flash')).not.toBe(flash);
    expect(screen.getByText('5 members')).toBeInTheDocument();
    pressBack('crew');
    expect(within(section('starred')).getByText('random').parentElement).not.toHaveClass('unread');
  });

  it('resumes normal scrolling when an attachment is sent directly after a jump', () => {
    const { sendIntent } = renderApp(Crew);
    sendIntent({ chan: 'general', msg: 'general:1', seq: 1 });
    const messages = screen.getByTestId('crew-messages');
    const pin = vi.fn();
    Object.defineProperties(messages, {
      scrollHeight: { value: 900 },
      scrollTop: { set: pin },
    });
    tap('Add to message');
    click('Photo');
    expect(pin).toHaveBeenLastCalledWith(900);
  });

  it('clears a background unread after returning to and leaving the retained channel', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    click('general');
    post(phone, 'Background reply');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    expect(saved('unread').general).toBe(1);
    phone.isActive.mockReturnValue(true);
    pressBack('crew');
    expect(saved('unread').general).toBeUndefined();
  });

  it('keeps independent reply timers and remembers read channels on a new mount', () => {
    vi.useFakeTimers();
    const { phone, pressBack, unmount } = renderApp(Crew);
    click('art-club');
    pressBack('crew');
    click('general');
    post(phone, 'First');
    act(() => vi.advanceTimersByTime(1000));
    pressBack('crew');
    click('random');
    post(phone, 'Second');
    act(() => vi.advanceTimersByTime(3200));
    const sent = saved('sent');
    expect(sent.general).toHaveLength(2);
    expect(sent.random).toHaveLength(2);
    expect(sent.general[0].reacts).toBeDefined();
    expect(sent.random[0].reacts).toBeDefined();
    unmount();

    renderApp(Crew);
    expect(within(section('channels')).getByText('art-club').parentElement).not.toHaveClass(
      'unread',
    );
  });

  it('opens the reaction sheet, saves messages, and counts and removes reactions', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    click('general');
    const text = 'Who brought the bubbles? 🫧';
    const row = msgRow(text);
    fireEvent.click(within(row).getByLabelText('Add reaction'));
    expect(screen.getByRole('dialog', { name: 'React to message' })).toBeInTheDocument();
    expect(pressBack('crew')).toBe(true);
    finishSheet();
    expect(screen.queryByTestId('crew-sheet')).toBeNull();

    fireEvent.click(within(row).getByText(text));
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }));
    expect(saved('saved')[0]).toBe('general:2');
    fireEvent.click(within(sheet()).getByRole('button', { name: /🎉/ }));
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(phone.vibrate).toHaveBeenLastCalledWith(10);
    finishSheet();
    expect(within(row).getByLabelText('🎉 1')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(within(row).getByLabelText('🙋 3'));
    expect(within(row).getByLabelText('🙋 4')).toHaveAttribute('aria-pressed', 'true');
    expect(saved('reactions')).toEqual({ 'general:2': ['🎉', '🙋'] });

    fireEvent.click(within(row).getByLabelText('🎉 1'));
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(saved('reactions')).toEqual({ 'general:2': ['🙋'] });
    act(() => vi.advanceTimersByTime(700));
    expect(within(row).queryByLabelText('🎉 1')).toBeNull();
    pressBack('crew');
    expect(screen.getByText('3 saved')).toBeInTheDocument();
    click('Saved');
    fireEvent.click(within(sheet()).getByText(text));
    expect(within(msgRow(text)).getByTestId('crew-message-flash')).toBeInTheDocument();
  });

  it('counts and clears real unreads and persists a checked to-do', () => {
    vi.useFakeTimers();
    const { phone, pressBack, unmount } = renderApp(Crew);
    expect(screen.getByText('4 new')).toBeVisible();
    click('Catch up');
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Done' }));
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(saved('unread')['art-club']).toBeUndefined();
    expect(screen.getByText('2 new')).toBeVisible();
    pressBack('crew');
    finishSheet();

    click('To-dos');
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Complete clean up toys' }));
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(saved('todos')).toEqual(['cleanup']);
    unmount();
    renderApp(Crew);
    expect(screen.getByText('All done')).toBeVisible();
  });

  it('clears the Activity badge for a visit and persists seen status when it ends', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { phone, pressBack } = renderApp(Crew);
    click('general');
    post(phone, 'Hello Activity');
    act(() => vi.advanceTimersByTime(3200));
    pressBack('crew');
    const tabs = () => within(screen.getByRole('navigation', { name: 'Crew tabs' }));
    const activity = () => tabs().getByRole('button', { name: /Activity/ });
    expect(within(activity()).getByLabelText('2 unread')).toBeInTheDocument();
    fireEvent.click(activity());
    expect(within(activity()).queryByLabelText('2 unread')).toBeNull();
    expect(screen.getByText('Bear replied in #general')).toBeInTheDocument();
    expect(screen.getByText('You: Hello Activity')).toBeInTheDocument();
    expect(saved('activity').filter((item: { seen: boolean }) => !item.seen)).toHaveLength(2);
    fireEvent.click(tabs().getByRole('button', { name: 'Home' }));
    expect(saved('activity').every((item: { seen: boolean }) => item.seen)).toBe(true);
  });

  it('records exposed Activity rows even if Crew unmounts before the next render', () => {
    vi.useFakeTimers();
    const { phone, unmount, pressBack } = renderApp(Crew);
    click('general');
    post(phone, 'Read this');
    pressBack('crew');
    click('Activity');
    act(() => vi.advanceTimersByTime(3200));
    expect(screen.getAllByLabelText('Unseen')).toHaveLength(2);
    unmount();
    expect(saved('activity').every((item: { seen: boolean }) => item.seen)).toBe(true);
  });

  it('captures new Activity that became visible after the shade closed', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    click('general');
    post(phone, 'Read after closing shade');
    pressBack('crew');
    click('Activity');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    phone.isActive.mockReturnValue(true);
    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Crew tabs' })).getByRole('button', {
        name: 'Home',
      }),
    );
    expect(saved('activity').every((item: { seen: boolean }) => item.seen)).toBe(true);
  });

  it('remembers Activity after the shade closes and the phone goes Home', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = fakePhone();
    const ui = (visible: boolean) => (
      <PhoneContext.Provider value={phone}>
        <AppVisibleContext.Provider value={visible}>
          <Crew phone={phone} sb={0} />
        </AppVisibleContext.Provider>
      </PhoneContext.Provider>
    );
    const { rerender } = render(ui(true));
    click('general');
    post(phone, 'Read before pressing phone Home');
    pressBack('crew');
    click('Activity');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    expect(saved('activity').filter((item: { seen: boolean }) => !item.seen)).toHaveLength(2);
    phone.isActive.mockReturnValue(true);
    act(() => vi.advanceTimersByTime(500));
    phone.isActive.mockReturnValue(false);
    rerender(ui(false));
    expect(saved('activity').every((item: { seen: boolean }) => item.seen)).toBe(true);
  });

  it('preserves activity that arrives while Crew is covered and opens via notification', () => {
    vi.useFakeTimers();
    const { phone, pressBack, sendIntent } = renderApp(Crew);
    click('general');
    post(phone, 'Activity behind Home');
    pressBack('crew');
    click('Activity');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    const reply = saved('sent').general.at(-1);
    phone.isActive.mockReturnValue(true);
    sendIntent({ chan: 'general', msg: reply.id, seq: 1 });
    pressBack('crew');
    const tab = within(screen.getByRole('navigation', { name: 'Crew tabs' })).getByRole('button', {
      name: /Activity/,
    });
    expect(within(tab).getByLabelText('2 unread')).toBeInTheDocument();
    expect(saved('activity').filter((item: { seen: boolean }) => !item.seen)).toHaveLength(2);
  });

  it('Back closes the sheet, then the channel, then the tab, then leaves', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    click('DMs');
    expect(screen.getByText('Direct messages')).toBeInTheDocument();
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'dark');
    click('Bunny');
    expect(screen.getByText('Active now')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    expect(within(sheet()).getByRole('button', { name: 'Me' })).toBeInTheDocument();

    expect(pressBack('crew')).toBe(true);
    expect(sheet()).toHaveAttribute('inert');
    finishSheet();
    expect(screen.queryByTestId('crew-sheet')).toBeNull();
    expect(pressBack('crew')).toBe(true);
    expect(screen.getByText('Direct messages')).toBeInTheDocument();
    expect(pressBack('crew')).toBe(true);
    expect(screen.getByText('toybox')).toBeInTheDocument();
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'light');
    expect(pressBack('crew')).toBe(false);
  });

  it('creates a channel with the pretend keyboard', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    tap('Add channel');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    click('Type a name');
    expect(keyboard(phone)).toMatchObject({ enter: 'done', max: 22, value: '' });

    click('Create');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Type a channel name ✏️');

    act(() => keyboard(phone).onChange!('Toy Box'));
    expect(screen.getByTestId('crew-new-name')).toHaveTextContent('#toy-box');
    act(() => {
      keyboard(phone).onSubmit!('Toy Box');
    });
    expect(phone.sound).toHaveBeenCalledWith('success');
    expect(phone.toast).toHaveBeenLastCalledWith('Created #toy-box 🎉');
    expect(sheet()).toHaveAttribute('inert');
    finishSheet();
    expect(screen.getByText('created this channel 🎉')).toBeInTheDocument();
    expect(screen.getByText('1 member')).toBeInTheDocument();
    expect(saved('channels')).toEqual([
      { id: 'toy-box', created: expect.any(String), createdAt: expect.any(Number) },
    ]);

    pressBack('crew');
    expect(within(section('channels')).getByText('toy-box')).toBeInTheDocument();

    // A name that already exists just opens that channel.
    tap('Add channel');
    click('Type a name');
    act(() => keyboard(phone).onChange!('Art Club'));
    click('Create');
    expect(screen.getByText('3 members')).toBeInTheDocument();
    expect(saved('channels')).toHaveLength(1);
  });

  it('#announcements lets the child react with no composer', () => {
    const { phone } = renderApp(Crew);
    click('announcements');
    expect(screen.queryByTestId('crew-composer')).toBeNull();
    expect(screen.getByText('Only grown-ups post here', { exact: false })).toBeInTheDocument();
    const newest = msgRow('set the channel topic: Be kind, share toys, and have fun 🌈');
    fireEvent.click(screen.getByRole('button', { name: 'React 🎉' }));
    expect(within(newest).getByLabelText('🎉 1')).toHaveAttribute('aria-pressed', 'true');
    expect(phone.toast).not.toHaveBeenCalled();
    click('Toy Cleanup Party · Fri 3:00 PM');
    expect(screen.getByTestId('crew-picture-viewer')).toBeInTheDocument();
    expect(phone.toast).not.toHaveBeenCalled();
  });

  it('searches channels, DMs and messages', () => {
    const { phone, pressBack } = renderApp(Crew);
    click('Search');
    expect(screen.getByText('art-club')).toBeInTheDocument(); // recent
    fireEvent.click(screen.getByTestId('crew-search'));
    expect(keyboard(phone)).toMatchObject({ enter: 'search', max: 30, value: '' });
    act(() => keyboard(phone).onChange!('moon'));
    expect(screen.getByText('Froggy in #show-and-tell')).toBeInTheDocument();
    act(() => keyboard(phone).onChange!('bear'));
    expect(screen.queryByText('Froggy in #show-and-tell')).toBeNull();
    click('Bear');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(screen.getByText('Want to build a block tower later? 🧱')).toBeInTheDocument();
    pressBack('crew');
    expect(screen.getByTestId('crew-search')).toHaveTextContent('bear');
  });

  it('stars a channel and collapses a section, and remembers both', () => {
    vi.useFakeTimers();
    const { phone, pressBack, unmount } = renderApp(Crew);
    click('snacks');
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    click('Star');
    expect(within(sheet()).getByRole('switch', { name: 'Star' })).toBeChecked();
    expect(phone.toast).not.toHaveBeenCalled();
    expect(saved('starred')).toEqual(['general', 'random', 'snacks']);
    pressBack('crew');
    finishSheet();
    pressBack('crew');
    expect(within(section('starred')).getByText('snacks')).toBeInTheDocument();
    expect(within(section('channels')).queryByText('snacks')).toBeNull();

    tap('Collapse Direct messages');
    expect(within(section('dms')).queryByRole('button', { name: 'Bear' })).toBeNull();
    expect(saved('sections')).toEqual({ starred: true, channels: true, dms: false });
    unmount();

    renderApp(Crew);
    expect(within(section('starred')).getByText('snacks')).toBeInTheDocument();
    expect(within(section('dms')).queryByRole('button', { name: 'Bear' })).toBeNull();
    expect(within(section('dms')).getByRole('button', { name: /Bunny/ })).toBeVisible();
    tap('Expand Direct messages');
    expect(within(section('dms')).getByText('Bear')).toBeInTheDocument();
  });

  it('the compose button opens a channel with the keyboard up only once', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Crew);
    tap('New message');
    expect(sheet()).toHaveTextContent('New message to…');
    expect(within(sheet()).queryByText('announcements')).toBeNull();
    fireEvent.click(within(sheet()).getByText('Owl'));
    expect(sheet()).toHaveAttribute('inert');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    finishSheet();
    act(() => vi.advanceTimersByTime(80));
    expect(keyboard(phone)).toMatchObject({ enter: 'send' });
    expect(screen.getByTestId('crew-composer')).not.toHaveTextContent('Message Owl');
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    pressBack('crew');
    finishSheet();
    act(() => vi.advanceTimersByTime(80));
    expect(phone.openKeyboard).toHaveBeenCalledTimes(1);
  });

  it('sends a local drawing without losing the draft and opens it from the Files screen', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { phone, pressBack } = renderApp(Crew);
    click('general');
    fireEvent.click(screen.getByTestId('crew-composer'));
    act(() => keyboard(phone).onChange!('A draft to keep'));
    tap('Add to message');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    click('Drawing');
    expect(sheet()).toHaveAttribute('inert');
    expect(screen.getByText('I drew this!')).toBeInTheDocument();
    expect(screen.getByTestId('crew-composer')).toHaveTextContent('A draft to keep');
    expect(saved('sent').general[0].card.title).toBe('sunshine.png');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    finishSheet();
    pressBack('crew');
    click('You');
    fireEvent.click(screen.getByRole('button', { name: /Files.*3/ }));
    const files = screen.getByTestId('crew-files');
    expect(files).toHaveTextContent('sunshine.png');
    fireEvent.click(within(files).getByRole('button', { name: /sunshine.png/ }));
    const viewer = screen.getByTestId('crew-picture-viewer');
    expect(viewer).toHaveTextContent('sunshine.png');
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'light');
    fireEvent.click(within(viewer).getByLabelText('Add reaction'));
    fireEvent.click(within(sheet()).getByRole('button', { name: /🎉/ }));
    finishSheet();
    expect(within(viewer).getByLabelText('🎉 1')).toHaveAttribute('aria-pressed', 'true');
    expect(pressBack('crew')).toBe(true);
    act(() => vi.advanceTimersByTime(310));
    expect(screen.queryByTestId('crew-picture-viewer')).toBeNull();
    expect(screen.getByTestId('crew-files')).toBeVisible();
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'dark');
  });

  it('returns focus to the You Files button when leaving Files', () => {
    const { pressBack } = renderApp(Crew);
    click('You');
    const trigger = screen.getByRole('button', { name: /Files/ });
    trigger.focus();
    fireEvent.click(trigger);
    expect(
      within(screen.getByTestId('crew-files')).getByRole('button', { name: 'Back' }),
    ).toHaveFocus();
    pressBack('crew');
    expect(screen.queryByTestId('crew-files')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('persists the You Notifications switch across Crew mounts', () => {
    const { unmount } = renderApp(Crew);
    click('You');
    const notifications = screen.getByRole('switch', { name: 'Notifications' });
    expect(notifications).toBeChecked();
    fireEvent.click(notifications);
    expect(saved('notif')).toBe(false);
    unmount();
    renderApp(Crew);
    click('You');
    expect(screen.getByRole('switch', { name: 'Notifications' })).not.toBeChecked();
  });

  it('sends keyboard GIFs and stickers without replacing the typed draft', () => {
    const { phone, pressBack, unmount } = renderApp(Crew);
    click('Bear');
    fireEvent.click(screen.getByTestId('crew-composer'));
    const kb = keyboard(phone);
    act(() => kb.onChange!('My draft'));
    act(() =>
      kb.onRich!({
        type: 'gif',
        emoji: '🐶',
        bg: '#ffe0b2',
        anim: 'kb-bounce .8s ease-in-out infinite',
      }),
    );
    act(() => kb.onRich!({ type: 'sticker', emoji: '🦖' }));
    expect(screen.getByTestId('crew-composer')).toHaveTextContent('My draft');
    expect(screen.getByRole('button', { name: '🐶 Sticker' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '🦖 Sticker' })).toBeInTheDocument();
    expect(saved('sent')['dm-bear'][0]).toMatchObject({ text: '', sticker: { emoji: '🐶' } });
    pressBack('crew');
    click('DMs');
    expect(screen.getByText('You: 🦖 Sticker')).toBeInTheDocument();

    unmount();
    const { phone: fresh } = renderApp(Crew);
    click('Search');
    fireEvent.click(screen.getByTestId('crew-search'));
    act(() => keyboard(fresh).onChange!('sticker'));
    expect(screen.getAllByText('Sticker', { exact: false }).length).toBeGreaterThan(1);
  });

  it('shows the current status on posts, persists recent places, and opens all six workspace DMs', () => {
    vi.useFakeTimers();
    const { phone, pressBack, unmount } = renderApp(Crew);
    const statusButton = screen.getByRole('button', { name: 'Set a status' });
    fireEvent.click(statusButton);
    click('Napping');
    expect(within(sheet()).getByRole('button', { name: 'Napping' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(phone.toast).not.toHaveBeenCalled();
    expect(statusButton).toHaveTextContent('😴');
    act(() => vi.advanceTimersByTime(250));
    finishSheet();
    click('toybox');
    expect(within(sheet()).getAllByRole('button')).toHaveLength(6);
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Panda' }));
    finishSheet();
    expect(screen.getByTestId('crew-composer')).toHaveTextContent('Message Panda');
    post(phone, 'Hi Panda');
    expect(msgRow('Hi Panda')).toHaveTextContent('😴');
    pressBack('crew');
    click('snacks');
    pressBack('crew');
    tap('Recent');
    expect(
      within(sheet())
        .getAllByRole('button')
        .slice(0, 2)
        .map((button) => button.textContent),
    ).toEqual(['🍎snacks', '🐼Panda']);
    unmount();

    renderApp(Crew);
    expect(screen.getByRole('button', { name: 'Set a status' })).toHaveTextContent('😴');
    click('Search');
    expect(screen.getByText('Panda')).toBeInTheDocument();
  });

  it('creates a pictured channel, then leaves it with confirmation and clears its navigation state', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Crew);
    tap('Add channel');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    click('dinos');
    finishSheet();
    expect(saved('channels')).toEqual([
      expect.objectContaining({ id: 'dinos', e: '🦖', bg: '#dcf5d4' }),
    ]);
    post(phone, 'Old doodle');
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    click('Mute');
    click('Star');
    click('Leave channel');
    expect(within(sheet()).getByText('Leave #dinos?')).toBeVisible();
    click('Leave');
    finishSheet();
    expect(saved('channels')).toEqual([]);
    expect(saved('recent')).not.toContain('dinos');
    expect(saved('muted')).not.toContain('dinos');
    expect(saved('starred')).not.toContain('dinos');
    expect(screen.getByText('toybox')).toBeInTheDocument();
    tap('Add channel');
    click('dinos');
    finishSheet();
    expect(screen.queryByText('Old doodle')).not.toBeInTheDocument();
  });
});
