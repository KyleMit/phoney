import { useEffect, useState, type ReactNode } from 'react';
import styles from './ScreenStack.module.css';

export type ScreenMotion = 'push' | 'pop';

interface Screen<T> {
  key: string;
  value: T;
}

interface Props<T> {
  screen: T;
  screenKey(screen: T): string;
  motion(from: T, to: T): ScreenMotion | null;
  blocked?: boolean;
  retain?: T;
  children(screen: T, active: boolean): ReactNode;
}

/** Keep both frames during motion, and optionally retain one covered screen. */
export function ScreenStack<T>({
  screen,
  screenKey,
  motion,
  blocked = false,
  retain,
  children,
}: Props<T>) {
  const key = screenKey(screen);
  const [stack, setStack] = useState<{
    current: Screen<T>;
    leaving?: Screen<T>;
    motion?: ScreenMotion;
  }>(() => ({ current: { key, value: screen } }));

  if (key !== stack.current.key) {
    const direction = motion(stack.current.value, screen);
    setStack({
      current: { key, value: screen },
      ...(direction ? { leaving: stack.current, motion: direction } : {}),
    });
  }

  useEffect(() => {
    if (!stack.leaving) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => setStack((current) => (current === stack ? { current: stack.current } : current)),
      reduced ? 160 : 320,
    );
    return () => window.clearTimeout(timer);
  }, [stack]);

  let frames = stack.leaving ? [stack.leaving, { key, value: screen }] : [{ key, value: screen }];
  if (retain !== undefined) {
    const retainKey = screenKey(retain);
    const retained = frames.find((frame) => frame.key === retainKey) ?? {
      key: retainKey,
      value: retain,
    };
    // Moving the chat node on pop can reset the browser's native scroll position.
    frames = [retained, ...frames.filter((frame) => frame.key !== retainKey)];
  }
  return (
    <div className={styles.stack} data-motion={stack.motion}>
      {frames.map((frame) => {
        const active = frame.key === key;
        const leaving = !active && frame.key === stack.leaving?.key;
        return (
          <div
            key={frame.key}
            className={styles.frame}
            inert={!active || blocked}
            aria-hidden={!active || blocked || undefined}
            data-screen={frame.key}
            data-leaving={leaving || undefined}
            data-covered={(!active && !leaving) || undefined}
          >
            {children(frame.value, active)}
          </div>
        );
      })}
    </div>
  );
}
