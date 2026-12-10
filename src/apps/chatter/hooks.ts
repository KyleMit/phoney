import { useEffect } from 'react';
import { usePhone } from '@/shell/phone/context';

/** Light status-bar icons while a dark/full-bleed overlay (camera, story) is up. */
export function useLightStatusBar() {
  const phone = usePhone();
  useEffect(() => {
    phone.setTone('chatter', 'light');
    return () => phone.setTone('chatter', 'dark');
  }, [phone]);
}
