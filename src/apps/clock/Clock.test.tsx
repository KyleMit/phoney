import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppProps } from '@/shell/phone/types';
import { AppVisibleContext } from '@/shell/phone/context';
import { fakePhone, renderApp } from '@/test/renderApp';
import { cityById, cityClock } from './worldTime';
import { fmt12 } from './time';
import type { ClockIntent } from './types';
import Clock from './index';

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const tab = (id: string) => fireEvent.click(screen.getByTestId(`clock-tab-${id}`));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const remain = () => screen.getByTestId('timer-remain').textContent;
const title = () => screen.getByTestId('clock-title').textContent;
const saved = (name: string) => JSON.parse(localStorage.getItem(`phoney:clock.${name}`)!).d;
const soundCount = (phone: ReturnType<typeof fakePhone>['phone'], name: string) =>
  phone.sound.mock.calls.filter(([n]) => n === name).length;

/** Clock in a background layer (another app in front). */
function HiddenClock(props: AppProps<ClockIntent>) {
  return (
    <AppVisibleContext.Provider value={false}>
      <Clock {...props} />
    </AppVisibleContext.Provider>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Clock', () => {
  it('sets a timer, counts down on the wall clock, rings at the end and stops', () => {
    const { phone } = renderApp(Clock);
    expect(title()).toBe('Timers');

    click('Start');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Pick a time first ⏳');

    tap('1');
    tap('3');
    tap('0');
    expect(phone.vibrate).toHaveBeenLastCalledWith(6);
    expect(screen.getByTestId('timer-digits')).toHaveTextContent('00Hours01Minutes30Seconds');
    tap('Backspace');
    expect(screen.getByTestId('timer-digits')).toHaveTextContent('00Hours00Minutes13Seconds');

    click('1m');
    click('Start');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(remain()).toBe('1:00');
    // The display re-reads the clock just after each quarter second before the end.
    wait(30_001);
    expect(remain()).toBe('0:30');

    tap('Pause');
    expect(screen.getByText('Paused')).toBeInTheDocument();
    wait(600_000);
    expect(remain()).toBe('0:30');
    tap('Resume');
    wait(10_000);
    expect(remain()).toBe('0:20');
    click('+1:00');
    expect(remain()).toBe('1:20');

    wait(80_000);
    expect(remain()).toBe('Time’s up!');
    expect(phone.sound).toHaveBeenCalledWith('alarm');
    expect(phone.vibrate).toHaveBeenCalledWith([300, 150, 300]);
    expect(phone.notify).not.toHaveBeenCalled();
    wait(1400);
    expect(soundCount(phone, 'alarm')).toBe(2);

    tap('Stop');
    expect(screen.getByText('Start')).toBeInTheDocument();
    wait(10_000);
    expect(soundCount(phone, 'alarm')).toBe(2);
  });

  it('a timer finishes while Clock is hidden: alarm plus a notification that opens Timers', () => {
    const fake = fakePhone({ isActive: vi.fn(() => false) });
    const { phone, sendIntent } = renderApp(HiddenClock, { phone: fake });
    click('5m');
    click('Start');
    wait(60_000);
    // The display doesn't tick in the background...
    expect(remain()).toBe('5:00');
    tab('alarms');
    // ...but the timer still finishes on time, on any tab.
    wait(240_000);
    expect(phone.sound).toHaveBeenCalledWith('alarm');
    expect(phone.notify).toHaveBeenCalledWith({
      app: 'clock',
      title: 'Timer',
      text: 'Time’s up! ⏰',
      intent: { tab: 'timers' },
    });
    sendIntent({ tab: 'timers', seq: 1 });
    expect(remain()).toBe('Time’s up!');
    // The alarm gives up after 30 seconds.
    wait(30_000);
    const rings = soundCount(phone, 'alarm');
    wait(5000);
    expect(soundCount(phone, 'alarm')).toBe(rings);
  });

  it('stopwatch: runs on wall-clock time across tabs, laps, stops and resets', () => {
    const { phone } = renderApp(Clock);
    tab('stopwatch');
    const time = () => screen.getByTestId('stopwatch-time').textContent;
    expect(time()).toBe('00:00.00');
    click('Start');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    wait(1234);
    // Painted every animation frame (no React render per frame).
    expect(time()).toMatch(/^00:01\.2\d$/);
    click('Lap');
    expect(screen.getByTestId('stopwatch-laps')).toHaveTextContent('Lap 100:01.2300:01.23');

    tab('world');
    wait(60_000);
    tab('stopwatch');
    click('Stop');
    expect(time()).toBe('01:01.23');
    wait(5000);
    expect(time()).toBe('01:01.23');

    click('Resume');
    wait(1000);
    click('Lap');
    expect(screen.getByTestId('stopwatch-laps')).toHaveTextContent(
      'Lap 201:01.0001:02.23Lap 100:01.2300:01.23',
    );
    click('Stop');
    click('Reset');
    expect(phone.sound).toHaveBeenLastCalledWith('swipe');
    expect(time()).toBe('00:00.00');
    expect(screen.queryByText('Lap 1')).toBeNull();
    expect(screen.getByText('Start')).toBeInTheDocument();
  });

  it('alarms: "+" adds one; days, ringtone, switch and delete are saved; Back folds it', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // "+" picks 60 minutes from now
    const { phone, pressBack } = renderApp(Clock);
    tab('alarms');
    expect(title()).toBe('Alarm');
    expect(screen.getByText('Mon – Fri')).toBeInTheDocument();

    tap('Add alarm');
    expect(phone.toast).toHaveBeenLastCalledWith('Alarm set for 1 hour from now');
    expect(saved('alarms')[0]).toMatchObject({ h: 11, m: 0, on: true, label: 'Alarm' });
    const card = screen.getByTestId(`alarm-${Date.now()}`);
    expect(within(card).getByText('Today')).toBeInTheDocument();

    tap('Mon');
    tap('Sat');
    expect(screen.getByText('Mon, Sat')).toBeInTheDocument();
    click('🎵 Twinkle Twinkle');
    expect(phone.playTune).toHaveBeenLastCalledWith('lamb', expect.any(Function));
    expect(screen.getByText('🎵 Little Lamb')).toBeInTheDocument();
    click('Vibrate');
    expect(saved('alarms')[0]).toMatchObject({ days: [1, 6], tune: 'lamb', vib: false });

    const sw = screen.getByRole('switch', { name: 'Alarm 11:00 AM' });
    fireEvent.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Mon, Sat')).toBeInTheDocument(); // the switch didn't fold the card
    fireEvent.click(sw);
    expect(phone.toast).toHaveBeenLastCalledWith('Alarm set for 1 hour from now');

    // Back: fold the alarm -> Timers -> leave the app.
    expect(pressBack('clock')).toBe(true);
    expect(screen.queryByLabelText('Mon')).toBeNull();
    expect(pressBack('clock')).toBe(true);
    expect(title()).toBe('Timers');
    expect(pressBack('clock')).toBe(false);

    tab('alarms');
    fireEvent.click(screen.getByText('Wake up'));
    click('Delete');
    expect(phone.toast).toHaveBeenLastCalledWith('Alarm deleted');
    expect(screen.queryByText('Wake up')).toBeNull();
    expect(saved('alarms').map((a: { label: string }) => a.label)).toEqual([
      'Alarm',
      'Weekend',
      'Snack time 🍎',
    ]);
  });

  it('world clock: face and cities, "+" adds every city once, a city tells its time', () => {
    const { phone } = renderApp(Clock);
    tab('world');
    const here = () => screen.getByTestId('clock-face').parentElement;
    expect(here()).toHaveTextContent('10:00 AM');
    for (const name of ['London', 'Tokyo', 'Sydney']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }

    tap('Add city');
    expect(phone.toast).toHaveBeenLastCalledWith('Added Paris 🌍');
    for (let i = 0; i < 6; i++) tap('Add city');
    expect(phone.toast).toHaveBeenLastCalledWith('Added Toronto 🌍');
    tap('Add city');
    expect(phone.toast).toHaveBeenLastCalledWith('All cities added 🌍');
    expect(saved('cities')).toHaveLength(10);

    click('Tokyo');
    const t = cityClock(cityById('tokyo')!, Date.now());
    expect(phone.toast).toHaveBeenLastCalledWith(`It’s ${fmt12(t.h, t.m).time} in Tokyo 🌍`);

    wait(60_001);
    expect(here()).toHaveTextContent('10:01 AM');
  });

  it('bedtime: times step by 15 minutes; Sleep sounds plays and stops only its own lullaby', () => {
    const { phone, unmount } = renderApp(Clock);
    tab('bedtime');
    expect(screen.getByText('9h 30m')).toBeInTheDocument();
    click('9:00 PM');
    expect(screen.getByText('9:15 PM')).toBeInTheDocument();
    expect(screen.getByText('9h 15m')).toBeInTheDocument();

    click('Bedtime mode');
    expect(phone.toast).toHaveBeenLastCalledWith('Shh… bedtime mode on 🌙');
    expect(saved('bedtime')).toMatchObject({ bed: 21 * 60 + 15, bedMode: true, sunrise: true });

    const sounds = screen.getByRole('switch', { name: 'Sleep sounds' });
    click('Sleep sounds');
    expect(phone.playTune).toHaveBeenLastCalledWith('lullaby', expect.any(Function));
    expect(sounds).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Playing a lullaby…')).toBeInTheDocument();
    click('Sleep sounds');
    expect(phone.stopTune).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Gentle lullaby')).toBeInTheDocument();

    // The lullaby ends by itself: the switch turns off, and leaving stops nothing.
    phone.playTune.mockReturnValue(20);
    click('Sleep sounds');
    act(() => phone.playTune.mock.calls.at(-1)![1]!());
    expect(sounds).toHaveAttribute('aria-checked', 'false');
    // Even when the shell never reports the end (another app took the player), it times out.
    click('Sleep sounds');
    wait(20_500);
    expect(sounds).toHaveAttribute('aria-checked', 'false');
    unmount();
    expect(phone.stopTune).toHaveBeenCalledTimes(1);
  });

  it('leaving Clock stops a tune it is still playing', () => {
    const { phone, unmount } = renderApp(Clock);
    tab('bedtime');
    click('Sleep sounds');
    unmount();
    expect(phone.stopTune).toHaveBeenCalledTimes(1);
  });

  it('the ⋮ menu toasts, and Back closes it first', () => {
    const { phone, pressBack } = renderApp(Clock, { intent: { tab: 'stopwatch', seq: 1 } });
    expect(title()).toBe('Stopwatch');
    tap('More options');
    expect(screen.getByTestId('clock-menu')).toBeInTheDocument();
    expect(pressBack('clock')).toBe(true);
    expect(screen.queryByTestId('clock-menu')).toBeNull();
    tap('More options');
    click('Settings');
    expect(phone.toast).toHaveBeenLastCalledWith('Settings are locked 🔒');
    expect(screen.queryByTestId('clock-menu')).toBeNull();
    expect(pressBack('clock')).toBe(true);
    expect(title()).toBe('Timers');
  });

  it('restores saved alarms, and ignores corrupt ones', () => {
    const nap = { id: 7, h: 13, m: 0, on: true, days: [], label: 'Nap', tune: 'bus', vib: true };
    localStorage.setItem('phoney:clock.alarms', JSON.stringify({ v: 1, d: [nap] }));
    const first = renderApp(Clock, { intent: { tab: 'alarms', seq: 1 } });
    expect(screen.getByText('Nap')).toBeInTheDocument();
    expect(screen.queryByText('Wake up')).toBeNull();
    first.unmount();

    localStorage.setItem('phoney:clock.alarms', JSON.stringify({ v: 1, d: [{ ...nap, h: 25 }] }));
    renderApp(Clock, { intent: { tab: 'alarms', seq: 1 } });
    expect(screen.queryByText('Nap')).toBeNull();
    expect(screen.getByText('Wake up')).toBeInTheDocument();
  });
});
