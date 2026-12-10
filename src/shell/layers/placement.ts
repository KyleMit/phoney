import type { AppId } from '../phone/types';
import type { NavState } from '../nav/navReducer';
import { NAV_H, RECENTS } from '../layout';

const RECENTS_CARD_Y = -3;
export const RECENTS_DISMISS_SHIFT = -112;

export interface RecentDrag {
  id: AppId;
  dy: number;
}

export interface LayerPlacement {
  zIndex: number;
  opacity: number;
  visible: boolean;
  transform: string;
  radius: number;
  interactive: boolean;
  shadow: boolean;
  tracking?: boolean;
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
  o: {
    keyboardOpen: boolean;
    keyboardH: number;
    phoneWidth: number;
    recentDrag?: RecentDrag | null;
  },
): LayerPlacement {
  const idx = nav.running.indexOf(id);
  const base = { radius: 0, shadow: false, bottom: NAV_H, interactive: false };
  if (idx < 0) return { ...base, zIndex: 1, opacity: 0, visible: false, transform: 'scale(.9)' };
  if (nav.overlay === 'recents') {
    const p = idx - nav.recentsFocus;
    const dismissing = nav.dismissing === id || nav.dismissing === '*';
    const drag = !dismissing && o.recentDrag?.id === id ? o.recentDrag : null;
    const dx = Math.round(-p * recentsStride(o.phoneWidth));
    let y = `${RECENTS_CARD_Y}%`;
    if (dismissing) y = `${RECENTS_CARD_Y + RECENTS_DISMISS_SHIFT}%`;
    else if (drag) y = `calc(${y} + ${drag.dy}px)`;

    return {
      ...base,
      zIndex: 30 - Math.abs(p),
      opacity: dismissing || Math.abs(p) > 2 ? 0 : 1,
      visible: true,
      transform: `translateX(${dx}px) translateY(${y}) scale(${RECENTS.scale})`,
      radius: RECENTS.radius,
      shadow: true,
      tracking: Boolean(drag),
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
