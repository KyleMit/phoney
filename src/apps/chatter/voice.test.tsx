import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppVisibleContext, PhoneContext } from '@/shell/phone/context';
import { fakePhone } from '@/test/renderApp';
import { VoiceNote } from './components/VoiceNote';
import { VoiceRecording } from './components/VoiceRecording';
import { useChatterVoicePlayer } from './voicePlayback';
import { useVoiceRecorder } from './voiceRecorder';
import { voiceBars } from './voiceWaveform';

function Fixture({ onSend }: { onSend(n: number): void }) {
  const player = useChatterVoicePlayer();
  const recorder = useVoiceRecorder();
  const start = () => {
    player.pause();
    player.clearPreview();
    recorder.start();
  };
  const send = () => {
    const seconds = recorder.take();
    player.clearPreview();
    if (seconds !== null) onSend(seconds);
  };
  return (
    <>
      <div data-testid="first-note">
        <VoiceNote
          player={player}
          source={{ key: 1, durationMs: 8000 }}
          seed={1}
          outgoing={false}
        />
      </div>
      <div data-testid="second-note">
        <VoiceNote player={player} source={{ key: 2, durationMs: 6000 }} seed={2} outgoing />
      </div>
      {recorder.recording ? (
        <VoiceRecording
          recording={recorder.recording}
          player={player}
          onStop={recorder.stop}
          onDiscard={recorder.discard}
          onSend={send}
        />
      ) : (
        <button type="button" onClick={start}>
          Record
        </button>
      )}
    </>
  );
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function setup() {
  const { phone } = fakePhone();
  const onSend = vi.fn();
  const app = (visible: boolean) => (
    <PhoneContext.Provider value={phone}>
      <AppVisibleContext.Provider value={visible}>
        <Fixture onSend={onSend} />
      </AppVisibleContext.Provider>
    </PhoneContext.Provider>
  );
  const { rerender } = render(app(true));
  return { phone, onSend, visibility: (visible: boolean) => rerender(app(visible)) };
}

describe('Chatter voice controls', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('uses distinct, stable waveforms per note', () => {
    expect(voiceBars(1)).toEqual(voiceBars(1));
    expect(voiceBars(1)).not.toEqual(voiceBars(2));
    expect(voiceBars(1)).toHaveLength(24);
  });

  it('pauses a recording at the moment Chatter loses visibility and previews it without sending', () => {
    const { onSend, phone, visibility } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    advance(2760);
    visibility(false);
    advance(32_000);
    visibility(true);

    const recording = within(screen.getByTestId('voice-recording'));
    expect(recording.getByText('0:02')).toBeVisible();
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.click(recording.getByRole('button', { name: 'Play voice message' }));
    expect(phone.sound).toHaveBeenCalledWith('babble');
    fireEvent.click(recording.getByRole('button', { name: 'Send recording' }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith(2);
    expect(screen.queryByTestId('voice-recording')).not.toBeInTheDocument();
  });

  it('opens a preview at the cap and only sends after an explicit action', () => {
    const { onSend } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    advance(31_000);
    const recording = within(screen.getByTestId('voice-recording'));
    expect(recording.getByRole('button', { name: 'Play voice message' })).toBeVisible();
    expect(recording.getByText('0:30')).toBeVisible();
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.click(recording.getByRole('button', { name: 'Delete recording' }));
    advance(180);
    expect(screen.queryByTestId('voice-recording')).not.toBeInTheDocument();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('stops to a preview manually and can also send directly while recording', () => {
    const { onSend } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    advance(1000);
    fireEvent.click(screen.getByRole('button', { name: 'Stop recording' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send recording' }));
    expect(onSend).toHaveBeenNthCalledWith(1, 1);

    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    advance(3400);
    fireEvent.click(screen.getByRole('button', { name: 'Send recording' }));
    expect(onSend).toHaveBeenNthCalledWith(2, 3);
  });

  it('seeks and changes speed without jumping to the start, and pauses a previous note', () => {
    setup();
    const one = within(screen.getByTestId('first-note'));
    const two = within(screen.getByTestId('second-note'));

    const slider = one.getByRole('slider');
    for (let i = 0; i < 4; i++) fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(one.getByText('0:04')).toBeVisible();
    fireEvent.click(one.getByRole('button', { name: 'Play voice message' }));
    fireEvent.click(one.getByRole('button', { name: 'Playback speed 1×' }));
    fireEvent.click(one.getByRole('button', { name: 'Playback speed 1.5×' }));
    advance(1000);
    expect(one.getByText('0:02')).toBeVisible();

    fireEvent.click(two.getByRole('button', { name: 'Play voice message' }));
    expect(one.getByRole('button', { name: 'Play voice message' })).toBeVisible();
    expect(two.getByRole('button', { name: 'Pause voice message' })).toBeVisible();
  });

  it('seeks on a tap or a horizontal drag without stealing vertical scroll', () => {
    setup();
    const one = within(screen.getByTestId('first-note'));
    const slider = one.getByRole('slider');
    Object.defineProperty(slider, 'setPointerCapture', { value: vi.fn() });
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 200, 28));

    const touch = { pointerId: 1, pointerType: 'touch', button: 0, clientX: 200, clientY: 14 };
    fireEvent.pointerDown(slider, touch);
    fireEvent.pointerMove(slider, { ...touch, clientY: 64 });
    fireEvent.pointerCancel(slider, touch);
    expect(slider).toHaveAttribute('aria-valuenow', '0');

    fireEvent.pointerDown(slider, touch);
    fireEvent.pointerUp(slider, touch);
    expect(slider).toHaveAttribute('aria-valuenow', '50');

    fireEvent.pointerDown(slider, touch);
    fireEvent.pointerMove(slider, { ...touch, clientX: 260 });
    expect(slider).toHaveAttribute('aria-valuenow', '80');
    fireEvent.pointerUp(slider, { ...touch, clientX: 280 });
    expect(slider).toHaveAttribute('aria-valuenow', '90');
  });

  it('pauses sound and playback while hidden and resumes at the same position', () => {
    const { phone, visibility } = setup();
    const one = within(screen.getByTestId('first-note'));
    fireEvent.click(one.getByRole('button', { name: 'Play voice message' }));
    advance(2000);
    visibility(false);
    const sounds = phone.sound.mock.calls.length;
    advance(10_000);
    expect(phone.sound).toHaveBeenCalledTimes(sounds);

    visibility(true);
    expect(one.getByText('0:06')).toBeVisible();
    expect(one.getByRole('button', { name: 'Pause voice message' })).toBeVisible();
    advance(1000);
    expect(one.getByText('0:05')).toBeVisible();
  });
});
