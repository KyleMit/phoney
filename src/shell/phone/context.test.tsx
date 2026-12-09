import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Intent } from './types';
import { useIntent } from './context';

function Probe({ intent, apply }: { intent?: Intent<{ chat: string }>; apply(i: unknown): void }) {
  useIntent(intent, apply);
  return null;
}

describe('useIntent', () => {
  it('applies the initial intent and each new seq exactly once', () => {
    const apply = vi.fn();
    const { rerender } = render(<Probe intent={{ chat: 'mom', seq: 1 }} apply={apply} />);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenLastCalledWith({ chat: 'mom', seq: 1 });

    rerender(<Probe intent={{ chat: 'mom', seq: 1 }} apply={() => apply('stale')} />);
    expect(apply).toHaveBeenCalledTimes(1);

    rerender(<Probe intent={{ chat: 'dad', seq: 2 }} apply={apply} />);
    expect(apply).toHaveBeenCalledTimes(2);
    expect(apply).toHaveBeenLastCalledWith({ chat: 'dad', seq: 2 });
  });

  it('does nothing without an intent', () => {
    const apply = vi.fn();
    render(<Probe apply={apply} />);
    expect(apply).not.toHaveBeenCalled();
  });
});
