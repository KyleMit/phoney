import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import LittleLog from './index';

/** Wednesday 9 December 2026, 10:00 AM. */
const T0 = new Date(2026, 11, 9, 10, 0, 0).getTime();

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const tile = (kind: string) => screen.getByTestId(`ll-tile-${kind}`);
const openTile = (kind: string) => fireEvent.click(tile(kind));
const sheet = () => within(screen.getByTestId('ll-sheet'));
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const stored = (key: string) =>
  JSON.parse(localStorage.getItem(`phoney:littlelog.${key}`) ?? 'null')?.d;

beforeEach(() => {
  vi.useFakeTimers({ now: T0 });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('LittleLog', () => {
  it('starts on Home with the pretend history', () => {
    renderApp(LittleLog);
    expect(screen.getByTestId('ll-kid')).toHaveTextContent('Baby');
    expect(tile('sleep')).toHaveTextContent('3 days ago • 1h 15m');
    expect(tile('bottle')).toHaveTextContent('6 days ago4oz');
    expect(tile('milestones')).toHaveTextContent('3 of 9 done ⭐');
    expect(screen.getByText('9+')).toBeInTheDocument();
  });

  it('times a sleep with START / STOP and logs it', () => {
    const { phone } = renderApp(LittleLog);
    openTile('sleep');
    expect(phone.sound).toHaveBeenLastCalledWith('open');
    expect(screen.getByText('Add sleep')).toBeInTheDocument();

    tap('Start sleep');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(phone.vibrate).toHaveBeenLastCalledWith(20);
    expect(stored('timers').sleep).toEqual({ baby: T0 });
    advance(65_500);
    expect(screen.getByTestId('ll-sleep-time')).toHaveTextContent('01:05');

    tap('Stop sleep');
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(phone.vibrate).toHaveBeenLastCalledWith(40);
    expect(phone.toast).toHaveBeenLastCalledWith('Sleep saved 😴');
    expect(tile('sleep')).toHaveTextContent('Just now • 1m 5s');
    expect(stored('logs').baby).toEqual([{ kind: 'sleep', at: T0 + 65_500, detail: '1m 5s' }]);
    expect(stored('timers').sleep).toEqual({});

    advance(6 * 60_000); // the minute clock ages the tile, on the minute
    expect(tile('sleep')).toHaveTextContent('5 min ago • 1m 5s');
  });

  it('keeps a sleep timer running across a reload, per child', () => {
    const first = renderApp(LittleLog);
    openTile('sleep');
    tap('Start sleep');
    tap('Close');
    expect(first.phone.sound).toHaveBeenLastCalledWith('nav');
    first.unmount();

    advance(2 * 3600_000);
    renderApp(LittleLog);
    openTile('sleep');
    expect(screen.getByTestId('ll-sleep-time')).toHaveTextContent('2:00:00');

    tap('Close');
    tap('Switch child');
    click('Teddy');
    openTile('sleep');
    expect(screen.getByLabelText('Start sleep')).toBeInTheDocument();
    expect(screen.queryByTestId('ll-sleep-time')).toBeNull();
  });

  it('logs a sleep from picked start and end times', () => {
    const { pressBack } = renderApp(LittleLog);
    openTile('sleep');
    click('Start Time');
    expect(sheet().getByText('Start time')).toBeInTheDocument();
    expect(sheet().getByText('10')).toBeInTheDocument();
    expect(sheet().getByText('AM')).toBeInTheDocument();
    tap('Hour up');
    fireEvent.click(sheet().getByText('Set time'));
    expect(screen.getByText('11:00 AM')).toBeInTheDocument();
    expect(screen.queryByText('Save sleep')).toBeNull();

    click('End Time');
    tap('Minute down');
    tap('Hour up');
    tap('Hour up');
    tap('Hour up');
    expect(sheet().getByText('PM')).toBeInTheDocument();
    expect(pressBack('littlelog')).toBe(true); // Back drops the picker...
    expect(screen.queryByTestId('ll-sheet')).toBeNull();
    expect(screen.getByText('Add sleep')).toBeInTheDocument(); // ...and stays here

    click('End Time');
    tap('Minute down');
    tap('Hour down');
    fireEvent.click(sheet().getByText('Set time'));
    expect(screen.getByText('9:55 AM')).toBeInTheDocument();
    click('Save sleep'); // 11:00 AM to 9:55 AM is the next morning
    expect(tile('sleep')).toHaveTextContent('Just now • 22h 55m');
  });

  it('times nursing on each side and saves the minutes', () => {
    const { phone } = renderApp(LittleLog);
    openTile('nursing');
    tap('L side');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    advance(90_500);
    expect(screen.getByTestId('ll-side-L')).toHaveTextContent('01:30');

    tap('R side'); // switching sides pauses L
    advance(30_100);
    expect(screen.getByTestId('ll-side-L')).toHaveTextContent('01:30');
    expect(screen.getByTestId('ll-side-R')).toHaveTextContent('00:30');

    click('Save');
    expect(phone.toast).toHaveBeenLastCalledWith('Feeding saved 🍼');
    expect(tile('nursing')).toHaveTextContent('Just now(L) 2m, (R) 1m');
    expect(stored('timers').nursing).toBeNull();
  });

  it('reopens a running nursing timer after a reload; closing it ends the session', () => {
    const first = renderApp(LittleLog);
    openTile('nursing');
    tap('L side');
    advance(30_000);
    first.unmount();
    advance(30_000);

    renderApp(LittleLog);
    expect(screen.getByText('Add nursing')).toBeInTheDocument();
    expect(screen.getByTestId('ll-side-L')).toHaveTextContent('01:00');
    advance(1100);
    expect(screen.getByTestId('ll-side-L')).toHaveTextContent('01:01');

    tap('Close');
    expect(stored('timers').nursing).toBeNull();
    openTile('nursing');
    expect(screen.getByTestId('ll-side-L')).toHaveTextContent('00:00');
  });

  it('steps a bottle between 1 and 12 oz', () => {
    const { phone } = renderApp(LittleLog);
    openTile('bottle');
    expect(screen.getByTestId('ll-oz')).toHaveTextContent('4 oz');
    for (let i = 0; i < 10; i++) tap('More');
    expect(screen.getByTestId('ll-oz')).toHaveTextContent('12 oz');
    for (let i = 0; i < 20; i++) tap('Less');
    expect(screen.getByTestId('ll-oz')).toHaveTextContent('1 oz');
    tap('More');
    click('Breast milk');
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    click('Save');
    expect(phone.toast).toHaveBeenLastCalledWith('Bottle saved 🍼');
    expect(tile('bottle')).toHaveTextContent('Just now2oz');
  });

  it('asks for a diaper choice, bursts its emoji and saves it', () => {
    const { phone } = renderApp(LittleLog);
    openTile('diaper');
    click('Save');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Pick one first 👆');

    click('Pee');
    expect(phone.vibrate).toHaveBeenLastCalledWith(15);
    const bits = screen.getAllByTestId('ll-burst');
    expect(bits).toHaveLength(10);
    expect(bits[0]).toHaveTextContent('💧');
    advance(500);
    click('Both');
    expect(screen.getAllByTestId('ll-burst')[0]).toHaveTextContent('💩');
    advance(1000);
    expect(screen.queryByTestId('ll-burst')).toBeNull();

    click('Save');
    expect(phone.toast).toHaveBeenLastCalledWith('Diaper saved 💧💩');
    expect(tile('diaper')).toHaveTextContent('Just now • Both');
  });

  it('times a bath with bubbles', () => {
    const { phone } = renderApp(LittleLog);
    openTile('bath');
    expect(screen.queryByText('🫧')).toBeNull();
    click('Start bath');
    expect(screen.getAllByText('🫧')).toHaveLength(8);
    advance(5 * 60_000 + 500);
    expect(screen.getByTestId('ll-bath-time')).toHaveTextContent('05:00');
    click('All done!');
    expect(phone.toast).toHaveBeenLastCalledWith('Bath saved 🛁');
    expect(tile('bath')).toHaveTextContent('Just now • 5m 0s');
  });

  it('switches child and marks milestones for that child', () => {
    const { phone } = renderApp(LittleLog);
    tap('Switch child');
    expect(sheet().getByText('Switch child')).toBeInTheDocument();
    click('Add a child');
    expect(phone.toast).toHaveBeenLastCalledWith('Three is plenty for now 😄');
    click('Teddy');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(screen.queryByTestId('ll-sheet')).toBeNull();
    expect(screen.getByTestId('ll-kid')).toHaveTextContent('Teddy');
    expect(stored('kid')).toBe('teddy');
    expect(tile('milestones')).toHaveTextContent('5 of 9 done ⭐');

    openTile('milestones');
    click('First word');
    expect(phone.sound).toHaveBeenLastCalledWith('success');
    expect(screen.getAllByTestId('ll-burst')[0]).toHaveTextContent('⭐');
    expect(screen.getByText('6 of 9 milestones')).toBeInTheDocument();
    click('Rolled over');
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(stored('milestones').teddy).toEqual(['smile', 'head', 'sit', 'wave', 'word']);
    expect(stored('milestones').baby).toEqual(['smile', 'head', 'roll']);
  });

  it('toggles a tile’s reminder without opening it', () => {
    const { phone } = renderApp(LittleLog);
    tap('Bottle reminder off');
    expect(phone.sound).toHaveBeenLastCalledWith('toggle');
    expect(phone.toast).toHaveBeenLastCalledWith('⏰ Reminder set for 3 hours');
    expect(screen.queryByText('Add bottle')).toBeNull();
    expect(stored('alarms')).toEqual({ bottle: true });
    tap('Bottle reminder on');
    expect(phone.toast).toHaveBeenLastCalledWith('Reminder off');
    expect(screen.getByLabelText('Bottle reminder off')).toBeInTheDocument();
  });

  it('Back closes the sheet, then the log screen, then goes Home, then leaves', () => {
    const { phone, pressBack } = renderApp(LittleLog);
    openTile('diaper');
    click('FAQ');
    expect(sheet().getByText('How do I start a timer?')).toBeInTheDocument();
    expect(pressBack('littlelog')).toBe(true);
    expect(screen.queryByTestId('ll-sheet')).toBeNull();
    expect(pressBack('littlelog')).toBe(true);
    expect(phone.sound).toHaveBeenLastCalledWith('nav');
    expect(screen.queryByText('Add diaper')).toBeNull();

    click('Insights');
    expect(pressBack('littlelog')).toBe(true);
    expect(tile('sleep')).toBeInTheDocument();
    expect(pressBack('littlelog')).toBe(false);
  });

  it('has Reports, Sleep Plans, Insights and Child tabs', () => {
    const { phone } = renderApp(LittleLog);
    click('Reports');
    expect(screen.getByText('Avg. sleep')).toBeInTheDocument();
    click('Feeding');
    expect(screen.getByText('7 a day')).toBeInTheDocument();

    click('Sleep Plans');
    click('🛁 Bath time'); // the label's two spaces read as one
    expect(phone.sound).toHaveBeenLastCalledWith('coin');
    expect(stored('routine')).toEqual(['bath']);
    click('Reports');
    expect(screen.getByText('7 a day')).toBeInTheDocument(); // the segment is kept
    click('Sleep Plans');
    click('🛁 Bath time'); // the label's two spaces read as one
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(stored('routine')).toEqual([]);

    click('Insights');
    expect(screen.queryByText(/curtains/)).toBeNull();
    click('Dark rooms help naps');
    expect(screen.getByText(/curtains/)).toBeInTheDocument();

    click('Child');
    expect(screen.getByText('14 lb 2 oz')).toBeInTheDocument();
    click('Edit profile');
    expect(phone.toast).toHaveBeenLastCalledWith('Profile looks great 💕');
  });

  it('finds the next nap and reads the inbox', () => {
    const { phone } = renderApp(LittleLog);
    click('GET SLEEP');
    expect(sheet().getByText('11:20 AM')).toBeInTheDocument();
    click('Remind me ⏰');
    expect(phone.toast).toHaveBeenLastCalledWith('We’ll remind you before nap time 🌙');

    tap('Inbox');
    click('Your weekly report is ready');
    click('New tip: wind-down time');
    expect(screen.getByText('9+')).toBeInTheDocument();
    click('Milestone reminder');
    fireEvent.click(screen.getByTestId('ll-scrim'));
    expect(screen.queryByText('9+')).toBeNull();
  });

  it('turning Sounds off silences the app and is saved', () => {
    const { phone } = renderApp(LittleLog);
    tap('Settings');
    click('Sounds');
    expect(phone.sound).toHaveBeenLastCalledWith('toggle');
    fireEvent.click(screen.getByTestId('ll-scrim'));
    phone.sound.mockClear();
    tap('Little Log');
    expect(phone.toast).toHaveBeenLastCalledWith('Sweet dreams 🌙');
    openTile('bottle');
    tap('More');
    expect(phone.sound).not.toHaveBeenCalled();
    expect(stored('settings')).toEqual({ sounds: false, reminders: true, metric: false });
  });

  it('falls back to defaults when saved data is corrupt', () => {
    for (const key of ['kid', 'logs', 'timers', 'alarms', 'milestones', 'routine', 'settings']) {
      localStorage.setItem(`phoney:littlelog.${key}`, '{"v":1,"d":{"oops":[1]}}');
    }
    renderApp(LittleLog);
    expect(screen.getByTestId('ll-kid')).toHaveTextContent('Baby');
    expect(tile('sleep')).toHaveTextContent('3 days ago • 1h 15m');
    expect(tile('milestones')).toHaveTextContent('3 of 9 done ⭐');
  });
});
