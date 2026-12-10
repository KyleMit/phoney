import type { Message } from './model';

/** Literal text matching, including punctuation, in newest-first order. */
function matchExpression(query: string): RegExp | undefined {
  const literal = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return literal ? new RegExp(literal, 'giu') : undefined;
}

export function findThreadMatches(messages: readonly Message[], query: string): number[] {
  const expression = matchExpression(query);
  if (!expression) return [];
  return messages
    .filter((m) => m.type === 'text' && m.text.search(expression) >= 0)
    .map((m) => m.id)
    .reverse();
}

export function threadHighlight(text: string, query: string): { text: string; match: boolean }[] {
  const expression = matchExpression(query);
  if (!expression) return [{ text, match: false }];
  const pieces: { text: string; match: boolean }[] = [];
  let start = 0;
  for (const found of text.matchAll(expression)) {
    const at = found.index;
    if (at > start) pieces.push({ text: text.slice(start, at), match: false });
    pieces.push({ text: found[0], match: true });
    start = at + found[0].length;
  }
  if (start < text.length) pieces.push({ text: text.slice(start), match: false });
  return pieces;
}
