import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { Message } from './model';

const FOLLOW_DISTANCE = 80;

interface Anchor {
  row: Element;
  messageId: string | null;
  offset: number;
}

interface Position {
  nearBottom: boolean;
  anchors: Anchor[];
}

export function readPosition(el: HTMLDivElement, selector?: string): Position {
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
      if (selector && !row.matches(selector)) continue;
      // A reversed scroller keeps its bottom edge fixed during a resize.
      anchors.push({
        row,
        messageId: row.getAttribute('data-msg-id'),
        offset: top - viewport.bottom,
      });
      // If the history limit drops the first visible row, its neighbor can anchor.
      if (anchors.length === 2) break;
    }
  }
  return { nearBottom, anchors };
}

export function restorePosition(el: HTMLDivElement, position: Position): boolean {
  if (position.nearBottom) {
    if (el.scrollTop) el.scrollTop = 0;
    return true;
  }
  const viewport = el.getBoundingClientRect();
  const scale = viewport.width / el.offsetWidth;
  if (!(scale > 0)) return false;
  for (const anchor of position.anchors) {
    let row: Element | null = anchor.row;
    if (!el.contains(row)) {
      row = anchor.messageId ? el.querySelector(`[data-msg-id="${anchor.messageId}"]`) : null;
    }
    if (!row) continue;
    const offset = row.getBoundingClientRect().top - viewport.bottom;
    const delta = (offset - anchor.offset) / scale;
    if (Math.abs(delta) >= 0.5) el.scrollTop += delta;
    return true;
  }
  return false;
}

/** Anchor to the newest message, or keep the same visible rows while reading back. */
export function useThreadScroll(
  messages: readonly Message[],
  typing: boolean,
  contentVersion?: unknown,
) {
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
  }, [contentVersion, lastId, messages, typing]);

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
