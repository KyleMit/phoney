import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { FRAME, fitPhone } from '../layout';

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

/** Full-bleed on phones (scaled down below 412px wide); a scaled 412x892 device frame on wide (desktop) viewports. */
export function useFrame(phoneRef: RefObject<HTMLElement | null>): FrameInfo {
  const [info, setInfo] = useState<FrameInfo>(() =>
    isWide() ? framedInfo() : { framed: false, ...fitPhone(window.innerWidth, window.innerHeight) },
  );

  useLayoutEffect(() => {
    const el = phoneRef.current;
    const measure = () => {
      if (isWide()) {
        setInfo(framedInfo());
        return;
      }
      // The page's content box (inside the safe-area padding) is the room the phone has.
      const page = el?.parentElement;
      let w = window.innerWidth;
      let h = window.innerHeight;
      if (page) {
        const cs = getComputedStyle(page);
        w = page.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        h = page.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      }
      const next = { framed: false, ...fitPhone(Math.round(w), Math.round(h)) };
      setInfo((p) =>
        !p.framed && p.width === next.width && p.height === next.height && p.scale === next.scale
          ? p
          : next,
      );
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (el?.parentElement) ro?.observe(el.parentElement);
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
