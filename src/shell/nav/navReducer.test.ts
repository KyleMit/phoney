import { describe, expect, it } from 'vitest';
import {
  MAX_RUNNING,
  backStep,
  frontApp,
  initialNav,
  navReducer,
  type NavAction,
  type NavState,
} from './navReducer';
import { APP_IDS } from '../phone/types';

const run = (...actions: NavAction[]) => actions.reduce(navReducer, initialNav);
const open = (id: (typeof APP_IDS)[number], intent?: object, seq = 1): NavAction => ({
  type: 'open',
  id,
  intent,
  seq,
});

describe('navReducer', () => {
  it('opens apps most-recent-first without duplicates', () => {
    const s = run(open('phone'), open('chatter'), open('phone'));
    expect(s.running).toEqual(['phone', 'chatter']);
    expect(s.active).toBe('phone');
    expect(s.view).toBe('app');
  });

  it(`keeps at most ${MAX_RUNNING} apps mounted`, () => {
    const s = run(...APP_IDS.map((id) => open(id)));
    expect(s.running).toHaveLength(MAX_RUNNING);
    expect(s.running[0]).toBe(APP_IDS[APP_IDS.length - 1]);
  });

  it('stamps intents with a fresh seq and keeps them per app', () => {
    const s = run(open('chatter', { thread: 'mom' }, 5), open('phone'));
    expect(s.intents.chatter).toEqual({ thread: 'mom', seq: 5 });
    expect(s.intents.phone).toBeUndefined();
    const again = navReducer(s, open('chatter', { thread: 'mom' }, 6));
    expect(again.intents.chatter?.seq).toBe(6);
  });

  it('opening an app closes overlays', () => {
    const s = run({ type: 'overlay', overlay: 'drawer' }, open('clock'));
    expect(s.overlay).toBeNull();
    expect(frontApp(s)).toBe('clock');
  });

  it('home keeps apps running', () => {
    const s = run(open('clock'), { type: 'home' });
    expect(s.view).toBe('home');
    expect(s.running).toEqual(['clock']);
    expect(frontApp(s)).toBeNull();
  });

  it('keeps icon origins per app and clears a previous origin on an ordinary open', () => {
    const origin = { left: 15, top: 330, width: 58, height: 58 };
    const s = run({ type: 'open', id: 'clock', seq: 1, origin }, open('phone'));
    expect(s.origins.clock).toEqual(origin);
    expect(s.appMotion).toBeNull();
    expect(navReducer(s, open('clock')).origins.clock).toBeUndefined();
    expect(navReducer(s, { type: 'dismissEnd', id: 'clock' }).origins.clock).toBeUndefined();
  });

  it('finishes only the matching motion and clears it when Recents takes over', () => {
    const origin = { left: 15, top: 330, width: 58, height: 58 };
    const s = run({ type: 'open', id: 'clock', seq: 2, origin });
    expect(s.appMotion).toEqual({ kind: 'opening', id: 'clock', seq: 2, rect: origin });
    expect(navReducer(s, { type: 'appMotionEnd', seq: 1 })).toBe(s);
    expect(navReducer(s, { type: 'appMotionEnd', seq: 2 }).appMotion).toBeNull();
    expect(navReducer(s, { type: 'overlay', overlay: 'recents' }).appMotion).toBeNull();
  });

  it('recents focus is clamped to the running list', () => {
    let s = run(open('clock'), open('phone'), { type: 'overlay', overlay: 'recents' });
    s = navReducer(s, { type: 'recentsStep', delta: 5 });
    expect(s.recentsFocus).toBe(1);
    s = navReducer(s, { type: 'recentsStep', delta: -9 });
    expect(s.recentsFocus).toBe(0);
  });

  it('dismissing the active app from recents sends you home', () => {
    let s = run(open('clock'), open('phone'), { type: 'overlay', overlay: 'recents' });
    s = navReducer(s, { type: 'dismissStart', id: 'phone' });
    expect(s.dismissing).toBe('phone');
    s = navReducer(s, { type: 'dismissEnd', id: 'phone' });
    expect(s.running).toEqual(['clock']);
    expect(s.active).toBeNull();
    expect(s.view).toBe('home');
    expect(s.dismissing).toBeNull();
  });

  it('dismissing a background app keeps the active one', () => {
    let s = run(open('clock'), open('phone'));
    s = navReducer(s, { type: 'dismissEnd', id: 'clock' });
    expect(s.active).toBe('phone');
    expect(s.view).toBe('app');
  });

  it('closes Recents after dismissing the last app and can open empty Recents again', () => {
    const s = run(
      open('clock'),
      { type: 'overlay', overlay: 'recents' },
      { type: 'dismissStart', id: 'clock' },
      { type: 'dismissEnd', id: 'clock' },
    );
    expect(s.running).toEqual([]);
    expect(s.view).toBe('home');
    expect(s.overlay).toBeNull();

    const reopened = navReducer(s, { type: 'overlay', overlay: 'recents' });
    expect(navReducer(reopened, { type: 'dismissEnd', id: 'clock' }).overlay).toBe('recents');
  });

  it('keeps a newer overlay when the last card dismissal finishes', () => {
    const s = run(
      open('clock'),
      { type: 'overlay', overlay: 'recents' },
      { type: 'dismissStart', id: 'clock' },
      { type: 'overlay', overlay: 'shade' },
      { type: 'dismissEnd', id: 'clock' },
    );
    expect(s.running).toEqual([]);
    expect(s.view).toBe('home');
    expect(s.overlay).toBe('shade');
  });

  it('close all resets to an empty home screen', () => {
    const s = run(open('clock'), open('phone'), { type: 'closeAll' });
    expect(s).toEqual(initialNav);
  });
});

describe('backStep', () => {
  const ctx = { callOpen: false, keyboardOpen: false };
  const inApp: NavState = run(open('chatter'));

  it('follows the documented priority order', () => {
    const shade: NavState = { ...inApp, overlay: 'shade' };
    expect(backStep(shade, { callOpen: true, keyboardOpen: true })).toBe('minimizeCall');
    expect(backStep(shade, { callOpen: false, keyboardOpen: true })).toBe('closeShade');
    expect(backStep(inApp, { callOpen: false, keyboardOpen: true })).toBe('closeKeyboard');
    expect(backStep({ ...inApp, overlay: 'search' }, ctx)).toBe('closeSearch');
    expect(backStep({ ...inApp, overlay: 'recents' }, ctx)).toBe('closeOverlay');
    expect(backStep({ ...inApp, overlay: 'drawer' }, ctx)).toBe('closeOverlay');
    expect(backStep(inApp, ctx)).toBe('app');
    expect(backStep(initialNav, ctx)).toBe('none');
  });
});
