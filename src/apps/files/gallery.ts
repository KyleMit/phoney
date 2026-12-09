/** Picture viewer logic: stepping, what shows after a delete, favorite/trash id lists. */
import type { Picture } from './data/images';

/** The picture `d` steps from `cur`, wrapping around; null when there are none. */
export function stepImage(
  images: readonly Picture[],
  cur: string | null,
  d: 1 | -1,
): string | null {
  if (!images.length) return null;
  const at = images.findIndex((p) => p.id === cur);
  return images[(at + d + images.length) % images.length]!.id;
}

/**
 * The picture to show after `id` is deleted from `images` (the list before
 * the delete): the next one, or the previous one if it was last; null when none are left.
 */
export function afterDelete(images: readonly Picture[], id: string): string | null {
  const at = images.findIndex((p) => p.id === id);
  const left = images.filter((p) => p.id !== id);
  if (!left.length) return null;
  return left[Math.min(Math.max(at, 0), left.length - 1)]!.id;
}

/** Adds `id` to the list, or removes it if it's there. */
export function toggleId(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** Shape check for the saved favorites and trash lists. */
export function isIdList(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string');
}
