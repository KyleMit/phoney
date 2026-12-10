import { useLayoutEffect, useState, type RefObject } from 'react';

/** Normalize pointer and viewport geometry to phone pixels in the scaled desktop frame. */
export function useMediaScale(ref: RefObject<HTMLElement | null>) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const sync = () => {
      const element = ref.current;
      if (element?.offsetWidth) {
        const width = element.getBoundingClientRect().width;
        if (width > 0) setScale(width / element.offsetWidth);
      }
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [ref]);
  return scale;
}
