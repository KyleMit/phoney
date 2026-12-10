import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { quickStore, toggleQuick, useQuickSettings } from './useQuickSettings';

afterEach(() => quickStore.reset());

it.each([true, false])('restores Wi-Fi set to %s before Airplane mode after a reload', (wifi) => {
  quickStore.set({ ...quickStore.get(), wifi });
  const beforeReload = renderHook(useQuickSettings);
  act(() => {
    beforeReload.result.current.toggle('airplane');
  });
  expect(beforeReload.result.current.quick).toMatchObject({
    airplane: true,
    wifi: false,
    wifiBeforeAirplane: wifi,
  });
  beforeReload.unmount();

  const afterReload = renderHook(useQuickSettings);
  act(() => {
    afterReload.result.current.toggle('airplane');
  });
  expect(afterReload.result.current.quick).toMatchObject({ airplane: false, wifi });
  expect(afterReload.result.current.quick).not.toHaveProperty('wifiBeforeAirplane');
});

it('turns Wi-Fi back on after leaving Airplane mode in legacy settings', () => {
  localStorage.setItem(
    quickStore.key,
    JSON.stringify({ v: 1, d: { wifi: false, airplane: true } }),
  );

  expect(toggleQuick(quickStore.get(), 'airplane')).toMatchObject({ airplane: false, wifi: true });
});

it('allows switching Wi-Fi on in Airplane mode without replacing the saved value', () => {
  const airplane = toggleQuick({ ...quickStore.get(), wifi: false }, 'airplane');
  const reconnected = toggleQuick(airplane, 'wifi');

  expect(reconnected).toMatchObject({ airplane: true, wifi: true, wifiBeforeAirplane: false });
  expect(toggleQuick(reconnected, 'airplane')).toMatchObject({ airplane: false, wifi: false });
});
