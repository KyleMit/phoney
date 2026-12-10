import { createRef, type ComponentProps } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { PhoneContext } from '@/shell/phone/context';
import { fakePhone } from '@/test/renderApp';
import type { ChatterActions } from '../actions';
import { ChatterContext } from '../context';
import { StoryViewer, type StoryViewerHandle } from './StoryViewer';

function openStory(props: Omit<ComponentProps<typeof StoryViewer>, 'sb' | 'ref'>) {
  const { phone } = fakePhone();
  const markSeen = vi.fn();
  const closeStory = vi.fn();
  const sendStoryReply = vi.fn();
  const actions = { markSeen, closeStory, sendStoryReply } as unknown as ChatterActions;
  const viewer = createRef<StoryViewerHandle>();
  render(
    <PhoneContext.Provider value={phone}>
      <ChatterContext.Provider value={actions}>
        <StoryViewer {...props} ref={viewer} sb={0} />
      </ChatterContext.Provider>
    </PhoneContext.Provider>,
  );
  return { phone, markSeen, closeStory, sendStoryReply, viewer };
}

function pointer(
  target: Element,
  type: string,
  { at = 0, ...init }: PointerEventInit & { at?: number } = {},
) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'touch',
    isPrimary: true,
    ...init,
  });
  Object.defineProperty(event, 'timeStamp', { value: at });
  fireEvent(target, event);
}

const progress = () => screen.getByTestId('story-progress');
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));

afterEach(() => vi.useRealTimers());

describe('StoryViewer', () => {
  it('pauses for a hold and consumes the release click', () => {
    vi.useFakeTimers();
    openStory({ owner: 'dad' });
    const next = screen.getByRole('button', { name: 'Next' });
    pointer(next, 'pointerdown');
    tick(250);
    expect(progress()).toHaveClass('paused');
    expect(next.closest('[data-held]')).not.toBeNull();

    pointer(next, 'pointerup', { at: 300 });
    pointer(next, 'click', { detail: 1, at: 300 });
    expect(progress()).not.toHaveClass('paused');
    expect(screen.getByText('Big hike today')).toBeInTheDocument();

    fireEvent.click(next);
    expect(screen.getByText('Handstand!')).toBeInTheDocument();
  });

  it('pauses only until the reply keyboard closes and guards against empty submissions', () => {
    const { phone, sendStoryReply } = openStory({ owner: 'auntie' });
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Send message…' }));
    const { onChange, onClose, onSubmit } = phone.openKeyboard.mock.lastCall![0];
    expect(progress()).toHaveClass('paused');
    expect(screen.getAllByRole('button', { name: /^React / })).toHaveLength(6);
    act(() => onSubmit?.('   '));
    expect(sendStoryReply).not.toHaveBeenCalled();

    act(() => onChange?.('Nice bird'));
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    act(() => onClose?.());
    expect(progress()).not.toHaveClass('paused');
    expect(screen.queryByRole('button', { name: 'React 🔥' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(sendStoryReply).toHaveBeenCalledWith({ owner: 'auntie', idx: 0 }, 'Nice bird');
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
  });

  it('restores an unsent draft when you return to its card after auto-advance', () => {
    const { phone, sendStoryReply } = openStory({ owner: 'dad' });
    fireEvent.click(screen.getByRole('button', { name: 'Send message…' }));
    const keyboard = phone.openKeyboard.mock.lastCall![0];
    act(() => {
      keyboard.onChange?.('Nice hike');
      keyboard.onClose?.();
    });
    expect(progress()).not.toHaveClass('paused');
    const bar = progress();
    fireEvent.animationEnd(bar);
    fireEvent(bar, new Event('webkitAnimationEnd', { bubbles: true }));
    expect(screen.getByText('Handstand!')).toBeInTheDocument();
    expect(screen.queryByText('Nice hike')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByText('Nice hike')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(sendStoryReply).toHaveBeenCalledWith({ owner: 'dad', idx: 0 }, 'Nice hike');
  });

  it('sends a quick reaction for the current card and floats it without closing the story', () => {
    const { phone, closeStory, sendStoryReply } = openStory({ owner: 'dad' });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send message…' }));
    fireEvent.click(screen.getByRole('button', { name: 'React 🔥' }));
    expect(sendStoryReply).toHaveBeenCalledWith({ owner: 'dad', idx: 1 }, '🔥');
    expect(phone.closeKeyboard).toHaveBeenCalledOnce();
    expect(
      screen.getAllByText('🔥').some((element) => element.getAttribute('aria-hidden') === 'true'),
    ).toBe(true);
    expect(closeStory).not.toHaveBeenCalled();
  });

  it('opens the viewers list on your story and lets Back dismiss it first', () => {
    vi.useFakeTimers();
    const { closeStory, viewer } = openStory({ owner: 'me' });
    expect(screen.queryByRole('button', { name: 'Send message…' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Seen by 3' }));
    const list = screen.getByRole('dialog', { name: 'Story viewers' });
    expect(within(list).getByText('Mommy')).toBeInTheDocument();
    expect(within(list).getByText('Daddy')).toBeInTheDocument();
    expect(within(list).getByText('Grandma')).toBeInTheDocument();

    act(() => viewer.current?.back());
    expect(screen.queryByRole('dialog', { name: 'Story viewers' })).toBeNull();
    expect(closeStory).not.toHaveBeenCalled();
    act(() => viewer.current?.back());
    tick(370);
    expect(closeStory).toHaveBeenCalledOnce();
  });

  it('swipes between owners and dismisses only after crossing the pull threshold', () => {
    vi.useFakeTimers();
    const { markSeen, closeStory } = openStory({ owner: 'dad', order: ['me', 'dad', 'bunny'] });
    const next = screen.getByRole('button', { name: 'Next' });
    pointer(next, 'pointerdown');
    pointer(next, 'pointermove', { clientX: -75, at: 60 });
    pointer(next, 'pointerup', { clientX: -100, at: 90 });
    expect(screen.getByText('Snack time')).toBeInTheDocument();
    expect(markSeen).toHaveBeenCalledWith('bunny');

    pointer(next, 'pointerdown');
    pointer(next, 'pointermove', { clientY: 105, at: 100 });
    pointer(next, 'pointerup', { clientY: 105, at: 210 });
    tick(400);
    expect(closeStory).not.toHaveBeenCalled();

    pointer(next, 'pointerdown');
    pointer(next, 'pointermove', { clientY: 125, at: 100 });
    pointer(next, 'pointerup', { clientY: 125, at: 210 });
    tick(370);
    expect(closeStory).toHaveBeenCalledOnce();
  });
});
