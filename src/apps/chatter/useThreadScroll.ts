import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { Message } from './model';

const FOLLOW_DISTANCE = 80;

interface Anchor {
  row: Element;
  offset: number;
}

interface Position {
  nearBottom: boolean;
  anchors: Anchor[];
}

function readPosition(el: HTMLDivElement): Position {
  // A column-reverse scroller has negative offsets above its starting position.
  // Safari's rubber band can also produce positive offsets below the newest row.
  const nearBottom = el.scrollTop >= -FOLLOW_DISTANCE;
  const anchors: Anchor[] = [];
  if (!nearBottom && el.firstElementChild) {
    const viewport = el.getBoundingClientRect();
    for (const row of el.firstElementChild.children) {
      const { top, bottom } = row.getBoundingClientRect();
      if (bottom <= viewport.top) continue;
      if (top >= viewport.bottom) break;
      anchors.push({ row, offset: top - viewport.top });
      // If the history limit drops the first visible row, its neighbor can anchor.
      if (anchors.length === 2) break;
    }
  }
  return { nearBottom, anchors };
}

function restorePosition(el: HTMLDivElement, position: Position) {
  if (position.nearBottom) {
    if (el.scrollTop) el.scrollTop = 0;
    return;
  }
  const anchor = position.anchors.find(({ row }) => el.contains(row));
  if (!anchor) return;
  const viewport = el.getBoundingClientRect();
  const scale = viewport.width / el.offsetWidth;
  if (scale <= 0) return;
  const offset = anchor.row.getBoundingClientRect().top - viewport.top;
  const delta = (offset - anchor.offset) / scale;
  if (Math.abs(delta) >= 0.5) el.scrollTop += delta;
}

/** Anchor to the newest message, or keep the same visible rows while reading back. */
export function useThreadScroll(messages: readonly Message[], typing: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id ?? 0;
  const newest = useRef(lastId);
  const jumping = useRef(false);
  const before = useRef<Position>({ nearBottom: true, anchors: [] });
  const [readingHistorySince, setReadingHistorySince] = useState<number | null>(null);
  const lastIncoming = messages.findLast((m) => m.type !== 'date' && m.from === 'them')?.id ?? 0;

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (Math.abs(el.scrollTop) < 0.5) jumping.current = false;
    before.current = readPosition(el);
    if (before.current.nearBottom) setReadingHistorySince(null);
    else setReadingHistorySince((known) => known ?? newest.current);
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sent = messages.some(
      (m) => m.id > newest.current && m.type !== 'date' && m.from === 'me',
    );
    if (sent) {
      jumping.current = false;
      el.scrollTop = 0;
    } else if (!jumping.current) {
      restorePosition(el, before.current);
    }
    newest.current = lastId;
    before.current = readPosition(el);
    // Typing dots also change the content's height below the anchor.
  }, [lastId, messages, typing]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    // The keyboard animates the viewport height without dispatching a scroll.
    // Keep the older-message anchor current through that layout change.
    const observer = new ResizeObserver(() => {
      if (!el.clientHeight || !el.offsetWidth || jumping.current) return;
      restorePosition(el, before.current);
      before.current = readPosition(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cancelJump = useCallback(() => {
    jumping.current = false;
  }, []);

  const jump = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    jumping.current = !reduceMotion && el.scrollTop < -0.5;
    el.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, []);

  return {
    ref,
    onScroll,
    cancelJump,
    jump,
    hasNewMessage: readingHistorySince !== null && lastIncoming > readingHistorySince,
  };
}
