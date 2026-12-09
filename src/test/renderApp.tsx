import type { ComponentType, ReactElement } from 'react';
import { act, render } from '@testing-library/react';
import { vi, type Mock } from 'vitest';
import type { AppProps, Intent, PhoneServices } from '@/shell/phone/types';
import { PhoneContext } from '@/shell/phone/context';

type Mocked<T> = {
  [K in keyof T]: T[K] extends (...a: infer A) => infer R ? Mock<(...a: A) => R> : T[K];
};

/** PhoneServices with every method a vi.fn(); Back handlers are kept so tests can press Back. */
export function fakePhone(overrides: Partial<PhoneServices> = {}) {
  const back = new Map<string, () => boolean>();
  const phone: Mocked<PhoneServices> = {
    sbH: 0,
    open: vi.fn(),
    home: vi.fn(),
    registerBack: vi.fn((id, fn) => void back.set(id, fn)),
    openKeyboard: vi.fn(),
    closeKeyboard: vi.fn(),
    setKbValue: vi.fn(),
    sound: vi.fn(),
    vibrate: vi.fn(),
    toast: vi.fn(),
    notify: vi.fn(),
    call: vi.fn(),
    playTune: vi.fn(() => 0),
    stopTune: vi.fn(),
    setTone: vi.fn(),
    isActive: vi.fn(() => true),
    ...(overrides as object),
  };
  /** Presses the nav Back button for `id`; returns whether the app handled it. */
  const pressBack = (id: string) => {
    let handled = false;
    act(() => {
      handled = back.get(id)?.() ?? false;
    });
    return handled;
  };
  return { phone, pressBack };
}

/** Renders an app root the way the shell does (inside PhoneContext, sb = 0). */
export function renderApp<I extends object>(
  App: ComponentType<AppProps<I>>,
  opts: { intent?: Intent<I>; phone?: ReturnType<typeof fakePhone> } = {},
) {
  const fake = opts.phone ?? fakePhone();
  const ui = (intent?: Intent<I>): ReactElement => (
    <PhoneContext.Provider value={fake.phone}>
      <App phone={fake.phone} sb={0} intent={intent} />
    </PhoneContext.Provider>
  );
  const result = render(ui(opts.intent));
  return {
    ...result,
    ...fake,
    /** Re-renders with a new intent, as when another app opens this one again. */
    sendIntent: (intent: Intent<I>) => result.rerender(ui(intent)),
  };
}
