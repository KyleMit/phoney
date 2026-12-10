import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { usePhone } from '@/shell/phone/context';
import type { Message } from './model';
import { findThreadMatches } from './threadSearch';
import { readPosition, restorePosition } from './useThreadScroll';

export function useConversationSearch(
  messages: readonly Message[],
  scroller: RefObject<HTMLDivElement | null>,
) {
  const phone = usePhone();
  const [query, setQuery] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number>();
  const startPosition = useRef<{ position: ReturnType<typeof readPosition>; top: number }>(null);
  const results = useMemo(
    () => (query === null ? [] : findThreadMatches(messages, query)),
    [messages, query],
  );
  const index = selectedId === undefined ? -1 : results.indexOf(selectedId);
  const selected = Math.max(0, index);
  const currentId = results[selected];
  if (selectedId !== currentId) setSelectedId(currentId);

  useLayoutEffect(() => {
    const viewport = scroller.current;
    if (!viewport) return;
    if (query === null) {
      const original = startPosition.current;
      startPosition.current = null;
      if (original && !restorePosition(viewport, original.position)) {
        viewport.scrollTo?.({ top: original.top });
      }
      return;
    }
    if (currentId === undefined) return;
    const row = viewport.querySelector(`[data-msg-id="${currentId}"]`);
    if (!row) return;
    const outer = viewport.getBoundingClientRect();
    const inner = row.getBoundingClientRect();
    const scale = outer.width / viewport.offsetWidth;
    if (scale > 0)
      viewport.scrollBy({
        top: (inner.top + inner.height / 2 - outer.top - outer.height / 2) / scale,
      });
  }, [query, currentId, scroller]);

  const focus = (value = query ?? '') => {
    phone.openKeyboard({
      value,
      max: 80,
      enter: 'search',
      onChange(text) {
        setSelectedId(undefined);
        setQuery(text);
      },
      onSubmit(text) {
        phone.closeKeyboard();
        return text;
      },
    });
  };

  return {
    query,
    selected,
    count: results.length,
    currentId,
    start() {
      const viewport = scroller.current;
      if (viewport) {
        startPosition.current = {
          position: readPosition(viewport, '[data-msg-id]'),
          top: viewport.scrollTop,
        };
      }
      setQuery('');
      setSelectedId(undefined);
      focus('');
    },
    focus,
    move(delta: -1 | 1) {
      if (results.length > 1) {
        const next = (selected + delta + results.length) % results.length;
        setSelectedId(results[next]);
      }
    },
    close() {
      phone.closeKeyboard();
      setQuery(null);
    },
  };
}
