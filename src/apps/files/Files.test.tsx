import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardOptions } from '@/shell/phone/types';
import { AppVisibleContext, PhoneContext } from '@/shell/phone/context';
import { fakePhone, renderApp } from '@/test/renderApp';
import Files from './index';

type FakePhone = ReturnType<typeof fakePhone>['phone'];

const click = (text: string) => fireEvent.click(screen.getByText(text));
const tap = (label: string) => fireEvent.click(screen.getByLabelText(label));
const saved = (name: string) => JSON.parse(localStorage.getItem(`phoney:files.${name}`)!).d;
const in$ = (testId: string) => within(screen.getByTestId(testId));

/** The options of the last openKeyboard call. */
function keyboard(phone: FakePhone): KeyboardOptions {
  return phone.openKeyboard.mock.calls.at(-1)![0];
}

/** The onEnd the last playTune call was given. */
function tuneEnd(phone: FakePhone): () => void {
  return phone.playTune.mock.calls.at(-1)![1]!;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Files', () => {
  it('opens each category, blocks installs, and Back comes home', () => {
    const { phone, pressBack } = renderApp(Files);
    expect(screen.getByText('My Files')).toBeInTheDocument();
    expect(screen.getByText('12 new files added recently')).toBeInTheDocument();

    click('Install files');
    expect(phone.sound).toHaveBeenLastCalledWith('tap');
    expect(screen.getByText('3 items')).toBeInTheDocument();
    click('super_game.apk');
    expect(phone.sound).toHaveBeenLastCalledWith('error');
    expect(phone.toast).toHaveBeenLastCalledWith('Installing apps is turned off 🔒');
    expect(pressBack('files')).toBe(true);
    expect(screen.getByText('My Files')).toBeInTheDocument();

    click('Downloads');
    expect(screen.getByText('5 items')).toBeInTheDocument();
    expect(screen.getByText('Grocery list.pdf')).toBeInTheDocument();
    tap('Back');
    expect(phone.sound).toHaveBeenLastCalledWith('nav');
    expect(screen.getByText('My Files')).toBeInTheDocument();
    expect(pressBack('files')).toBe(false);
  });

  it('shows a doc as a page; Back closes it before leaving Docs', () => {
    const { phone, pressBack } = renderApp(Files);
    click('Docs');
    click('Bedtime story.pdf');
    const doc = in$('files-doc');
    expect(doc.getByText('He counted sheep… 🐑 🐑 🐑')).toBeInTheDocument();
    fireEvent.click(doc.getByLabelText('Share'));
    expect(phone.toast).toHaveBeenLastCalledWith('Shared 📤');

    expect(pressBack('files')).toBe(true);
    expect(screen.queryByTestId('files-doc')).toBeNull();
    expect(screen.getByText('4 items')).toBeInTheDocument();
    expect(pressBack('files')).toBe(true);
    expect(screen.getByText('My Files')).toBeInTheDocument();
  });

  it('storage rows toast; Storage Share looks for devices and finds none', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Files);
    expect(screen.getByText('410.2 GB / 512 GB')).toBeInTheDocument();
    expect(screen.getByText('80% used')).toBeInTheDocument();
    click('Internal storage');
    expect(phone.toast).toHaveBeenLastCalledWith('Plenty of room for fun 🎉');
    click('Cloud storage');
    expect(phone.toast).toHaveBeenLastCalledWith('Everything stays on this phone 😊');

    click('Storage Share');
    expect(screen.getByText('Looking for nearby devices…')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2400));
    expect(screen.getByText('No devices found')).toBeInTheDocument();
    click('OK');
    expect(screen.queryByTestId('files-sheet')).toBeNull();

    // Closing early and opening again restarts the search.
    click('Storage Share');
    act(() => vi.advanceTimersByTime(2000));
    expect(pressBack('files')).toBe(true);
    click('Storage Share');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('Looking for nearby devices…')).toBeInTheDocument();
  });

  it('the ⋮ menu toasts, and Back closes it first', () => {
    const { phone, pressBack } = renderApp(Files);
    tap('More options');
    click('Settings');
    expect(phone.toast).toHaveBeenLastCalledWith('Settings are locked 🔒');
    expect(screen.queryByTestId('files-sheet')).toBeNull();

    tap('More options');
    click('Trash');
    expect(phone.toast).toHaveBeenLastCalledWith('Trash is empty 🗑️');

    tap('More options');
    expect(pressBack('files')).toBe(true);
    expect(screen.queryByTestId('files-sheet')).toBeNull();
    expect(pressBack('files')).toBe(false);
  });

  it('pictures: favorite, sparkles, step, delete (saved), and Trash puts them back', () => {
    const { phone, pressBack } = renderApp(Files);
    click('Images');
    expect(screen.getByText('12 items')).toBeInTheDocument();
    expect(within(screen.getByLabelText('IMG_1208.jpg')).getByText('❤️')).toBeInTheDocument();

    tap('IMG_1201.jpg');
    const viewer = in$('files-viewer');
    expect(viewer.getByText('IMG_1201.jpg')).toBeInTheDocument();
    expect(phone.setTone).toHaveBeenLastCalledWith('files', 'light');

    click('Favorite');
    expect(phone.sound).toHaveBeenLastCalledWith('pop');
    expect(saved('favorites')).toEqual(['IMG_1208', 'IMG_1201']);
    click('Edit');
    expect(phone.toast).toHaveBeenLastCalledWith('Added sparkles ✨');
    expect(viewer.getByText('💫')).toBeInTheDocument();
    click('Edit');
    expect(phone.toast).toHaveBeenLastCalledWith('Sparkles removed');
    click('Share');
    expect(phone.toast).toHaveBeenLastCalledWith('Shared with Grandma 💌');

    tap('Previous picture');
    expect(phone.sound).toHaveBeenLastCalledWith('swipe');
    expect(viewer.getByText('IMG_1212.jpg')).toBeInTheDocument();
    click('Delete');
    expect(phone.toast).toHaveBeenLastCalledWith('Moved to trash 🗑️');
    expect(saved('trash')).toEqual(['IMG_1212']);
    expect(viewer.getByText('IMG_1211.jpg')).toBeInTheDocument();
    tap('Next picture');
    expect(viewer.getByText('IMG_1201.jpg')).toBeInTheDocument();

    expect(pressBack('files')).toBe(true);
    expect(screen.queryByTestId('files-viewer')).toBeNull();
    expect(phone.setTone).toHaveBeenLastCalledWith('files', 'dark');
    expect(screen.getByText('11 items')).toBeInTheDocument();
    expect(within(screen.getByLabelText('IMG_1201.jpg')).getByText('❤️')).toBeInTheDocument();

    pressBack('files');
    tap('More options');
    click('Trash');
    expect(phone.toast).toHaveBeenLastCalledWith('Restored 1 photo from trash ♻️');
    expect(saved('trash')).toEqual([]);
    click('Images');
    expect(screen.getByText('12 items')).toBeInTheDocument();
  });

  it('remembers deleted pictures across launches and ignores corrupt data', () => {
    localStorage.setItem('phoney:files.trash', JSON.stringify({ v: 1, d: ['IMG_1201'] }));
    const first = renderApp(Files);
    expect(screen.queryByText('IMG_1201.jpg')).toBeNull();
    expect(screen.getByText('IMG_1202.jpg')).toBeInTheDocument(); // first recent thumbnail
    first.unmount();

    localStorage.setItem('phoney:files.trash', JSON.stringify({ v: 1, d: 'IMG_1201' }));
    renderApp(Files);
    expect(screen.getByText('IMG_1201.jpg')).toBeInTheDocument();
  });

  it('plays songs with a now-playing bar: next, stop, tap again, and ending', () => {
    const { phone, pressBack } = renderApp(Files);
    click('Audio');
    expect(screen.getByText('8 songs')).toBeInTheDocument();

    click('Old MacDonald');
    expect(phone.playTune).toHaveBeenLastCalledWith('macdonald', expect.any(Function));
    expect(screen.getByTestId('files-eq')).toBeInTheDocument();
    expect(in$('files-now-playing').getByText('Old MacDonald')).toBeInTheDocument();

    tap('Next song');
    expect(phone.playTune).toHaveBeenLastCalledWith('row', expect.any(Function));
    expect(in$('files-now-playing').getByText('Row, Row, Row Your Boat')).toBeInTheDocument();

    tap('Stop');
    expect(phone.stopTune).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('files-now-playing')).toBeNull();

    const lullaby = () => fireEvent.click(screen.getByTestId('file-song:lullaby'));
    lullaby();
    expect(in$('files-now-playing').getByText('Lullaby')).toBeInTheDocument();
    lullaby();
    expect(phone.stopTune).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('files-now-playing')).toBeNull();

    click('Happy Birthday');
    act(() => tuneEnd(phone)());
    expect(screen.queryByTestId('files-now-playing')).toBeNull();
    expect(screen.queryByTestId('files-eq')).toBeNull();

    // A song keeps playing on Home (no bar there) and shows again in Recent files.
    click('Itsy Bitsy Spider');
    pressBack('files');
    expect(screen.queryByTestId('files-now-playing')).toBeNull();
    click('12 new files added recently');
    expect(in$('files-now-playing').getByText('Itsy Bitsy Spider')).toBeInTheDocument();
    expect(phone.stopTune).toHaveBeenCalledTimes(2);
  });

  it('only stops tunes it started: not after a song ended, but on close while playing', () => {
    vi.useFakeTimers();
    const fake = fakePhone({ playTune: vi.fn(() => 16) });
    const first = renderApp(Files, { phone: fake });
    click('Audio');
    click('Itsy Bitsy Spider');
    // The shell never calls onEnd if another app's tune replaced ours; the bar still clears.
    act(() => vi.advanceTimersByTime(16_500));
    expect(screen.queryByTestId('files-now-playing')).toBeNull();
    first.unmount();
    expect(fake.phone.stopTune).not.toHaveBeenCalled();

    renderApp(Files, { phone: fake }).unmount();
    expect(fake.phone.stopTune).not.toHaveBeenCalled();

    const third = renderApp(Files, { phone: fake });
    click('Audio');
    click('Lullaby');
    third.unmount();
    expect(fake.phone.stopTune).toHaveBeenCalledTimes(1);
  });

  it('plays a video: pause, resume, end and replay, timed without drift', () => {
    vi.useFakeTimers();
    const { phone, pressBack } = renderApp(Files);
    click('Audio');
    click('Lullaby');
    pressBack('files');
    click('Videos');
    expect(screen.getByText('5 items')).toBeInTheDocument();

    tap('Car ride');
    const video = in$('files-video');
    expect(video.getByText('Car ride.mp4')).toBeInTheDocument();
    expect(phone.playTune).toHaveBeenLastCalledWith('bus', expect.any(Function));
    const time = () => screen.getByTestId('files-video-time').textContent;
    expect(time()).toBe('0:00');

    act(() => vi.advanceTimersByTime(3400));
    expect(time()).toBe('0:03');
    tap('Pause');
    expect(phone.stopTune).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(5000));
    expect(time()).toBe('0:03');

    tap('Play');
    expect(phone.playTune).toHaveBeenLastCalledWith('bus', expect.any(Function));
    act(() => vi.advanceTimersByTime(8599));
    expect(time()).toBe('0:11');
    act(() => vi.advanceTimersByTime(1));
    expect(time()).toBe('0:12');
    expect(screen.getByLabelText('Replay')).toBeInTheDocument();
    expect(phone.stopTune).toHaveBeenCalledTimes(2);

    tap('Replay');
    expect(time()).toBe('0:00');
    expect(screen.getByLabelText('Pause')).toBeInTheDocument();

    expect(pressBack('files')).toBe(true);
    expect(screen.queryByTestId('files-video')).toBeNull();
    expect(phone.stopTune).toHaveBeenCalledTimes(3);
    expect(screen.getByText('Videos')).toBeInTheDocument();
    // Playing a video ended the song: the phone has one tune player.
    tap('Back');
    click('Audio');
    expect(screen.queryByTestId('files-now-playing')).toBeNull();
  });

  it('a playing video pauses when Files goes to the background', () => {
    vi.useFakeTimers();
    const { phone } = fakePhone();
    const ui = (visible: boolean) => (
      <PhoneContext.Provider value={phone}>
        <AppVisibleContext.Provider value={visible}>
          <Files phone={phone} sb={0} />
        </AppVisibleContext.Provider>
      </PhoneContext.Provider>
    );
    const { rerender } = render(ui(true));
    click('Videos');
    tap('Fish tank');
    expect(phone.playTune).toHaveBeenLastCalledWith('lullaby', expect.any(Function));
    act(() => vi.advanceTimersByTime(2500));

    rerender(ui(false));
    expect(phone.stopTune).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(60_000));
    rerender(ui(true));
    expect(screen.getByTestId('files-video-time')).toHaveTextContent('0:02');
    expect(screen.getByLabelText('Play')).toBeInTheDocument();
    expect(phone.playTune).toHaveBeenCalledTimes(1);

    tap('Play');
    act(() => vi.advanceTimersByTime(9500));
    expect(screen.getByLabelText('Replay')).toBeInTheDocument();
  });

  it('search: types on the pretend keyboard, opens a result, Back goes home', () => {
    const { phone, pressBack } = renderApp(Files);
    fireEvent.click(screen.getByTestId('files-search-pill'));
    expect(keyboard(phone)).toMatchObject({ enter: 'search', max: 30, value: '' });
    expect(screen.getByText('Recent files')).toBeInTheDocument();

    act(() => keyboard(phone).onChange!('moon'));
    expect(screen.getByText('1 result')).toBeInTheDocument();
    expect(screen.getByText('IMG_1211.jpg')).toBeInTheDocument();
    act(() => keyboard(phone).onChange!('zzz'));
    expect(screen.getByText('Nothing found')).toBeInTheDocument();

    act(() => keyboard(phone).onClose!());
    expect(screen.getByTestId('files-search')).toHaveTextContent('zzz');
    act(() => keyboard(phone).onChange!(''));
    expect(screen.getByTestId('files-search')).toHaveTextContent('Search files');

    fireEvent.click(screen.getByTestId('files-search'));
    expect(keyboard(phone)).toMatchObject({ value: '' });
    act(() => keyboard(phone).onChange!('grocery'));
    const closes = phone.closeKeyboard.mock.calls.length;
    click('Grocery list.pdf');
    expect(phone.closeKeyboard).toHaveBeenCalledTimes(closes + 1);
    expect(screen.getByTestId('files-doc')).toBeInTheDocument();

    expect(pressBack('files')).toBe(true);
    expect(screen.getByText('Grocery list.pdf')).toBeInTheDocument();
    expect(pressBack('files')).toBe(true);
    expect(phone.closeKeyboard.mock.calls.length).toBeGreaterThan(closes + 1);
    expect(screen.getByText('My Files')).toBeInTheDocument();
  });
});
