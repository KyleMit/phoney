import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import type { AppId, CallLogEntry, Intent, PhoneServices, StatusTone } from './types';

export const PhoneContext = createContext<PhoneServices | null>(null);

/** True while this app's layer is the one on screen. Provided per app layer. */
export const AppVisibleContext = createContext(true);

/** The shell's call log (newest first), for the Phone app's Recents. */
export const CallLogContext = createContext<readonly CallLogEntry[]>([]);

/** The phone services (stable for the life of the shell). */
export function usePhone(): PhoneServices {
  const phone = useContext(PhoneContext);
  if (!phone) throw new Error('usePhone() must be used inside the phone shell');
  return phone;
}

export function useSound(): PhoneServices['sound'] {
  return usePhone().sound;
}

export function useKeyboard() {
  const phone = usePhone();
  return useMemo(
    () => ({ open: phone.openKeyboard, close: phone.closeKeyboard, setValue: phone.setKbValue }),
    [phone],
  );
}

/**
 * False while the app is in the background. Use it to pause intervals and
 * rAF loops: `useInterval(tick, useAppVisible() ? 1000 : null)`.
 * (CSS animations in hidden layers are paused by the shell automatically.)
 */
export function useAppVisible(): boolean {
  return useContext(AppVisibleContext);
}

export function useCallLog(): readonly CallLogEntry[] {
  return useContext(CallLogContext);
}

/**
 * Registers the app's handler for the nav Back button. Return true when the
 * app handled it (closed a sheet, went up a screen); false sends the phone home.
 * Always calls the latest `handler`, so it can read current state freely.
 */
export function useBackHandler(appId: AppId, handler: () => boolean): void {
  const phone = usePhone();
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    phone.registerBack(appId, () => latest.current());
  }, [phone, appId]);
}

/** Sets the status-bar icon tone for the app's current screen. */
export function useStatusTone(appId: AppId, tone: StatusTone): void {
  const phone = usePhone();
  useEffect(() => {
    phone.setTone(appId, tone);
  }, [phone, appId, tone]);
}

/**
 * Runs `apply` once for each new intent: the one the app was opened with, and
 * each later `phone.open(app, intent)` (every open gets a fresh `seq`).
 * Prototype equivalent: `applyIntent` in componentDidMount/componentDidUpdate.
 */
export function useIntent<I extends object>(
  intent: Intent<I> | undefined,
  apply: (intent: Intent<I>) => void,
): void {
  const latest = useRef({ intent, apply });
  useEffect(() => {
    latest.current = { intent, apply };
  });
  const seq = intent?.seq;
  useEffect(() => {
    const { intent: current, apply: run } = latest.current;
    if (seq !== undefined && current) run(current);
  }, [seq]);
}
