import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { usePhone } from '@/shell/phone/context';
import type { Message } from './model';
import { findThreadMatches } from './threadSearch';

export function useConversationSearch(
  messages: readonly Message[],
  scroller: RefObject<HTMLDivElement | null>,
) {
  const phone = usePhone();
  const [query, setQuery] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const startPosition = useRef(0);
  const results = useMemo(
    () => (query === null ? [] : findThreadMatches(messages, query)),
    [messages, query],
  );
  const selected = Math.max(0, Math.min(index, results.length - 1));
  const currentId = results[selected];

  useLayoutEffect(() => {
    const viewport = scroller.current;
    if (!viewport || currentId === undefined) return;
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
        setIndex(0);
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
      startPosition.current = scroller.current?.scrollTop ?? 0;
      setQuery('');
      setIndex(0);
      focus('');
    },
    focus,
    move(delta: -1 | 1) {
      if (results.length > 1) setIndex((selected + delta + results.length) % results.length);
    },
    close() {
      phone.closeKeyboard();
      setQuery(null);
      scroller.current?.scrollTo?.({ top: startPosition.current });
    },
  };
}
