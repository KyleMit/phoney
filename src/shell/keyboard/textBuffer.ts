import type { KeyAction } from '../phone/types';

/** Auto-capitalize: at the start, after `.!?` + space, or after a newline. */
export function capNext(v: string): boolean {
  return v === '' || /[.!?]\s+$/.test(v) || /\n$/.test(v);
}

let segmenter: Intl.Segmenter | null | undefined;

/** Removes the last user-perceived character (emoji, flags, ZWJ sequences stay whole). */
export function dropLast(v: string): string {
  if (!v) return v;
  if (segmenter === undefined) {
    try {
      segmenter =
        typeof Intl !== 'undefined' && 'Segmenter' in Intl
          ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
          : null;
    } catch {
      segmenter = null;
    }
  }
  if (segmenter) {
    let lastIndex = 0;
    for (const s of segmenter.segment(v)) lastIndex = s.index;
    return v.slice(0, lastIndex);
  }
  const a = Array.from(v);
  a.pop();
  return a.join('');
}

function capitalizeFor(word: string, base: string): string {
  return capNext(base) && word ? word[0]!.toUpperCase() + word.slice(1) : word;
}

function endsWithWord(v: string, word: string): boolean {
  return v.toLowerCase().endsWith((word + ' ').toLowerCase());
}

/**
 * The shell's text-buffer reducer for keyboard actions.
 * Non-editing actions (enter, rich, more, theme) return the value unchanged;
 * the shell handles those itself.
 */
export function applyKeyAction(v: string, a: KeyAction, max = 300): string {
  let next: string;
  switch (a.type) {
    case 'char':
      next = v + a.ch;
      break;
    case 'text':
      next = v + a.text;
      break;
    case 'word': {
      // Smart spacing: swiped words get a space before (if needed) and after.
      const base = v + (v && !/\s$/.test(v) ? ' ' : '');
      next = base + capitalizeFor(a.word, base) + ' ';
      break;
    }
    case 'replaceWord': {
      if (!endsWithWord(v, a.from)) return v;
      const base = v.slice(0, v.length - a.from.length - 1);
      next = base + capitalizeFor(a.to, base) + ' ';
      break;
    }
    case 'deleteWord':
      next = endsWithWord(v, a.word) ? v.slice(0, v.length - a.word.length - 1) : dropLast(v);
      break;
    case 'backspace':
      next = dropLast(v);
      break;
    default:
      return v;
  }
  return next.length > max ? next.slice(0, max) : next;
}
