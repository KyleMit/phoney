import type { KeyboardEvent } from 'react';

export function containDialogFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const dialog = event.currentTarget;
  const buttons = dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]):not([tabindex="-1"])',
  );
  const first = buttons[0];
  const last = buttons[buttons.length - 1];
  const active = document.activeElement;
  if (!first || active === dialog || active === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
