import { describe, expect, it } from 'vitest';
import { initialNav, navReducer, type NavState } from '../nav/navReducer';
import { layerPlacement } from './placement';

const opts = { keyboardOpen: false, keyboardH: 280, phoneWidth: 400 };
const withApps = (...ids: Array<'clock' | 'phone' | 'chatter'>): NavState =>
  ids.reduce((s, id) => navReducer(s, { type: 'open', id, seq: 1 }), initialNav);

describe('layerPlacement', () => {
  it('hides apps that are not running', () => {
    expect(layerPlacement('clock', initialNav, opts)).toMatchObject({ visible: false, opacity: 0 });
  });

  it('puts the active app in front, above the keyboard when it is open', () => {
    const s = withApps('clock');
    expect(layerPlacement('clock', s, opts)).toMatchObject({
      visible: true,
      interactive: true,
      bottom: 48,
    });
    expect(layerPlacement('clock', s, { ...opts, keyboardOpen: true }).bottom).toBe(48 + 280);
  });

  it('keeps background apps mounted but hidden', () => {
    const s = withApps('clock', 'phone');
    expect(layerPlacement('clock', s, opts)).toMatchObject({ visible: false, interactive: false });
  });

  it('lays running apps out as cards in recents, focused card centred', () => {
    const s = navReducer(withApps('clock', 'phone', 'chatter'), {
      type: 'overlay',
      overlay: 'recents',
    });
    const front = layerPlacement('chatter', s, opts);
    const next = layerPlacement('phone', s, opts);
    expect(front).toMatchObject({ visible: true, interactive: false, radius: 44, zIndex: 30 });
    expect(front.transform).toContain('translateX(0px)');
    expect(next.transform).toContain(`translateX(${-(400 * 0.64 + 18)}px)`);
    expect(next.zIndex).toBe(29);
  });

  it('slides a dismissed card up and fades it', () => {
    let s = navReducer(withApps('clock', 'phone'), { type: 'overlay', overlay: 'recents' });
    s = navReducer(s, { type: 'dismissStart', id: 'phone' });
    const p = layerPlacement('phone', s, opts);
    expect(p.opacity).toBe(0);
    expect(p.transform).toContain('translateY(-115%)');
  });

  it('adds the pointer offset before scaling only the grabbed card', () => {
    const s = navReducer(withApps('clock', 'phone'), { type: 'overlay', overlay: 'recents' });
    const dragging = { ...opts, recentDrag: { id: 'phone' as const, dy: -24 } };

    expect(layerPlacement('phone', s, dragging)).toMatchObject({
      tracking: true,
      transform: 'translateX(0px) translateY(calc(-3% + -24px)) scale(0.64)',
    });
    expect(layerPlacement('clock', s, dragging)).toMatchObject({
      tracking: false,
      transform: 'translateX(-274px) translateY(-3%) scale(0.64)',
    });
    const dismissing = navReducer(s, { type: 'dismissStart', id: 'phone' });
    expect(layerPlacement('phone', dismissing, dragging)).toMatchObject({
      tracking: false,
      transform: 'translateX(0px) translateY(-115%) scale(0.64)',
    });
  });
});
