/**
 * Event-level lockdown that CSS alone can't do. The CSS half lives in
 * styles/global.css (touch-action, overscroll-behavior, user-select).
 */
export function installLockdown(doc: Document = document): () => void {
  const prevent = (e: Event) => e.preventDefault();
  const pinch = (e: TouchEvent) => {
    if (e.touches.length > 1) e.preventDefault();
  };
  const opts = { passive: false } as const;
  const noop = () => {};
  doc.addEventListener('contextmenu', prevent);
  doc.addEventListener('dragstart', prevent);
  doc.addEventListener('selectstart', prevent);
  // iOS Safari ignores user-scalable=no; these block pinch-zoom there.
  doc.addEventListener('gesturestart', prevent, opts);
  doc.addEventListener('touchmove', pinch, opts);
  // iOS only applies :active styles when a touchstart listener exists.
  doc.addEventListener('touchstart', noop, { passive: true });
  return () => {
    doc.removeEventListener('contextmenu', prevent);
    doc.removeEventListener('dragstart', prevent);
    doc.removeEventListener('selectstart', prevent);
    doc.removeEventListener('gesturestart', prevent);
    doc.removeEventListener('touchmove', pinch);
    doc.removeEventListener('touchstart', noop);
  };
}
