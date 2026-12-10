import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { useSheetSwipe, completesSheetSwipe, sheetProgress } from '@/shell/gestures/sheetSwipe';
import styles from './BottomSheet.module.css';

interface Props {
  title: string;
  children: ReactNode;
  onClose(): void;
  returnFocus?: HTMLElement | null;
}

export function BottomSheet({ title, children, onClose, returnFocus }: Props) {
  const id = useId();
  const layer = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = sheet.current;
    if (!panel) return;
    const previous =
      returnFocus ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    (panel.querySelector<HTMLElement>('button:not([disabled])') ?? panel).focus({
      preventScroll: true,
    });
    return () => {
      requestAnimationFrame(() => {
        if (
          previous?.isConnected &&
          !panel.isConnected &&
          document.activeElement === document.body
        ) {
          previous.focus({ preventScroll: true });
        }
      });
    };
  }, [returnFocus]);
  const containFocus = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !sheet.current) return;
    const buttons = sheet.current.querySelectorAll<HTMLElement>('button:not([disabled])');
    const target = event.shiftKey ? buttons[buttons.length - 1] : buttons[0];
    const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
    if (!target || document.activeElement === edge) {
      event.preventDefault();
      target?.focus();
    }
  };
  const reset = () => {
    layer.current?.style.removeProperty('--sheet-progress');
    sheet.current?.style.removeProperty('transition');
  };
  const { bind } = useSheetSwipe<HTMLDivElement>({
    scale: 1,
    startSwipe() {
      const panel = sheet.current;
      if (!panel) return;
      const ratio = panel.getBoundingClientRect().width / panel.offsetWidth || 1;
      const toLayout = 1 / ratio;
      const height = panel.offsetHeight;
      return {
        move(dy) {
          panel.style.animation = 'none';
          panel.style.transition = 'none';
          layer.current?.style.setProperty(
            '--sheet-progress',
            String(sheetProgress(height, dy * toLayout, 1)),
          );
        },
        end(dy, vy) {
          if (completesSheetSwipe(sheetProgress(height, dy * toLayout, 1), vy * toLayout, 1))
            onClose();
          else reset();
        },
        cancel: reset,
      };
    },
  });
  return (
    <div ref={layer} className={styles.layer}>
      <button
        type="button"
        className={styles.scrim}
        tabIndex={-1}
        onClick={onClose}
        aria-label="Dismiss"
      />
      <div
        ref={sheet}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        onKeyDown={containFocus}
      >
        <div className={styles.handleArea} {...bind} aria-hidden="true">
          <div className={styles.handle} />
        </div>
        <h2 className={styles.title} id={id}>
          {title}
        </h2>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
