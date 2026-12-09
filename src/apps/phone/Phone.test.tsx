import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppProps, CallLogEntry, KeyboardOptions } from '@/shell/phone/types';
import { CallLogContext } from '@/shell/phone/context';
import { fakePhone, renderApp } from '@/test/renderApp';
import type { PhoneIntent } from './types';
import Phone from './index';

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const dial = (digits: string) => {
  for (const d of digits) tap(d);
};
const number = () => screen.getByTestId('phone-number').textContent;

/** The options of the last openKeyboard call. */
function keyboard(phone: ReturnType<typeof fakePhone>['phone']): KeyboardOptions {
  return phone.openKeyboard.mock.calls.at(-1)![0];
}

/** Phone with the shell's call log provided, as PhoneShell does. */
function withLog(log: CallLogEntry[]) {
  return function PhoneWithLog(props: AppProps<PhoneIntent>) {
    return (
      <CallLogContext.Provider value={log}>
        <Phone {...props} />
      </CallLogContext.Provider>
    );
  };
}

const logEntry = (over: Partial<CallLogEntry>): CallLogEntry => ({
  name: 'Someone',
  bg: '#5c9dff',
  label: 'S',
  emoji: false,
  dir: 'out',
  video: false,
  at: Date.now(),
  ...over,
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Phone', () => {
  it('dials with DTMF tones, formats the number and matches a contact', () => {
    const { phone } = renderApp(Phone);
    dial('5552014477');
    expect(phone.sound).toHaveBeenCalledWith('dtmf-5');
    expect(phone.vibrate).toHaveBeenCalledWith(8);
    expect(number()).toBe('(555) 201-4477');
    expect(screen.getByText('Mommy')).toBeInTheDocument();

    tap('Call');
    expect(phone.call).toHaveBeenLastCalledWith({
      id: 'mom',
      name: 'Mommy',
      bg: '#ff7aa2',
      initial: 'M',
      video: false,
    });

    tap('Backspace');
    expect(phone.sound).toHaveBeenLastCalledWith('key');
    expect(number()).toBe('(555) 201-447');
    expect(screen.queryByText('Mommy')).toBeNull();
    expect(screen.getByText('Add to Contacts')).toBeInTheDocument();
    tap('Video call');
    expect(phone.call).toHaveBeenLastCalledWith({
      name: '(555) 201-447',
      bg: '#8a94a6',
      initial: '#',
      video: true,
    });
  });

  it('Call with nothing typed asks for a number', () => {
    const { phone } = renderApp(Phone);
    tap('Call');
    expect(phone.toast).toHaveBeenCalledWith('Type a number to call 📞');
    expect(phone.call).not.toHaveBeenCalled();
  });

  it('Call with nothing typed fills in the last contact from the call log', () => {
    const { phone } = renderApp(withLog([logEntry({ id: 'dad' })]));
    tap('Call');
    expect(number()).toBe('(555) 201-8810');
    expect(phone.call).not.toHaveBeenCalled();
  });

  it('Recents shows this session’s calls above the pretend history', () => {
    const log = [
      logEntry({ name: '(555) 123-4567', bg: '#8a94a6', label: '#' }),
      logEntry({ id: 'bear', name: 'Bear', label: '🐻', emoji: true, video: true }),
    ];
    const { phone } = renderApp(withLog(log));
    click('Recents');
    const subs = screen.getAllByText(/^(Mobile|Video) · /).map((n) => n.textContent);
    expect(subs.slice(0, 3)).toEqual([
      'Mobile · Just now',
      'Video · Just now',
      'Mobile · Yesterday',
    ]);

    click('(555) 123-4567');
    expect(phone.toast).toHaveBeenCalledWith('Unknown number');
    tap('Video call Bear');
    expect(phone.call).toHaveBeenLastCalledWith({
      id: 'bear',
      name: 'Bear',
      bg: '#ffe2b8',
      emoji: '🐻',
      video: true,
    });

    click('Grandma');
    expect(screen.getByTestId('phone-detail')).toHaveTextContent('Lullaby');
  });

  it('Contacts: favorites quick-dial, search, and a contact’s actions', () => {
    const { phone, pressBack } = renderApp(Phone);
    click('Contacts');
    tap('Call Daddy');
    expect(phone.call).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'dad' }));

    fireEvent.click(screen.getByTestId('phone-search'));
    expect(keyboard(phone)).toMatchObject({ enter: 'search', max: 30, value: '' });
    act(() => keyboard(phone).onChange!('zzz'));
    expect(screen.getByText('No contacts found')).toBeInTheDocument();
    act(() => keyboard(phone).onChange!('bun'));
    expect(screen.queryByText('Favorites')).toBeNull();
    expect(screen.queryByText('Bear')).toBeNull();

    click('Bunny');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    click('Message');
    expect(phone.open).toHaveBeenCalledWith('chatter', { chat: 'bunny' });
    click('Little Lamb');
    expect(phone.toast).toHaveBeenLastCalledWith('🎵 Playing ringtone');
    expect(phone.playTune).toHaveBeenCalledWith('lamb', expect.any(Function));

    // Back: detail (stops its ringtone) -> clear search -> Keypad -> home.
    expect(pressBack('phone')).toBe(true);
    expect(phone.stopTune).toHaveBeenCalled();
    expect(screen.getByTestId('phone-search')).toHaveTextContent('bun');
    expect(pressBack('phone')).toBe(true);
    expect(screen.getByText('Bear')).toBeInTheDocument();
    expect(pressBack('phone')).toBe(true);
    expect(screen.getByTestId('phone-number')).toBeInTheDocument();
    expect(pressBack('phone')).toBe(false);
  });

  it('a contact with no chat gets a pretend message', () => {
    const { phone } = renderApp(Phone, { intent: { contact: 'pizza', seq: 1 } });
    click('Message');
    expect(phone.open).not.toHaveBeenCalled();
    expect(phone.toast).toHaveBeenCalledWith('Message sent to Pizza Place 💬');
    click('Not set');
    expect(phone.toast).toHaveBeenLastCalledWith('No birthday saved');
  });

  it('toggles a favorite and remembers it', () => {
    const { phone, pressBack } = renderApp(Phone, { intent: { contact: 'auntie', seq: 1 } });
    tap('Add to favorites');
    expect(phone.toast).toHaveBeenCalledWith('Added to favorites ⭐');
    expect(JSON.parse(localStorage.getItem('phoney:phone.favorites')!).d).toEqual({
      auntie: true,
    });
    expect(screen.getByLabelText('Remove from favorites')).toBeInTheDocument();
    pressBack('phone');
    click('Contacts');
    expect(screen.getByLabelText('Call Auntie')).toBeInTheDocument();
  });

  it('adds a contact from the keypad with an animal picture', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Phone);
    dial('1234');
    click('Add to Contacts');
    expect(phone.openKeyboard).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(60));
    expect(keyboard(phone)).toMatchObject({ enter: 'done', max: 24, value: '' });

    click('Save');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Type a name first ✏️');

    act(() => keyboard(phone).onChange!('Zebra'));
    expect(screen.getByTestId('phone-name')).toHaveTextContent('Zebra');
    fireEvent.click(within(screen.getByTestId('phone-avatars')).getByText('🦊'));
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    click('Save');
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(phone.toast).toHaveBeenLastCalledWith('Saved Zebra 🦊');
    expect(screen.getByTestId('phone-detail')).toHaveTextContent('(123) 4');

    const saved = JSON.parse(localStorage.getItem('phoney:phone.contacts')!).d;
    expect(saved).toEqual([expect.objectContaining({ name: 'Zebra', emoji: '🦊', num: '1234' })]);

    pressBack('phone');
    expect(number()).toBe('');
    dial('1234');
    expect(screen.getByText('Zebra')).toBeInTheDocument();
  });

  it('Back from New contact closes the keyboard and saves nothing', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Phone);
    click('Contacts');
    tap('New contact');
    act(() => vi.advanceTimersByTime(60));
    act(() => keyboard(phone).onChange!('Zed'));
    expect(pressBack('phone')).toBe(true);
    expect(phone.closeKeyboard).toHaveBeenCalled();
    expect(screen.getByText('Favorites')).toBeInTheDocument();
    expect(screen.queryByText('Zed')).toBeNull();
    expect(localStorage.getItem('phoney:phone.contacts')).toBeNull();
  });

  it('restores saved contacts, and ignores corrupt ones', () => {
    const zebra = {
      id: 'c1',
      name: 'Zebra',
      emoji: '🦓',
      bg: '#eee',
      num: '5550001111',
      tune: 'bus',
    };
    localStorage.setItem('phoney:phone.contacts', JSON.stringify({ v: 1, d: [zebra] }));
    const first = renderApp(Phone);
    click('Contacts');
    expect(screen.getByText('Zebra')).toBeInTheDocument();
    first.unmount();

    localStorage.setItem('phoney:phone.contacts', JSON.stringify({ v: 1, d: [{ id: 'c1' }] }));
    renderApp(Phone);
    click('Contacts');
    expect(screen.queryByText('Zebra')).toBeNull();
    expect(screen.getByText('Auntie')).toBeInTheDocument();
  });

  it('the ⋮ menu pastes a number, and Back closes it first', () => {
    const { phone, pressBack } = renderApp(Phone);
    tap('More options');
    expect(screen.getByTestId('phone-menu')).toBeInTheDocument();
    expect(pressBack('phone')).toBe(true);
    expect(screen.queryByTestId('phone-menu')).toBeNull();

    tap('More options');
    click('Paste number');
    expect(number()).toBe('(555) 318-2290');
    expect(screen.getByText('Grandma')).toBeInTheDocument();

    tap('More options');
    click('Speed dial');
    expect(phone.toast).toHaveBeenLastCalledWith('Tap a favorite to call fast ⭐');
    expect(screen.getByText('Favorites')).toBeInTheDocument();
  });

  it('opens on the tab or contact an intent asks for', () => {
    const { sendIntent } = renderApp(Phone, { intent: { tab: 'recents', seq: 1 } });
    expect(screen.getAllByText('Recents')).toHaveLength(2); // header + tab
    sendIntent({ contact: 'kitty', seq: 2 });
    expect(screen.getByTestId('phone-detail')).toHaveTextContent('Itsy Bitsy Spider');
    sendIntent({ contact: 'nobody', seq: 3 });
    expect(screen.getByTestId('phone-detail')).toHaveTextContent('Kitty');
  });
});
