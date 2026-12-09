import { describe, expect, it } from 'vitest';
import { AVATARS } from './data/avatars';
import { SEED_CONTACTS } from './data/contacts';
import { SEED_LOG } from './data/recents';
import {
  avatarFontSize,
  callRequest,
  contactRows,
  dialRequest,
  faceOf,
  favorites,
  findById,
  findByNumber,
  firstLetter,
  isFavMap,
  isSavedContactList,
  isSearching,
  isTune,
  makeContact,
  mergeContacts,
} from './contacts';
import type { SavedContact } from './types';

const zebra: SavedContact = {
  id: 'c1',
  name: 'Zebra',
  emoji: '🦓',
  bg: '#eeeeee',
  num: '5550001111',
  tune: 'bus',
};
const mom = SEED_CONTACTS.find((c) => c.id === 'mom')!;
const bear = SEED_CONTACTS.find((c) => c.id === 'bear')!;

describe('seed data', () => {
  it('has unique ids and numbers, and every tune can play', () => {
    expect(new Set(SEED_CONTACTS.map((c) => c.id)).size).toBe(SEED_CONTACTS.length);
    expect(new Set(SEED_CONTACTS.map((c) => c.num)).size).toBe(SEED_CONTACTS.length);
    expect(SEED_CONTACTS.every((c) => isTune(c.tune))).toBe(true);
  });

  it('only lists pretend calls with seeded contacts', () => {
    for (const s of SEED_LOG) expect(findById(SEED_CONTACTS, s.id)).toBeDefined();
  });

  it('offers 18 distinct animals', () => {
    expect(AVATARS).toHaveLength(18);
    expect(new Set(AVATARS.map((a) => a.emoji)).size).toBe(18);
  });
});

describe('mergeContacts', () => {
  it('lists seeds then saved contacts, applying favorite toggles', () => {
    const all = mergeContacts(SEED_CONTACTS, [zebra], { mom: false, c1: true });
    expect(all.map((c) => c.id)).toEqual([...SEED_CONTACTS.map((c) => c.id), 'c1']);
    expect(findById(all, 'mom')!.fav).toBe(false);
    expect(findById(all, 'c1')!.fav).toBe(true);
  });

  it('keeps unchanged contacts as the same objects', () => {
    const all = mergeContacts(SEED_CONTACTS, [], { dad: true, mom: false });
    expect(findById(all, 'dad')).toBe(SEED_CONTACTS[1]);
    expect(findById(all, 'mom')).not.toBe(mom);
  });

  it('ignores a saved contact that reuses a seed id', () => {
    const all = mergeContacts(SEED_CONTACTS, [{ ...zebra, id: 'mom' }], {});
    expect(all).toHaveLength(SEED_CONTACTS.length);
    expect(findById(all, 'mom')!.name).toBe('Mommy');
  });
});

describe('finding contacts', () => {
  it('matches a typed number exactly', () => {
    expect(findByNumber(SEED_CONTACTS, '5552014477')).toBe(mom);
    expect(findByNumber(SEED_CONTACTS, '555201447')).toBeUndefined();
    expect(findByNumber(SEED_CONTACTS, '')).toBeUndefined();
  });

  it('finds by id', () => {
    expect(findById(SEED_CONTACTS, 'bear')).toBe(bear);
    expect(findById(SEED_CONTACTS, null)).toBeUndefined();
  });

  it('lists the seed favorites in address-book order', () => {
    expect(favorites(SEED_CONTACTS).map((c) => c.name)).toEqual([
      'Mommy',
      'Daddy',
      'Grandma',
      'Grandpa',
    ]);
  });
});

