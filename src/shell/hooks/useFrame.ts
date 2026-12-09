import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { FRAME } from '../layout';

export interface FrameInfo {
  /** Desktop preview: fixed-size phone with a bezel, scaled to fit. */
  framed: boolean;
  scale: number;
  /** Phone screen size in CSS px (before scaling). */
  width: number;
  height: number;
}

function framedInfo(): FrameInfo {
  const scale = Math.min(
    1,
    (window.innerHeight - FRAME.margin) / FRAME.h,
    (window.innerWidth - FRAME.margin) / FRAME.w,
  );
  return { framed: true, scale, width: FRAME.w, height: FRAME.h };
}

function isWide() {
  return window.innerWidth > FRAME.breakpoint;
}

/** Full-bleed on phones; a scaled 412x892 device frame on wide (desktop) viewports. */
export function useFrame(phoneRef: RefObject<HTMLElement | null>): FrameInfo {
  const [info, setInfo] = useState<FrameInfo>(() =>
    isWide()
      ? framedInfo()
      : { framed: false, scale: 1, width: window.innerWidth, height: window.innerHeight },
  );

  useLayoutEffect(() => {
    const el = phoneRef.current;
    const measure = () => {
      if (isWide()) {
        setInfo(framedInfo());
        return;
      }
      const r = el?.getBoundingClientRect();
      const width = Math.round(r?.width || window.innerWidth);
      const height = Math.round(r?.height || window.innerHeight);
      setInfo((p) =>
        !p.framed && p.width === width && p.height === height
          ? p
          : { framed: false, scale: 1, width, height },
      );
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (el) ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [phoneRef, info.framed]);

  return info;
}

/**
 * Maps the browser's own back gesture/button to the phone's Back while the app
 * runs installed (Android back gesture would otherwise close the PWA).
 */
export function useSystemBack(onBack: () => void): void {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    const installed = window.matchMedia?.(
      '(display-mode: fullscreen), (display-mode: standalone)',
    ).matches;
    if (!installed) return;
    history.pushState({ phoney: true }, '');
    const onPop = () => {
      history.pushState({ phoney: true }, '');
      latest.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
}
