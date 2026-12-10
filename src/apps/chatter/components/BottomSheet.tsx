import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useSheetSwipe, completesSheetSwipe, sheetProgress } from '@/shell/gestures/sheetSwipe';
import { containDialogFocus } from './dialogFocus';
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
        onKeyDown={containDialogFocus}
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
