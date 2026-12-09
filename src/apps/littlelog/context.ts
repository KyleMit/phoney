import { createContext, useCallback, useContext } from 'react';
import { usePhone } from '@/shell/phone/context';
import type { SoundName } from '@/shell/phone/types';

/** Little Log's own Sounds setting (Settings sheet). */
export const SoundsOnContext = createContext(true);

/** Plays a sound unless Little Log's Sounds setting is off (prototype `snd`). */
export function useSnd(): (name: SoundName) => void {
  const phone = usePhone();
  const on = useContext(SoundsOnContext);
  return useCallback(
    (name: SoundName) => {
      if (on) phone.sound(name);
    },
    [phone, on],
  );
}
