import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCall } from './useCall';

const request = { id: 'dad', name: 'Daddy', bg: '#2f6fed' };
const started = 10_000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(started);
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => vi.useRealTimers());

describe('pretend call completion metadata', () => {
  const mount = (sound = vi.fn()) => renderHook(() => useCall({ sound, vibrate: vi.fn() }));

  it('completes the exact entry once with connected time and the final call mode', () => {
    const sound = vi.fn();
    const { result } = mount(sound);
    act(() => {
      result.current.start(request);
      result.current.start({ ...request, id: 'mom', name: 'Mommy' });
    });
    expect(result.current.log).toHaveLength(1);
    expect(result.current.log[0]).toMatchObject({ id: 'dad', at: started });
    expect(result.current.log[0]?.completed).toBeUndefined();
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.call?.phase).toBe('connected');
    act(() => result.current.toggle('video'));

    act(() => vi.advanceTimersByTime(4250));
    act(() => {
      result.current.end();
      result.current.end();
    });
    expect(sound.mock.calls.filter(([name]) => name === 'end')).toHaveLength(1);
    expect(result.current.log[0]).toMatchObject({
      id: 'dad',
      at: started,
      video: false,
      completed: { at: started + 7250, durationSeconds: 4, video: true },
    });
  });

  it('records an ended ring without inventing a connected duration', () => {
    const { result } = mount();
    act(() => result.current.start({ ...request, video: true }));
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.end());
    expect(result.current.log[0]).toMatchObject({
      at: started,
      video: true,
      completed: { at: started + 1000, durationSeconds: null, video: true },
    });
    act(() => vi.advanceTimersByTime(1200));
    act(() => result.current.start({ ...request, id: 'mom' }));
    expect(result.current.log[0]?.completed).toBeUndefined();
    expect(result.current.log[1]?.completed?.at).toBe(started + 1000);
  });
});
