import { useLayoutEffect, useRef, type RefObject } from 'react';
import { localScale } from './timeline';

interface Layout {
  rows: Map<HTMLElement, number>;
  newest: number;
  typing: boolean;
  pinned: boolean;
}

interface ReceiptLocation {
  id: string;
  x: number;
  y: number;
}

function writeScroll(scroller: HTMLElement) {
  scroller.style.setProperty('--gradient-scroll', `${scroller.scrollTop}px`);
}

/** Offset coordinates stay fixed while a row's visual transform animates. */
function layoutTop(element: HTMLElement, scroller: HTMLElement): number {
  let y = 0;
  let offsetParent: HTMLElement | null = element;
  while (offsetParent && offsetParent !== scroller) {
    y += offsetParent.offsetTop;
    const next: Element | null = offsetParent.offsetParent;
    offsetParent = next instanceof HTMLElement ? next : null;
  }
  return y;
}

/** Record each bubble's offset on layout. Scroll updates only one shared CSS property. */
function fitGradient(scroller: HTMLElement) {
  scroller.style.setProperty('--gradient-height', `${scroller.clientHeight}px`);
  writeScroll(scroller);
  for (const bubble of scroller.querySelectorAll<HTMLElement>('[data-bubble-gradient]')) {
    const anchor = bubble.closest<HTMLElement>('[data-msg-anchor]');
    if (anchor) bubble.style.setProperty('--gradient-top', `${layoutTop(anchor, scroller)}px`);
  }
}

/** Keep older rows moving with a fresh arrival, without animating the viewport while reading back. */
export function useTimelineLayout(
  scroller: RefObject<HTMLDivElement | null>,
  newest: number,
  typing: boolean,
  timeId: number | null,
  receiptId: number,
  layoutVersion: unknown,
) {
  const previous = useRef<Layout | undefined>(undefined);
  const seen = useRef<ReceiptLocation | undefined>(undefined);
  const tracking = useRef(new Map<HTMLElement, Animation>());
  const onScroll = () => {
    const scroll = scroller.current;
    if (!scroll) return;
    writeScroll(scroll);
    if (previous.current) previous.current.pinned = scroll.scrollTop >= -1;
  };

  useLayoutEffect(() => {
    const scroll = scroller.current;
    if (!scroll || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => fitGradient(scroll));
    observer.observe(scroll);
    if (scroll.firstElementChild) observer.observe(scroll.firstElementChild);
    return () => observer.disconnect();
  }, [scroller]);

  useLayoutEffect(() => {
    const scroll = scroller.current;
    if (!scroll) return;
    fitGradient(scroll);
    const animations = tracking.current;
    for (const motion of animations.values()) motion.cancel();
    animations.clear();
    const rect = scroll.getBoundingClientRect();
    const scale = localScale(scroll);
    const old = previous.current;
    const pinned = scroll.scrollTop >= -1;
    const arrival = old?.pinned && pinned && (old.newest !== newest || (!old.typing && typing));
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const rows = new Map<HTMLElement, number>();
    for (const row of scroll.querySelectorAll<HTMLElement>('[data-msg-id]')) {
      const y = (row.getBoundingClientRect().top - rect.top) / scale;
      rows.set(row, y);
      const from = old?.rows.get(row);
      if (arrival && !reduce && row.animate && from !== undefined && Math.abs(from - y) > 1) {
        animations.set(
          row,
          row.animate([{ transform: `translateY(${from - y}px)` }, { transform: 'none' }], {
            duration: 220,
            easing: 'cubic-bezier(.2,.8,.2,1)',
          }),
        );
      }
    }
    previous.current = { rows, newest, typing, pinned };

    const receipt = scroll.querySelector<HTMLElement>('[data-receipt-seen]');
    const anchor = receipt?.closest<HTMLElement>('[data-msg-id]');
    if (receipt && anchor?.dataset.msgId !== undefined) {
      const spot = receipt.getBoundingClientRect();
      const x = (spot.left - rect.left) / scale;
      const y = (spot.top - rect.top) / scale;
      const oldSeen = seen.current;
      if (!reduce && receipt.animate && oldSeen && oldSeen.id !== anchor.dataset.msgId) {
        receipt.animate(
          [
            { transform: `translate(${oldSeen.x - x}px, ${oldSeen.y - y}px)` },
            { transform: 'none' },
          ],
          { duration: 250, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
      seen.current = { id: anchor.dataset.msgId, x, y };
    }
  }, [layoutVersion, newest, receiptId, scroller, timeId, typing]);

  useLayoutEffect(() => {
    const animations = tracking.current;
    return () => {
      for (const motion of animations.values()) motion.cancel();
      animations.clear();
    };
  }, []);

  return onScroll;
}
