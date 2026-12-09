/**
 * Files' saved state: favorite pictures, and pictures moved to the trash.
 * Deleting only hides a picture (its id goes in the trash list), so the ⋮
 * menu's Trash can put it back. Everything else (viewer, playback, search) is transient.
 */
import { createStore } from '@/lib/storage';
import { DEFAULT_FAVORITES } from './data/images';
import { isIdList } from './gallery';

export const favoritesStore = createStore<string[]>('files.favorites', {
  version: 1,
  defaults: [...DEFAULT_FAVORITES],
  validate: isIdList,
});

export const trashStore = createStore<string[]>('files.trash', {
  version: 1,
  defaults: [],
  validate: isIdList,
});