describe('contactRows', () => {
  it('sorts A–Z with a letter above each new section', () => {
    const rows = contactRows(SEED_CONTACTS, '');
    expect(rows.map((r) => r.contact.name)).toEqual([
      'Auntie',
      'Bear',
      'Bunny',
      'Daddy',
      'Dr. Smile (Dentist)',
      'Grandma',
      'Grandpa',
      'Kitty',
      'Mommy',
      'Pizza Place',
      'Puppy',
    ]);
    expect(rows.map((r) => r.letter)).toEqual(['A', 'B', '', 'D', '', 'G', '', 'K', 'M', 'P', '']);
  });

  it('filters by name, ignoring case and outer spaces', () => {
    expect(contactRows(SEED_CONTACTS, '  GRAND ').map((r) => r.contact.id)).toEqual([
      'grandma',
      'grandpa',
    ]);
    expect(contactRows(SEED_CONTACTS, 'zzz')).toEqual([]);
    expect(isSearching('  ')).toBe(false);
    expect(isSearching(' a')).toBe(true);
  });

  it('keeps an emoji section letter whole', () => {
    expect(firstLetter('🐻 Bob')).toBe('🐻');
    expect(firstLetter('ollie')).toBe('O');
    expect(firstLetter('')).toBe('#');
  });
});

describe('avatars and calls', () => {
  it('draws an initial or an emoji, emoji larger', () => {
    expect(faceOf(mom)).toEqual({ bg: '#ff7aa2', label: 'M', emoji: false });
    expect(faceOf(bear)).toEqual({ bg: '#ffe2b8', label: '🐻', emoji: true });
    expect(avatarFontSize(faceOf(mom), 46)).toBe(19);
    expect(avatarFontSize(faceOf(bear), 46)).toBe(25);
  });

  it('builds the call request for a contact', () => {
    expect(callRequest(mom)).toEqual({
      id: 'mom',
      name: 'Mommy',
      bg: '#ff7aa2',
      initial: 'M',
      video: false,
    });
    expect(callRequest(bear, true)).toEqual({
      id: 'bear',
      name: 'Bear',
      bg: '#ffe2b8',
      emoji: '🐻',
      video: true,
    });
  });

  it('dials a contact by number, or an unknown caller', () => {
    expect(dialRequest(SEED_CONTACTS, '5552272327', true)).toEqual(callRequest(bear, true));
    expect(dialRequest(SEED_CONTACTS, '5551234567')).toEqual({
      name: '(555) 123-4567',
      bg: '#8a94a6',
      initial: '#',
      video: false,
    });
  });
});

describe('makeContact', () => {
  it('saves the trimmed name, picture and typed number', () => {
    expect(makeContact('  Zebra ', { emoji: '🦓', bg: '#eeeeee' }, '5550001111', 42)).toEqual({
      id: 'c42',
      name: 'Zebra',
      emoji: '🦓',
      bg: '#eeeeee',
      num: '5550001111',
      tune: 'twinkle',
    });
  });

  it('makes up a number when none was typed', () => {
    expect(makeContact('Z', AVATARS[0]!, '', 1, () => 0).num).toBe('5551000000');
  });
});

describe('validation', () => {
  it('accepts saved contacts and rejects bad shapes', () => {
    expect(isSavedContactList([])).toBe(true);
    expect(isSavedContactList([zebra])).toBe(true);
    expect(isSavedContactList({})).toBe(false);
    expect(isSavedContactList([{ ...zebra, tune: 'disco' }])).toBe(false);
    expect(isSavedContactList([{ ...zebra, name: '  ' }])).toBe(false);
    expect(isSavedContactList([{ ...zebra, num: 5550001111 }])).toBe(false);
    const { emoji: _, ...noEmoji } = zebra;
    expect(isSavedContactList([noEmoji])).toBe(false);
    expect(isSavedContactList([null])).toBe(false);
  });

  it('accepts a favorites map of booleans only', () => {
    expect(isFavMap({})).toBe(true);
    expect(isFavMap({ mom: false, c1: true })).toBe(true);
    expect(isFavMap({ mom: 'yes' })).toBe(false);
    expect(isFavMap(['mom'])).toBe(false);
    expect(isFavMap(null)).toBe(false);
  });

  it('knows every ringtone', () => {
    expect(isTune('lullaby')).toBe(true);
    expect(isTune('toString')).toBe(false);
    expect(isTune(3)).toBe(false);
  });
});
