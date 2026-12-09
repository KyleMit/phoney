/** Address-book logic (no React): merging, matching, listing, avatars, validation. */
import type { CallRequest, TuneId } from '@/shell/phone/types';
import { UNKNOWN_BG } from './data/contacts';
import { DEFAULT_TUNE, RINGTONES } from './data/ringtones';
import { fmtNum, randomNumber } from './dialer';
import type { AvatarChoice, Contact, Face, FavMap, SavedContact } from './types';

/**
 * Seed contacts followed by the user's, with the user's favorite toggles
 * applied. Contacts whose favorite state didn't change keep their identity,
 * so memoized rows don't re-render. A saved contact can't shadow a seed id.
 */
export function mergeContacts(
  seed: readonly Contact[],
  saved: readonly SavedContact[],
  favs: FavMap,
): Contact[] {
  const seen = new Set<string>();
  const out: Contact[] = [];
  const all: readonly Contact[] = [...seed, ...saved];
  for (const c of all) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const fav = Object.hasOwn(favs, c.id) ? favs[c.id] : undefined;
    out.push(fav === undefined || fav === !!c.fav ? c : { ...c, fav });
  }
  return out;
}

/** The contact whose number is exactly `num` (as typed on the keypad). */
export function findByNumber(contacts: readonly Contact[], num: string): Contact | undefined {
  return num ? contacts.find((c) => c.num === num) : undefined;
}

export function findById(contacts: readonly Contact[], id: string | null): Contact | undefined {
  return id ? contacts.find((c) => c.id === id) : undefined;
}

export function favorites(contacts: readonly Contact[]): Contact[] {
  return contacts.filter((c) => c.fav);
}

/** First character of a name, upper-cased (whole code point, so an emoji stays whole). */
export function firstLetter(name: string): string {
  return (Array.from(name.trim())[0] ?? '#').toUpperCase();
}

export function isSearching(query: string): boolean {
  return query.trim() !== '';
}

export interface ContactRow {
  contact: Contact;
  /** Section letter shown above this row ('' when it continues the section). */
  letter: string;
}

/** A–Z list of contacts whose name contains `query`, with section letters. */
export function contactRows(contacts: readonly Contact[], query: string): ContactRow[] {
  const q = query.trim().toLowerCase();
  const list = contacts
    .filter((c) => !q || c.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  let last = '';
  return list.map((contact) => {
    const l = firstLetter(contact.name);
    const letter = l !== last ? l : '';
    last = l;
    return { contact, letter };
  });
}

export function faceOf(c: Contact): Face {
  return { bg: c.bg, label: c.emoji ?? c.initial ?? firstLetter(c.name), emoji: !!c.emoji };
}

/** Avatar label size for a circle of `size` px: emoji are drawn larger than initials. */
export function avatarFontSize(face: Face, size: number): number {
  return Math.round(size * (face.emoji ? 0.55 : 0.42));
}

/** What the shell's call screen needs to call a contact. */
export function callRequest(c: Contact, video = false): CallRequest {
  return {
    id: c.id,
    name: c.name,
    bg: c.bg,
    ...(c.emoji ? { emoji: c.emoji } : {}),
    ...(c.initial ? { initial: c.initial } : {}),
    video,
  };
}

/** Dialing typed digits: the matching contact, or an unknown caller named by the number. */
export function dialRequest(contacts: readonly Contact[], num: string, video = false): CallRequest {
  const c = findByNumber(contacts, num);
  return c ? callRequest(c, video) : { name: fmtNum(num), bg: UNKNOWN_BG, initial: '#', video };
}

/** A new contact from the New contact screen. `num` is the keypad number, if any. */
export function makeContact(
  name: string,
  avatar: AvatarChoice,
  num: string,
  now: number,
  rand: () => number = Math.random,
): SavedContact {
  return {
    id: `c${now}`,
    name: name.trim(),
    emoji: avatar.emoji,
    bg: avatar.bg,
    num: num || randomNumber(rand),
    tune: DEFAULT_TUNE,
  };
}

/* ---------- validation of persisted data ---------- */

const isStr = (v: unknown): v is string => typeof v === 'string';

export function isTune(v: unknown): v is TuneId {
  return isStr(v) && Object.hasOwn(RINGTONES, v);
}

export function isSavedContact(v: unknown): v is SavedContact {
  if (typeof v !== 'object' || v === null) return false;
  const c = v as Record<string, unknown>;
  return (
    isStr(c.id) &&
    c.id !== '' &&
    isStr(c.name) &&
    c.name.trim() !== '' &&
    isStr(c.emoji) &&
    isStr(c.bg) &&
    isStr(c.num) &&
    isTune(c.tune)
  );
}

export function isSavedContactList(v: unknown): v is SavedContact[] {
  return Array.isArray(v) && v.every(isSavedContact);
}

export function isFavMap(v: unknown): v is FavMap {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    Object.values(v).every((b) => typeof b === 'boolean')
  );
}
