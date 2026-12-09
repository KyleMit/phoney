/** Phone's persisted state: the contacts the user added and their favorite toggles. */
import { createStore } from '@/lib/storage';
import { isFavMap, isSavedContactList } from './contacts';
import type { FavMap, SavedContact } from './types';

export const savedContactsStore = createStore<SavedContact[]>('phone.contacts', {
  version: 1,
  defaults: [],
  validate: isSavedContactList,
});

export const favoritesStore = createStore<FavMap>('phone.favorites', {
  version: 1,
  defaults: {},
  validate: isFavMap,
});
