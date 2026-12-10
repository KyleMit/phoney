import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDrag, type DragOptions } from './useDrag';

function Probe({ onClick, ...options }: DragOptions<HTMLDivElement> & { onClick?(): void }) {
  const { bind, cancel } = useDrag(options);
  return (
    <>
      <div {...bind} data-testid="gesture">
        <button onClick={onClick}>
          <span>Icon</span>
        </button>
        <button onPointerDown={(e) => e.stopPropagation()} onClick={onClick}>
          Sibling
        </button>
      </div>
      <button onClick={cancel}>Outside</button>
    </>
  );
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

afterEach(() => vi.useRealTimers());

describe('useDrag', () => {
  it('captures on the original press target and lets a tap click the nested button', () => {
    const onEnd = vi.fn();
    const onClick = vi.fn();
    render(<Probe axis="both" scale={1} onEnd={onEnd} onClick={onClick} />);
    const icon = screen.getByText('Icon');
    const capture = vi.fn();
    Object.defineProperty(icon, 'setPointerCapture', { value: capture });

    pointer(icon, 'pointerdown');
    pointer(icon, 'pointerup', { clientX: 3, at: 30 });
    pointer(icon, 'click', { detail: 1 });

    expect(capture).toHaveBeenCalledWith(1);
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ isTap: true }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('locks after scaled slop, measures the last 100 ms, and handles release outside the surface', () => {
    const onMove = vi.fn();
    const onEnd = vi.fn();
    render(<Probe axis="y" scale={0.5} onMove={onMove} onEnd={onEnd} />);
    const gesture = screen.getByTestId('gesture');
    const outside = screen.getByText('Outside');
    pointer(gesture, 'pointerdown');
    pointer(gesture, 'pointermove', { clientX: 1, clientY: -4, at: 10 });
    expect(onMove).not.toHaveBeenCalled();

    pointer(outside, 'pointermove', { clientX: 4, clientY: -10, at: 60 });
    pointer(outside, 'pointermove', { clientX: 24, clientY: -30, at: 110 });
    pointer(outside, 'pointerup', { clientX: 40, clientY: -45, at: 185 });

    expect(onMove.mock.calls).toEqual([[{ dx: 0, dy: -20 }], [{ dx: 0, dy: -60 }]]);
    expect(onEnd).toHaveBeenCalledWith({
      dx: 0,
      dy: -90,
      vx: 0,
      vy: -0.5,
      isTap: false,
      longPressed: false,
    });
  });

  it('cancels on a second contact outside the surface and suppresses the first pointer click', () => {
    const onCancel = vi.fn();
    const onEnd = vi.fn();
    const onClick = vi.fn();
    render(<Probe axis="both" scale={1} onCancel={onCancel} onEnd={onEnd} onClick={onClick} />);
    const icon = screen.getByText('Icon');
    const outside = screen.getByText('Outside');

    pointer(icon, 'pointerdown', { clientX: 120, clientY: 530 });
    pointer(outside, 'pointerdown', { pointerId: 2, clientX: 300, clientY: 720, isPrimary: false });
    pointer(icon, 'pointerup', { clientX: 120, clientY: 530 });
    pointer(outside, 'pointerup', { pointerId: 2, isPrimary: false });
    pointer(icon, 'click', { detail: 1 });

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onEnd).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();

    pointer(icon, 'pointerdown', { pointerId: 3, isPrimary: false });
    pointer(icon, 'pointerup', { pointerId: 3, isPrimary: false });
    expect(onEnd).not.toHaveBeenCalled();

    pointer(icon, 'pointerdown', { pointerId: 4 });
    pointer(icon, 'pointerup', { pointerId: 4 });
    pointer(icon, 'click', { pointerId: 4, detail: 1 });
    expect(onEnd).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it.each(['pointercancel', 'lostpointercapture'])('cancels only the tracked %s', (event) => {
    const onCancel = vi.fn();
    const onEnd = vi.fn();
    render(<Probe axis="both" scale={1} onCancel={onCancel} onEnd={onEnd} />);
    const gesture = screen.getByTestId('gesture');

    pointer(gesture, 'pointerdown');
    pointer(gesture, event, { pointerId: 2 });
    expect(onCancel).not.toHaveBeenCalled();
    pointer(gesture, event);
    pointer(gesture, 'pointerup');

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('allows a later click when its press opts out after a cancellation', () => {
    const shouldStart = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
    const onClick = vi.fn();
    render(<Probe axis="both" scale={1} shouldStart={shouldStart} onClick={onClick} />);
    const icon = screen.getByText('Icon');

    pointer(icon, 'pointerdown', { pointerType: 'mouse' });
    pointer(icon, 'pointercancel', { pointerType: 'mouse' });
    pointer(icon, 'pointerdown', { pointerType: 'mouse' });
    pointer(icon, 'pointerup', { pointerType: 'mouse' });
    pointer(icon, 'click', { pointerType: 'mouse', detail: 1 });

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('distinguishes holding within slop from moving before the hold', () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const onEnd = vi.fn();
    render(
      <Probe axis="both" scale={1} longPressMs={500} onEnd={onEnd} onLongPress={onLongPress} />,
    );
    const gesture = screen.getByTestId('gesture');

    pointer(gesture, 'pointerdown');
    pointer(gesture, 'pointermove', { clientX: 6, at: 100 });
    act(() => vi.advanceTimersByTime(500));
    pointer(gesture, 'pointerup', { clientX: 6, at: 500 });
    expect(onEnd).toHaveBeenLastCalledWith(
      expect.objectContaining({ isTap: false, longPressed: true }),
    );

    pointer(gesture, 'pointerdown');
    pointer(gesture, 'pointermove', { clientX: 12, at: 100 });
    act(() => vi.advanceTimersByTime(500));
    pointer(gesture, 'pointerup', { clientX: 13, at: 500 });
    expect(onEnd).toHaveBeenLastCalledWith(
      expect.objectContaining({ isTap: false, longPressed: false }),
    );
    expect(onLongPress).toHaveBeenCalledOnce();
  });

  it('suppresses a drag click and leaves keyboard activation alone', () => {
    const onClick = vi.fn();
    render(<Probe axis="both" scale={1} onClick={onClick} />);
    const icon = screen.getByText('Icon');
    pointer(icon, 'pointerdown');
    pointer(icon, 'pointermove', { clientX: 15, at: 40 });
    pointer(icon, 'pointerup', { clientX: 1, at: 50 });

    fireEvent.click(icon);
    pointer(icon, 'click', { detail: 1 });
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('suppresses a retargeted click without pointer identity but allows a fresh sibling press', () => {
    const onClick = vi.fn();
    render(<Probe axis="both" scale={1} onClick={onClick} />);
    const icon = screen.getByText('Icon');
    const sibling = screen.getByText('Sibling');

    const drag = () => {
      pointer(icon, 'pointerdown');
      pointer(icon, 'pointerup', { clientX: 20, at: 50 });
    };

    drag();
    fireEvent.click(sibling, { detail: 1 });
    expect(onClick).not.toHaveBeenCalled();

    drag();
    pointer(sibling, 'pointerdown');
    pointer(sibling, 'pointerup');
    fireEvent.click(sibling, { detail: 1 });
    expect(onClick).toHaveBeenCalledOnce();
  });
});
