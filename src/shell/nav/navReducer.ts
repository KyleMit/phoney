import type { AppId, Intent } from '../phone/types';

/** Max apps kept mounted in the background (state persists, like a real phone). */
export const MAX_RUNNING = 7;

export type Overlay = 'shade' | 'search' | 'recents' | 'drawer' | 'wallpaper' | null;

export interface NavState {
  view: 'home' | 'app';
  /** App in front (or last in front, while an overlay covers it). */
  active: AppId | null;
  /** Mounted apps, most recently used first. */
  running: AppId[];
  overlay: Overlay;
  /** Index into `running` of the centred recents card. */
  recentsFocus: number;
  /** App whose recents card is animating away ('*' = close all). */
  dismissing: AppId | '*' | null;
  /** Latest intent per app, each with a fresh `seq` so apps can react to repeats. */
  intents: Partial<Record<AppId, Intent>>;
}

export type NavAction =
  | { type: 'open'; id: AppId; intent?: object; seq: number }
  | { type: 'home' }
  | { type: 'overlay'; overlay: Overlay }
  | { type: 'recentsStep'; delta: number }
  | { type: 'dismissStart'; id: AppId | '*' }
  | { type: 'dismissEnd'; id: AppId }
  | { type: 'closeAll' };

export const initialNav: NavState = {
  view: 'home',
  active: null,
  running: [],
  overlay: null,
  recentsFocus: 0,
  dismissing: null,
  intents: {},
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function navReducer(s: NavState, a: NavAction): NavState {
  switch (a.type) {
    case 'open': {
      const running = [a.id, ...s.running.filter((x) => x !== a.id)].slice(0, MAX_RUNNING);
      const intents = a.intent ? { ...s.intents, [a.id]: { ...a.intent, seq: a.seq } } : s.intents;
      return { ...s, view: 'app', active: a.id, running, overlay: null, intents, dismissing: null };
    }
    case 'home':
      return { ...s, view: 'home', overlay: null };
    case 'overlay':
      if (a.overlay === 'recents')
        return { ...s, overlay: 'recents', recentsFocus: 0, dismissing: null };
      return { ...s, overlay: a.overlay };
    case 'recentsStep':
      return {
        ...s,
        recentsFocus: clamp(s.recentsFocus + a.delta, 0, Math.max(0, s.running.length - 1)),
      };
    case 'dismissStart':
      return { ...s, dismissing: a.id };
    case 'dismissEnd': {
      const running = s.running.filter((x) => x !== a.id);
      const active = s.active === a.id ? null : s.active;
      const intents = { ...s.intents };
      delete intents[a.id];
      const closesRecents = s.overlay === 'recents' && s.running.length > 0 && running.length === 0;
      return {
        ...s,
        running,
        active,
        intents,
        view: active ? s.view : 'home',
        overlay: closesRecents ? null : s.overlay,
        dismissing: null,
        recentsFocus: clamp(s.recentsFocus, 0, Math.max(0, running.length - 1)),
      };
    }
    case 'closeAll':
      return { ...initialNav };
  }
}

/** The app the child is actually looking at (no overlay covering it). */
export function frontApp(s: NavState): AppId | null {
  return s.view === 'app' && !s.overlay ? s.active : null;
}

export type BackStep =
  'minimizeCall' | 'closeShade' | 'closeKeyboard' | 'closeSearch' | 'closeOverlay' | 'app' | 'none';

/**
 * What the nav Back button does, in priority order:
 * minimize call -> close shade -> close keyboard -> close the current overlay
 * -> the app's own back handler (falling back to home) -> nothing.
 */
export function backStep(s: NavState, ctx: { callOpen: boolean; keyboardOpen: boolean }): BackStep {
  if (ctx.callOpen) return 'minimizeCall';
  if (s.overlay === 'shade') return 'closeShade';
  if (ctx.keyboardOpen) return 'closeKeyboard';
  if (s.overlay === 'search') return 'closeSearch';
  if (s.overlay) return 'closeOverlay';
  if (s.view === 'app') return 'app';
  return 'none';
}
