import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppVisibleContext, PhoneContext } from '@/shell/phone/context';
import { fakePhone, renderApp } from '@/test/renderApp';
import { LINES } from './data/lines';
import Mochi from './index';

const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const click = (text: string) => fireEvent.click(screen.getByText(text));
const text = (id: string) => screen.getByTestId(id).textContent;
const socks = () => text('mochi-socks');
const say = () => screen.queryByTestId('mochi-say')?.textContent;
const timer = () => screen.queryByTestId('mochi-timer')?.textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const save = (name: string, d: unknown) =>
  localStorage.setItem(`phoney:mochi.${name}`, JSON.stringify({ v: 1, d }));
const saved = (name: string) => JSON.parse(localStorage.getItem(`phoney:mochi.${name}`)!).d;

/** Mochi in an app layer the test can hide and show, as the shell does. */
function renderInLayer(phone = fakePhone()) {
  const ui = (visible: boolean) => (
    <PhoneContext.Provider value={phone.phone}>
      <AppVisibleContext.Provider value={visible}>
        <Mochi phone={phone.phone} sb={0} />
      </AppVisibleContext.Provider>
    </PhoneContext.Provider>
  );
  const r = render(ui(true));
  return { ...phone, setVisible: (v: boolean) => r.rerender(ui(v)) };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Mochi', () => {
  it('jumps and talks when tapped; + adds socks and scarves; 🧹 sparkles', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Mochi);
    tap('Mochi');
    expect(phone.sound).toHaveBeenLastCalledWith('boing');
    expect(phone.vibrate).toHaveBeenLastCalledWith(15);
    expect(LINES).toContain(say());
    advance(2200);
    expect(say()).toBeUndefined();

    tap('Add a sock');
    tap('Add a scarf');
    expect(phone.sound).toHaveBeenLastCalledWith('coin');
    expect(socks()).toBe('16');
    expect(text('mochi-scarves')).toBe('1');
    expect(saved('wallet')).toEqual({ socks: 16, scarves: 1 });

    tap('Clean');
    expect(phone.sound).toHaveBeenLastCalledWith('whoosh');
    expect(say()).toBe('Sparkly clean! ✨');
    expect(screen.getAllByText('✨')).toHaveLength(14);
    advance(1800);
    expect(screen.queryAllByText('✨')).toHaveLength(0);
  });

  it('buys from the shop and the item appears in the room', () => {
    const { phone } = renderApp(Mochi);
    tap('Shop');
    expect(screen.getByText('Shop 🏪')).toBeInTheDocument();
    tap('Buy Plant');
    expect(phone.toast).toHaveBeenLastCalledWith('Plant is already in your room!');

    tap('Buy Couch');
    expect(phone.sound).toHaveBeenLastCalledWith('coin');
    expect(phone.toast).toHaveBeenLastCalledWith('Bought Couch! 🛋️');
    expect(screen.queryByTestId('mochi-sheet')).toBeNull();
    expect(socks()).toBe('5');
    expect(say()).toBe('Ooh, I love it! 😍');
    expect(saved('room')).toEqual({ owned: ['plant', 'couch'], garden: false });

    tap('Couch');
    expect(phone.sound).toHaveBeenLastCalledWith('boing');
    expect(say()).toBe('Couch! 🛋️');

    tap('Shop');
    expect(screen.getByLabelText('Buy Couch')).toHaveTextContent('Owned ✓');
    tap('Buy Robot');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Need more 🧦! Try focusing');
    expect(screen.getByTestId('mochi-sheet')).toBeInTheDocument();
  });

  it('FOCUS! counts down and pays out socks when the time is up', () => {
    vi.useFakeTimers();
    const { phone } = renderApp(Mochi);
    click('FOCUS!');
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(text('mochi-banner')).toBe('MOCHI IS FOCUSING… 📚');
    expect(say()).toBe('Let’s do this! 💪');
    expect(timer()).toBe('1:00');
    advance(15_000);
    expect(timer()).toBe('0:45');
    tap('Mochi');
    expect(say()).toBe('Shh… I’m focusing 🤫');
    click('GIVE UP'); // left open: finishing closes it, there's nothing to give up

    advance(45_000);
    expect(timer()).toBeUndefined();
    expect(screen.queryByTestId('mochi-sheet')).toBeNull();
    expect(screen.getByText('FOCUS!')).toBeInTheDocument();
    expect(socks()).toBe('20');
    expect(text('mochi-banner')).toBe('GREAT FOCUS! +5 🧦');
    expect(say()).toBe('We did it!! 🎉');
    expect(phone.vibrate).toHaveBeenLastCalledWith([80, 60, 80]);
    expect(screen.getAllByTestId('mochi-drop')).toHaveLength(24);
    expect(phone.notify).not.toHaveBeenCalled();
    expect(saved('progress')).toEqual({ sessions: 1, earned: 5, focus: null });

    advance(4200);
    expect(screen.queryAllByTestId('mochi-drop')).toHaveLength(0);
    tap('Stats');
    expect(screen.getByText('Focus times').previousSibling).toHaveTextContent('1');
    expect(screen.getByText('Socks earned').previousSibling).toHaveTextContent('5');
  });

  it('finishes while hidden: the countdown pauses, the reward and a notification still arrive', () => {
    vi.useFakeTimers();
    const layer = renderInLayer(fakePhone({ isActive: vi.fn(() => false) }));
    click('FOCUS!');
    layer.setVisible(false);
    advance(30_000);
    expect(timer()).toBe('1:00'); // not ticking while hidden
    layer.setVisible(true);
    advance(1);
    expect(timer()).toBe('0:30'); // caught up from the clock
    layer.setVisible(false);
    advance(30_000);
    expect(socks()).toBe('20');
    expect(layer.phone.notify).toHaveBeenCalledWith({
      app: 'mochi',
      title: 'Mochi',
      text: 'Focus time is done! +5 🧦',
    });
  });

  it('a session that ran out while the screen was off finishes when it comes back', () => {
    vi.useFakeTimers();
    renderApp(Mochi);
    click('FOCUS!');
    vi.setSystemTime(Date.now() + 10 * 60_000); // the clock moved on; no timer fired
    expect(socks()).toBe('15');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(socks()).toBe('20');
    expect(timer()).toBeUndefined();
  });

  it('GIVE UP asks first; Back closes the sheet before leaving the app', () => {
    const { phone, pressBack } = renderApp(Mochi);
    click('FOCUS!');
    click('GIVE UP');
    expect(screen.getByText('Give up?')).toBeInTheDocument();
    expect(pressBack('mochi')).toBe(true);
    expect(screen.queryByTestId('mochi-sheet')).toBeNull();

    click('GIVE UP');
    click('Keep going!');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(screen.queryByTestId('mochi-sheet')).toBeNull();
    expect(timer()).toBe('1:00');

    click('GIVE UP');
    click('Give up (Mochi will be sad)');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(timer()).toBeUndefined();
    expect(text('mochi-banner')).toBe('MOCHI NEEDS HELP FOCUSING');
    expect(say()).toBe('Aww… next time 🥺');
    expect(saved('progress').focus).toBeNull();
    expect(pressBack('mochi')).toBe(false);
  });

  it('the door stays locked until the third focus session, then opens the garden', () => {
    vi.useFakeTimers();
    save('progress', { sessions: 2, earned: 10, focus: null });
    save('settings', { focusSecs: 30, mute: false });
    const { phone, container } = renderApp(Mochi);
    tap('Door');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Locked! Focus 1 more time to open 🔒');

    click('FOCUS!');
    advance(30_000);
    expect(socks()).toBe('18');
    expect(phone.toast).not.toHaveBeenCalledWith('The door is open! 🚪✨');
    advance(900);
    expect(phone.toast).toHaveBeenLastCalledWith('The door is open! 🚪✨');

    tap('Door');
    expect(phone.sound).toHaveBeenLastCalledWith('whoosh');
    expect(say()).toBe('A garden!! 🌷');
    expect(container.firstElementChild).toHaveStyle({ backgroundColor: '#cdeccf' });
    expect(saved('room').garden).toBe(true);
    tap('Door');
    expect(say()).toBe('Home sweet home 🏠');
    expect(container.firstElementChild).toHaveStyle({ backgroundColor: '#c3eef5' });
  });

  it('dress-up and settings are remembered; the speaker mutes only Mochi', () => {
    const { phone } = renderApp(Mochi);
    tap('Dress up');
    tap('Color 3');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(say()).toBe('Do I look cute? 🥰');
    tap('Hat 👑');
    expect(say()).toBe('I love my hat! 👑');
    tap('No hat');
    expect(say()).toBe('No hat today!');
    tap('Hat 🎩');
    expect(saved('outfit')).toEqual({ color: '#e2d6ff', hat: '🎩' });
    tap('Close');

    tap('Settings');
    click('Focus for 5 minutes');
    expect(saved('settings')).toEqual({ focusSecs: 300, mute: false });
    click('Sounds on');
    expect(screen.getByText('Sounds off')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mochi-scrim'));
    expect(screen.queryByTestId('mochi-sheet')).toBeNull();

    phone.sound.mockClear();
    tap('Add a sock');
    tap('Mochi');
    expect(phone.sound).not.toHaveBeenCalled();
    expect(phone.vibrate).toHaveBeenLastCalledWith(15);
    tap('Sounds off');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(saved('settings').mute).toBe(false);
  });

  it('restores the saved room, outfit and a running session', () => {
    vi.useFakeTimers({ now: 100_000 });
    save('wallet', { socks: 3, scarves: 2 });
    save('room', { owned: ['plant', 'robot', 'rug', 'retired-item'], garden: false });
    save('outfit', { color: '#cfeedd', hat: '🎩' });
    save('progress', { sessions: 1, earned: 5, focus: { end: 130_000, secs: 60 } });
    renderApp(Mochi);
    expect(socks()).toBe('3');
    expect(screen.getByLabelText('Robot')).toBeInTheDocument();
    expect(screen.getByLabelText('Mochi')).toHaveTextContent('🎩');
    expect(text('mochi-banner')).toBe('MOCHI IS FOCUSING… 📚');
    expect(timer()).toBe('0:30');

    advance(30_000);
    expect(socks()).toBe('8'); // a 1-minute session's reward
    tap('Stats');
    expect(screen.getByText('Room items').previousSibling).toHaveTextContent('3');
  });

  it('pays out a session that ended while the app was closed, and ignores corrupt saves', () => {
    vi.useFakeTimers({ now: 500_000 });
    save('wallet', { socks: 'lots' });
    save('outfit', { color: 'plaid', hat: '🎩' });
    save('progress', { sessions: 0, earned: 0, focus: { end: 400_000, secs: 300 } });
    renderApp(Mochi);
    expect(socks()).toBe('15');
    advance(0);
    expect(socks()).toBe('30');
    expect(text('mochi-banner')).toBe('GREAT FOCUS! +15 🧦');
    expect(screen.getByLabelText('Mochi')).not.toHaveTextContent('🎩');
  });
});
