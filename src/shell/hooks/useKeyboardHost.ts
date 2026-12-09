import { useCallback, useRef, useState } from 'react';
import type {
  KeyAction,
  KeyboardMode,
  KeyboardOptions,
  KeyboardVariant,
  EnterKey,
} from '../phone/types';
import { applyKeyAction, capNext } from '../keyboard/textBuffer';
import { KEYBOARD_THEMES } from '../keyboard/data/themes';

export interface KeyboardHostState {
  open: boolean;
  variant: KeyboardVariant;
  enter: EnterKey;
  /** Next letter should be upper case (auto-capitalize). */
  cap: boolean;
  /** Bumps on every openKeyboard so the keyboard resets its mode/suggestions. */
  seq: number;
  startMode: KeyboardMode;
}

const DEFAULT_MAX = 300;

/**
 * The shell side of the on-screen keyboard. The shell owns the text buffer
 * (in a ref, so typing doesn't re-render the shell) and applies keyboard
 * actions with the pure applyKeyAction reducer.
 */
export function useKeyboardHost() {
  const [state, setState] = useState<KeyboardHostState>({
    open: false,
    variant: 'text',
    enter: 'return',
    cap: true,
    seq: 0,
    startMode: 'abc',
  });
  const [bg, setBg] = useState(KEYBOARD_THEMES[0]!.bg);
  const optsRef = useRef<KeyboardOptions | null>(null);
  const valueRef = useRef('');
  const openRef = useRef(false);

  const syncCap = useCallback(() => {
    const cap = capNext(valueRef.current);
    setState((s) => (s.cap === cap ? s : { ...s, cap }));
  }, []);

  const open = useCallback((o: KeyboardOptions) => {
    const prev = optsRef.current;
    optsRef.current = o;
    valueRef.current = o.value ?? '';
    openRef.current = true;
    if (prev && prev !== o) prev.onClose?.();
    setState((s) => ({
      open: true,
      variant: o.variant ?? 'text',
      enter: o.enter ?? 'return',
      cap: capNext(valueRef.current),
      seq: s.seq + 1,
      startMode: o.mode ?? 'abc',
    }));
  }, []);

  const close = useCallback(() => {
    const o = optsRef.current;
    if (!o && !openRef.current) return;
    optsRef.current = null;
    openRef.current = false;
    setState((s) => (s.open ? { ...s, open: false } : s));
    o?.onClose?.();
  }, []);

  const setValue = useCallback(
    (v: string) => {
      valueRef.current = v ?? '';
      syncCap();
    },
    [syncCap],
  );

  const onAction = useCallback(
    (a: KeyAction) => {
      if (a.type === 'theme') {
        setBg(a.bg);
        return;
      }
      const o = optsRef.current;
      if (!o) return;
      if (o.onKey) {
        o.onKey(a);
        return;
      }
      if (a.type === 'enter') {
        if (o.onSubmit) {
          const r = o.onSubmit(valueRef.current);
          if (typeof r === 'string' && optsRef.current === o) {
            valueRef.current = r;
            o.onChange?.(r);
          }
        } else {
          close();
        }
        syncCap();
        return;
      }
      if (a.type === 'gif' || a.type === 'sticker') {
        if (o.onRich) {
          o.onRich(a);
          return;
        }
        a = { type: 'text', text: a.emoji };
      }
      if (a.type === 'more') return;
      const v = applyKeyAction(valueRef.current, a, o.max ?? DEFAULT_MAX);
      valueRef.current = v;
      o.onChange?.(v);
      syncCap();
    },
    [close, syncCap],
  );

  const isOpen = useCallback(() => openRef.current, []);

  return { state, bg, open, close, setValue, onAction, isOpen };
}
