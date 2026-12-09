import { DICTIONARY } from './data/dictionary';

/** Collapses double letters: "balloon" -> "balon" (a swipe can't express them). */
function collapse(w: string): string {
  return w.replace(/(.)\1+/g, '$1');
}

function isSubsequence(word: string, path: string): boolean {
  let i = 0;
  for (const c of word) {
    i = path.indexOf(c, i);
    if (i < 0) return false;
    i++;
  }
  return true;
}

/**
 * Turns the sequence of letter keys a swipe passed over into up to three
 * dictionary words, best first.
 *
 * Rules: the first letter must match; the word (double letters collapsed)
 * must be a subsequence of the path; longer words and last-letter matches
 * score higher. If fewer than three words match, random words with the same
 * first letter fill in, so a toddler's scribble always produces a word.
 *
 * `random` is injectable for deterministic tests.
 */
export function matchSwipe(
  path: readonly string[],
  dict: readonly string[] = DICTIONARY,
  random: () => number = Math.random,
): string[] {
  const p = path.join('');
  const first = p[0];
  const last = p[p.length - 1];
  if (!first) return ['hi', 'yay', 'love'];
  const scored: Array<[string, number]> = [];
  for (const w of dict) {
    if (w[0] !== first || w.length < 2) continue;
    const cw = collapse(w);
    if (!isSubsequence(cw, p)) continue;
    const score =
      cw.length * 2 +
      (cw[cw.length - 1] === last ? 8 : 0) -
      Math.abs(p.length - cw.length) * 0.25 +
      random() * 0.5;
    scored.push([w, score]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  const words = scored.slice(0, 3).map(([w]) => w);
  const pool = dict.filter((w) => w[0] === first && w.length > 1 && !words.includes(w));
  while (words.length < 3 && pool.length) {
    words.push(pool.splice(Math.floor(random() * pool.length), 1)[0]!);
  }
  return words.length ? words : ['hi', 'yay', 'love'];
}
