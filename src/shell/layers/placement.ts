import type { AppId } from '../phone/types';
import type { NavState } from '../nav/navReducer';
import { NAV_H, RECENTS } from '../layout';

export interface LayerPlacement {
  zIndex: number;
  opacity: number;
  visible: boolean;
  transform: string;
  radius: number;
  interactive: boolean;
  shadow: boolean;
  /** Bottom inset in px (nav bar, plus keyboard when open: adjustResize). */
  bottom: number;
}

/** Horizontal distance between recents cards, in px. */
export function recentsStride(phoneWidth: number): number {
  return phoneWidth * RECENTS.scale + RECENTS.gap;
}

/** Where an app layer sits: hidden, in front, or as a card in recents. */
export function layerPlacement(
  id: AppId,
  nav: NavState,
  o: { keyboardOpen: boolean; keyboardH: number; phoneWidth: number },
): LayerPlacement {
  const idx = nav.running.indexOf(id);
  const base = { radius: 0, shadow: false, bottom: NAV_H, interactive: false };
  if (idx < 0) return { ...base, zIndex: 1, opacity: 0, visible: false, transform: 'scale(.9)' };
  if (nav.overlay === 'recents') {
    const p = idx - nav.recentsFocus;
    const dismissing = nav.dismissing === id || nav.dismissing === '*';
    const dx = Math.round(-p * recentsStride(o.phoneWidth));
    return {
      ...base,
      zIndex: 30 - Math.abs(p),
      opacity: dismissing || Math.abs(p) > 2 ? 0 : 1,
      visible: true,
      transform: `translateX(${dx}px) translateY(${dismissing ? '-115%' : '-3%'}) scale(${RECENTS.scale})`,
      radius: RECENTS.radius,
      shadow: true,
    };
  }
  if (nav.view === 'app' && nav.active === id) {
    return {
      ...base,
      zIndex: 30,
      opacity: 1,
      visible: true,
      transform: 'none',
      interactive: true,
      bottom: NAV_H + (o.keyboardOpen && !nav.overlay ? o.keyboardH : 0),
    };
  }
  return { ...base, zIndex: 5, opacity: 0, visible: false, transform: 'scale(.92)' };
}
