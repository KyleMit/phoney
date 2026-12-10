import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { fakePhone, renderApp } from '@/test/renderApp';
import Crew from './index';

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const saved = (name: string) => JSON.parse(localStorage.getItem(`phoney:crew.${name}`)!).d;
const sheet = () => screen.getByTestId('crew-sheet');
const section = (key: string) => screen.getByTestId(`crew-section-${key}`);
/** The message row containing `text`. */
const msgRow = (text: string) =>
  screen.getByText(text).closest<HTMLElement>('[data-testid="crew-msg"]')!;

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

    act(() => vi.advanceTimersByTime(1800));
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
    expect(phone.sound).toHaveBeenLastCalledWith('toggle');
    expect(saved('muted')).toEqual(['art-club']);
    phone.notify.mockClear();
    post(phone, 'Again');
    phone.isActive.mockReturnValue(false);
    act(() => vi.advanceTimersByTime(3200));
    expect(phone.notify).not.toHaveBeenCalled();

    // More -> Notifications off silences every channel.
    phone.isActive.mockReturnValue(true);
    pressBack('crew');
    click('More');
    click('Notifications');
    expect(phone.sound).toHaveBeenLastCalledWith('toggle');
    expect(screen.getByText('Off')).toBeInTheDocument();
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

  it('adds, counts and removes reactions, and remembers them', () => {
    const { phone, pressBack } = renderApp(Crew);
    click('general');
    const row = msgRow('Who brought the bubbles? 🫧');
    fireEvent.click(within(row).getByLabelText('Add reaction'));
    expect(screen.getByTestId('crew-picker')).toBeInTheDocument();
    expect(pressBack('crew')).toBe(true);
    expect(screen.queryByTestId('crew-picker')).toBeNull();

    fireEvent.click(within(row).getByLabelText('Add reaction'));
    fireEvent.click(within(screen.getByTestId('crew-picker')).getByText('🎉'));
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(phone.vibrate).toHaveBeenLastCalledWith(10);
    expect(screen.queryByTestId('crew-picker')).toBeNull();
    expect(within(row).getByLabelText('🎉 1')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(within(row).getByLabelText('🙋 3'));
    expect(within(row).getByLabelText('🙋 4')).toHaveAttribute('aria-pressed', 'true');
    expect(saved('reactions')).toEqual({ 'general:2': ['🎉', '🙋'] });

    fireEvent.click(within(row).getByLabelText('🎉 1'));
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(within(row).queryByLabelText('🎉 1')).toBeNull();
    expect(saved('reactions')).toEqual({ 'general:2': ['🙋'] });
  });

  it('Back closes the sheet, then the channel, then the tab, then leaves', () => {
    const { phone, pressBack } = renderApp(Crew);
    click('DMs');
    expect(screen.getByText('Direct messages')).toBeInTheDocument();
    expect(phone.setTone).toHaveBeenLastCalledWith('crew', 'dark');
    click('Bunny');
    expect(screen.getByText('Active now')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    expect(sheet()).toHaveTextContent('2 members');

    expect(pressBack('crew')).toBe(true);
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
    act(() => vi.advanceTimersByTime(40));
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
    expect(screen.queryByTestId('crew-sheet')).toBeNull();
    act(() => vi.advanceTimersByTime(50));
    expect(screen.getByText('created this channel 🎉')).toBeInTheDocument();
    expect(screen.getByText('1 member')).toBeInTheDocument();
    expect(saved('channels')).toEqual([{ id: 'toy-box', created: expect.any(String) }]);

    pressBack('crew');
    expect(within(section('channels')).getByText('toy-box')).toBeInTheDocument();

    // A name that already exists just opens that channel.
    tap('Add channel');
    act(() => vi.advanceTimersByTime(40));
    act(() => keyboard(phone).onChange!('Art Club'));
    click('Create');
    expect(screen.getByText('3 members')).toBeInTheDocument();
    expect(saved('channels')).toHaveLength(1);
  });

  it('#announcements is read-only; its link card toasts', () => {
    const { phone } = renderApp(Crew);
    click('announcements');
    expect(screen.queryByTestId('crew-composer')).toBeNull();
    expect(screen.getByText('Only some people can post.')).toBeInTheDocument();
    tap('Who can post');
    expect(phone.toast).toHaveBeenLastCalledWith('Only grown-ups can post here 📣');
    click('Toy Cleanup Party · Fri 3:00 PM');
    expect(phone.toast).toHaveBeenLastCalledWith('Toy Cleanup Party · Fri 3:00 PM');
  });

  it('searches channels, DMs and messages', () => {
    const { phone, pressBack } = renderApp(Crew);
    click('Search');
    expect(screen.getByText('#art-club')).toBeInTheDocument(); // recent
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
    const { phone, pressBack, unmount } = renderApp(Crew);
    click('snacks');
    fireEvent.click(screen.getByTestId('crew-channel-info'));
    click('Star channel');
    expect(phone.toast).toHaveBeenLastCalledWith('Starred ⭐');
    expect(saved('starred')).toEqual(['general', 'random', 'snacks']);
    pressBack('crew');
    expect(within(section('starred')).getByText('snacks')).toBeInTheDocument();
    expect(within(section('channels')).queryByText('snacks')).toBeNull();

    tap('Collapse Direct messages');
    expect(within(section('dms')).queryByText('Bear')).toBeNull();
    expect(saved('sections')).toEqual({ starred: true, channels: true, dms: false });
    unmount();

    renderApp(Crew);
    expect(within(section('starred')).getByText('snacks')).toBeInTheDocument();
    expect(within(section('dms')).queryByText('Bear')).toBeNull();
    tap('Expand Direct messages');
    expect(within(section('dms')).getByText('Bear')).toBeInTheDocument();
  });

  it('the compose button opens a channel with the keyboard up', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Crew);
    tap('New message');
    expect(sheet()).toHaveTextContent('New message to…');
    expect(within(sheet()).queryByText('announcements')).toBeNull();
    fireEvent.click(within(sheet()).getByText('Owl'));
    expect(screen.queryByTestId('crew-sheet')).toBeNull();
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(80));
    expect(keyboard(phone)).toMatchObject({ enter: 'send' });
    expect(screen.getByTestId('crew-composer')).not.toHaveTextContent('Message Owl');
  });

  it('attachments send straight away', () => {
    const { phone } = renderApp(Crew);
    click('general');
    tap('Add to message');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    click('Drawing');
    expect(screen.queryByTestId('crew-sheet')).toBeNull();
    expect(screen.getByText('🎨 I drew a rainbow 🌈')).toBeInTheDocument();
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
  });

  it('header sheets: status, workspace and quick cards', () => {
    const { phone } = renderApp(Crew);
    tap('Set a status');
    click('Napping');
    expect(phone.toast).toHaveBeenLastCalledWith('Status: 😴 Napping');
    expect(screen.getByLabelText('Set a status')).toHaveTextContent('😴');

    click('toybox');
    click('Add a workspace');
    expect(phone.toast).toHaveBeenLastCalledWith('One workspace is plenty 😊');
    fireEvent.click(screen.getByTestId('crew-scrim'));
    expect(screen.queryByTestId('crew-sheet')).toBeNull();

    click('Catch up');
    click('Panda in #snacks');
    expect(screen.getByText('Today’s snack: apple slices and cheese 🍎🧀')).toBeInTheDocument();
  });

  it('restores saved messages, reactions and channels, and ignores corrupt ones', () => {
    const put = (name: string, d: unknown) =>
      localStorage.setItem(`phoney:crew.${name}`, JSON.stringify({ v: 1, d }));
    put('sent', { general: [{ id: 'x1', who: 'me', text: 'Saved hello', time: '9:00 AM' }] });
    put('reactions', { 'general:1': ['❤️'] });
    put('channels', [{ id: 'fort', created: '8:00 AM' }]);
    const first = renderApp(Crew);
    expect(within(section('channels')).getByText('fort')).toBeInTheDocument();
    click('general');
    expect(screen.getByText('Saved hello')).toBeInTheDocument();
    expect(within(msgRow('Good morning everyone! ☀️')).getByLabelText('❤️ 1')).toBeInTheDocument();
    first.unmount();

    put('sent', { general: 'nope' });
    put('channels', [{ id: 'Not A Slug', created: '8:00 AM' }]);
    renderApp(Crew);
    expect(within(section('channels')).queryByText('Not A Slug')).toBeNull();
    click('general');
    expect(screen.queryByText('Saved hello')).toBeNull();
    expect(screen.getByText('Me!! They are in the red bin')).toBeInTheDocument();
  });

  it('pending replies are dropped when Crew closes', () => {
    vi.useFakeTimers();
    const { phone, unmount } = renderApp(Crew);
    click('general');
    post(phone, 'Bye');
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(phone.notify).not.toHaveBeenCalled();
    expect(phone.sound).not.toHaveBeenCalledWith('recv');
  });
});
