import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import type {
  AppId,
  CallRequest,
  LauncherId,
  NotificationRequest,
  PhoneServices,
  StatusTone,
} from './phone/types';
import { CallLogContext, PhoneContext } from './phone/context';
import { backStep, frontApp, initialNav, navReducer } from './nav/navReducer';
import { isCallOpen } from './call/callState';
import { KEYBOARD_H, NAV_H, STATUS_BAR_H } from './layout';
import type { ShellConfig } from './config';
import { useSoundEngine, vibrate as deviceVibrate } from './hooks/useSoundEngine';
import { useToast } from './hooks/useToast';
import { useNotifications, type PhoneNotification } from './hooks/useNotifications';
import { useCall } from './hooks/useCall';
import { useKeyboardHost } from './hooks/useKeyboardHost';
import { useQuickSettings, type QuickToggle } from './hooks/useQuickSettings';
import { useFrame, useSystemBack } from './hooks/useFrame';
import { Launcher, Snowfall, WallpaperView, type LauncherHandle } from './launcher/Launcher';
import { AppDrawer } from './launcher/AppDrawer';
import { SearchScreen, type SearchRequest } from './launcher/SearchScreen';
import { WallpaperSheet } from './launcher/WallpaperSheet';
import { WALLPAPERS, wallpaperStore, type WallpaperName } from './launcher/wallpapers';
import { PICS } from './launcher/searchData';
import { AppLayers } from './layers/AppLayers';
import { Recents, RecentsScrim } from './layers/Recents';
import { Keyboard } from './keyboard/Keyboard';
import { DARK_KEYBOARD_BG } from './keyboard/data/themes';
import { QuickSettings } from './chrome/QuickSettings';
import { StatusBar } from './chrome/StatusBar';
import { NavBar } from './chrome/NavBar';
import { HeadsUp, ScreenFilters, Toast } from './chrome/Overlays';
import { CallScreen } from './call/CallScreen';
import { APPS } from '@/apps/registry';
import { pick } from '@/lib/random';
import { usePersistentState } from '@/lib/usePersistentState';
import styles from './PhoneShell.module.css';

const SWIPE_CLICK_GUARD_MS = 350;
const SNOW_MS = 7500;
const RECENTS_DISMISS_MS = 260;
const CLOSE_ALL_MS = 300;

const QUICK_TOASTS: Partial<Record<QuickToggle, (on: boolean) => string>> = {
  flash: (on) => (on ? 'Flashlight on 🔦' : 'Flashlight off'),
  airplane: (on) => (on ? 'Airplane mode on ✈️' : 'Airplane mode off'),
  sound: (on) => (on ? 'Sound on 🔔' : 'Sound off 🔕'),
  dnd: (on) => (on ? 'Do not disturb on 🌙' : 'Do not disturb off'),
};

/** Ignores the click that ends a launcher swipe, so a swipe never also opens an app. */
class SwipeGuard {
  private at = 0;
  constructor(private readonly ms: number) {}
  mark() {
    this.at = Date.now();
  }
  active() {
    return Date.now() - this.at < this.ms;
  }
}

function isIosStandalone(): boolean {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/**
 * The pretend phone: wallpaper, launcher, app layers, status/nav bars,
 * drawer, search, recents, quick settings, notifications, calls and the
 * keyboard host. Provides PhoneServices to every app.
 * Ported from Phoney.dc.html.
 */
export function PhoneShell({ config }: { config: ShellConfig }) {
  const phoneRef = useRef<HTMLDivElement>(null);
  const topInsetRef = useRef<HTMLDivElement>(null);
  const frame = useFrame(phoneRef, topInsetRef);
  const [showStatusBar] = useState(() => config.statusBar && !isIosStandalone());
  const drawIntoTopInset = !frame.framed && navigator.userAgent.includes('Android');
  const sbH = Math.max(showStatusBar ? STATUS_BAR_H : 0, Math.ceil(frame.topInset / frame.scale));

  const { quick, toggle: toggleQuick, setBrightness } = useQuickSettings();
  const soundOn = config.sounds && quick.sound;
  const engine = useSoundEngine(soundOn);
  const [nav, dispatch] = useReducer(navReducer, initialNav);
  const kb = useKeyboardHost();
  const toast = useToast();
  const notes = useNotifications();
  const [tones, setTones] = useState<Partial<Record<AppId, StatusTone>>>({});
  const [snow, setSnow] = useState(0);
  const [search, setSearch] = useState<SearchRequest | null>(null);
  const [savedWallpaper, setSavedWallpaper] = usePersistentState(wallpaperStore);

  const sound = useCallback((n: Parameters<PhoneServices['sound']>[0]) => engine.play(n), [engine]);
  const vibrate = useCallback(
    (p: number | number[]) => {
      if (engine.isEnabled()) deviceVibrate(p);
    },
    [engine],
  );
  const call = useCall({ sound, vibrate });

  const backFns = useRef<Partial<Record<AppId, () => boolean>>>({});
  const launcherRef = useRef<LauncherHandle>(null);
  const [swipeGuard] = useState(() => new SwipeGuard(SWIPE_CLICK_GUARD_MS));
  const seq = useRef(0);
  const snowTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(snowTimer.current), []);

  /* ---------- actions (always see the latest state via actionsRef) ---------- */

  const minimizeOpenCall = () => {
    if (isCallOpen(call.call)) call.minimize();
  };

  const actions = {
    openApp(id: LauncherId, intent?: object) {
      if (id === 'drawer') return actions.openOverlay('drawer');
      if (!(id in APPS)) return;
      if (swipeGuard.active()) return;
      kb.close();
      minimizeOpenCall();
      sound('open');
      dispatch({ type: 'open', id, intent, seq: ++seq.current });
    },
    goHome() {
      kb.close();
      minimizeOpenCall();
      dispatch({ type: 'home' });
    },
    home() {
      sound('nav');
      vibrate(10);
      if (launcherRef.current?.dismissCustomization()) return;
      actions.goHome();
    },
    back() {
      sound('nav');
      vibrate(10);
      if (launcherRef.current?.dismissCustomization()) return;
      const step = backStep(nav, { callOpen: isCallOpen(call.call), keyboardOpen: kb.isOpen() });
      switch (step) {
        case 'minimizeCall':
          call.minimize();
          return;
        case 'closeKeyboard':
          kb.close();
          return;
        case 'closeShade':
        case 'closeSearch':
        case 'closeOverlay':
          dispatch({ type: 'overlay', overlay: null });
          return;
        case 'app': {
          const handler = nav.active ? backFns.current[nav.active] : undefined;
          if (!handler?.()) actions.goHome();
          return;
        }
      }
    },
    recents() {
      sound('nav');
      vibrate(10);
      if (nav.overlay === 'recents') {
        dispatch({ type: 'overlay', overlay: null });
        return;
      }
      kb.close();
      minimizeOpenCall();
      dispatch({ type: 'overlay', overlay: 'recents' });
    },
    openOverlay(overlay: 'drawer' | 'shade') {
      kb.close();
      sound('swipe');
      dispatch({ type: 'overlay', overlay });
    },
    closeOverlay() {
      dispatch({ type: 'overlay', overlay: null });
    },
    openWallpaper() {
      if (nav.view === 'home' && !nav.overlay && !isCallOpen(call.call)) {
        dispatch({ type: 'overlay', overlay: 'wallpaper' });
      }
    },
    closeWallpaper() {
      if (nav.overlay === 'wallpaper') actions.closeOverlay();
    },
    selectWallpaper(name: WallpaperName) {
      sound('tap');
      setSavedWallpaper(name);
    },
    launcherSwipe(dir: 'up' | 'down') {
      swipeGuard.mark();
      actions.openOverlay(dir === 'up' ? 'drawer' : 'shade');
    },
    openSearch(kind: SearchRequest['kind']) {
      if (kind === 'type') sound('tap');
      if (kind === 'word') sound('swipe');
      if (kind !== 'type') kb.close();
      setSearch({ kind, word: kind === 'word' ? pick(PICS).word : undefined, seq: ++seq.current });
      dispatch({ type: 'overlay', overlay: 'search' });
    },
    letItSnow() {
      sound('success');
      setSnow(++seq.current);
      clearTimeout(snowTimer.current);
      snowTimer.current = setTimeout(() => setSnow(0), SNOW_MS);
    },
    dismissRecent(id: AppId) {
      sound('swipe');
      dispatch({ type: 'dismissStart', id });
      setTimeout(() => {
        delete backFns.current[id];
        dispatch({ type: 'dismissEnd', id });
      }, RECENTS_DISMISS_MS);
    },
    closeAll() {
      sound('swipe');
      dispatch({ type: 'dismissStart', id: '*' });
      setTimeout(() => {
        backFns.current = {};
        dispatch({ type: 'closeAll' });
      }, CLOSE_ALL_MS);
    },
    recentsStep(delta: number) {
      sound('swipe');
      dispatch({ type: 'recentsStep', delta });
    },
    toggleQuick(key: QuickToggle) {
      const on = toggleQuick(key);
      sound('toggle');
      vibrate(12);
      const msg = QUICK_TOASTS[key]?.(on);
      if (msg) toast.show(msg);
    },
    shadeSettings() {
      sound('tap');
      toast.show('Settings are locked 🔒');
    },
    notify(n: NotificationRequest) {
      if (frontApp(nav) === n.app) return;
      notes.push(n, !quick.dnd);
      if (!quick.dnd) {
        sound('notify');
        vibrate(40);
      }
    },
    openNotification(n: PhoneNotification) {
      notes.remove(n.id);
      dispatch({ type: 'overlay', overlay: null });
      actions.openApp(n.app, n.intent);
    },
    clearNotifications() {
      sound('swipe');
      notes.clear();
    },
    startCall(c: CallRequest) {
      if (call.call) {
        if (call.call.min) actions.restoreCall();
        return;
      }
      kb.close();
      call.start(c);
    },
    restoreCall() {
      kb.close();
      call.restore();
      dispatch({ type: 'overlay', overlay: null });
    },
  };

  const actionsRef = useRef(actions);
  useLayoutEffect(() => {
    actionsRef.current = actions;
  });

  /** Stable callbacks for children; each forwards to the latest action. */
  const on = useMemo(() => {
    const a = () => actionsRef.current;
    return {
      openApp: (id: LauncherId) => a().openApp(id),
      home: () => a().home(),
      back: () => a().back(),
      recents: () => a().recents(),
      closeOverlay: () => a().closeOverlay(),
      openWallpaper: () => a().openWallpaper(),
      closeWallpaper: () => a().closeWallpaper(),
      selectWallpaper: (name: WallpaperName) => a().selectWallpaper(name),
      openShade: () => a().openOverlay('shade'),
      launcherSwipe: (dir: 'up' | 'down') => a().launcherSwipe(dir),
      searchType: () => a().openSearch('type'),
      searchVoice: () => a().openSearch('voice'),
      searchSurprise: () => a().openSearch('word'),
      letItSnow: () => a().letItSnow(),
      dismissRecent: (id: AppId) => a().dismissRecent(id),
      closeAll: () => a().closeAll(),
      recentsStep: (d: number) => a().recentsStep(d),
      toggleQuick: (k: QuickToggle) => a().toggleQuick(k),
      shadeSettings: () => a().shadeSettings(),
      openNotification: (n: PhoneNotification) => a().openNotification(n),
      openHeadsUp: () => {
        const n = notesRef.current;
        if (n) a().openNotification(n);
      },
      clearNotifications: () => a().clearNotifications(),
      restoreCall: () => a().restoreCall(),
    };
  }, []);
  const notesRef = useRef(notes.headsUp);
  useLayoutEffect(() => {
    notesRef.current = notes.headsUp;
  });

  useSystemBack(on.back);

  const navRef = useRef(nav);
  useLayoutEffect(() => {
    navRef.current = nav;
  });

  /** Share one services object across apps, refreshing it when the top inset changes. */
  const services = useMemo<PhoneServices>(
    () => ({
      sbH,
      open: (id, intent) => actionsRef.current.openApp(id, intent),
      home: () => actionsRef.current.goHome(),
      registerBack: (id, fn) => {
        backFns.current[id] = fn;
      },
      openKeyboard: kb.open,
      closeKeyboard: kb.close,
      setKbValue: kb.setValue,
      sound: (n) => engine.play(n),
      vibrate: (p) => {
        if (engine.isEnabled()) deviceVibrate(p);
      },
      toast: toast.show,
      notify: (n) => actionsRef.current.notify(n),
      call: (c) => actionsRef.current.startCall(c),
      playTune: (id, onEnd) => engine.playTune(id, onEnd),
      stopTune: () => engine.stopTune(),
      setTone: (id, t) => setTones((ts) => (ts[id] === t ? ts : { ...ts, [id]: t })),
      isActive: (id) => frontApp(navRef.current) === id,
    }),
    [sbH, kb.open, kb.close, kb.setValue, engine, toast.show],
  );

  /* ---------- derived view state ---------- */

  const kbH = KEYBOARD_H[kb.state.variant];
  const kbOpen = kb.state.open;
  const c = call.call;
  const callShown = !!c && !c.min;
  const ov = nav.overlay;
  const wallpaperOpen = ov === 'wallpaper' && !callShown;

  let tone: StatusTone = 'light';
  if (!callShown && ov === 'search') tone = 'dark';
  else if (!callShown && !ov && nav.view === 'app' && nav.active)
    tone = tones[nav.active] ?? APPS[nav.active].tone;

  let navBg = 'transparent';
  let navFg = '#ffffff';
  if (kbOpen && !callShown) {
    navBg = kb.bg;
    navFg = kb.bg === DARK_KEYBOARD_BG ? '#e8eaed' : '#3c4043';
  } else if (wallpaperOpen) {
    navBg = 'var(--shade-bg)';
  } else if (
    callShown ||
    ov === 'recents' ||
    ov === 'drawer' ||
    ov === 'shade' ||
    nav.view === 'home'
  ) {
    navBg = ov === 'drawer' ? 'rgba(22,26,29,.95)' : 'transparent';
  } else if (ov === 'search') {
    navBg = '#ffffff';
    navFg = '#3c4043';
  } else if (nav.active) {
    navBg = APPS[nav.active].nav;
    navFg = APPS[nav.active].navFg ?? '#3c4043';
  }

  const wallpaper = config.wallpaper ?? savedWallpaper;
  const wp = WALLPAPERS[wallpaper];
  const rootStyle = {
    background: wp.a,
    transform: frame.scale !== 1 ? `scale(${frame.scale.toFixed(4)})` : undefined,
    // A phone narrower than the design lays out at the design width (see fitPhone).
    ...(!frame.framed && frame.scale !== 1 && { width: frame.width, height: frame.height }),
    '--sb-h': `${sbH}px`,
    '--nav-h': `${NAV_H}px`,
  } as CSSProperties;

  return (
    <PhoneContext.Provider value={services}>
      <div className={drawIntoTopInset ? `${styles.page} ${styles.drawIntoTopInset}` : styles.page}>
        <div ref={topInsetRef} className={styles.topInset} aria-hidden="true" />
        <div
          ref={phoneRef}
          className={frame.framed ? `${styles.phone} ${styles.framed}` : styles.phone}
          style={rootStyle}
          data-screen-label="Phoney"
        >
          <WallpaperView wp={wp} />
          <Launcher
            ref={launcherRef}
            shown={nav.view === 'home'}
            interactive={nav.view === 'home' && !ov && !callShown}
            wallpaperOpen={wallpaperOpen}
            scale={frame.scale}
            onOpenWallpaper={on.openWallpaper}
            onCloseWallpaper={on.closeWallpaper}
            onOpen={on.openApp}
            onSearch={on.searchType}
            onSurprise={on.searchSurprise}
            onVoice={on.searchVoice}
            onSnow={on.letItSnow}
            onSwipe={on.launcherSwipe}
          >
            <WallpaperSheet
              open={wallpaperOpen}
              scale={frame.scale}
              selected={wallpaper}
              onSelect={on.selectWallpaper}
              onClose={on.closeWallpaper}
            />
          </Launcher>
          {snow > 0 && <Snowfall key={snow} />}
          <RecentsScrim open={ov === 'recents'} />
          <CallLogContext.Provider value={call.log}>
            <AppLayers
              nav={nav}
              keyboardOpen={kbOpen}
              keyboardH={kbH}
              phoneWidth={frame.width}
              phone={services}
              sb={sbH}
            />
          </CallLogContext.Provider>
          {ov === 'recents' && (
            <Recents
              running={nav.running}
              focus={nav.recentsFocus}
              dismissing={nav.dismissing}
              phoneWidth={frame.width}
              phoneHeight={frame.height}
              scale={frame.scale}
              onOpen={on.openApp}
              onDismiss={on.dismissRecent}
              onStep={on.recentsStep}
              onClose={on.closeOverlay}
              onCloseAll={on.closeAll}
            />
          )}
          <AppDrawer
            open={ov === 'drawer'}
            scale={frame.scale}
            bottom={NAV_H + (ov === 'drawer' && kbOpen ? kbH : 0)}
            keyboardOpen={ov === 'drawer' && kbOpen}
            onOpen={on.openApp}
            onClose={on.closeOverlay}
          />
          {ov === 'search' && search && (
            <SearchScreen
              key={search.seq}
              request={search}
              bottom={NAV_H + (kbOpen ? kbH : 0)}
              keyboardOpen={kbOpen}
              onClose={on.closeOverlay}
            />
          )}
          <div
            className={kbOpen ? `${styles.kbDock} ${styles.kbOpen}` : styles.kbDock}
            style={{ height: kbH, background: kb.bg }}
            data-testid="keyboard"
            aria-hidden={!kbOpen}
          >
            <Keyboard
              variant={kb.state.variant}
              enter={kb.state.enter}
              capNext={kb.state.cap}
              openSeq={kb.state.seq}
              startMode={kb.state.startMode}
              onAction={kb.onAction}
            />
          </div>
          <QuickSettings
            open={ov === 'shade'}
            scale={frame.scale}
            quick={quick}
            notifications={notes.list}
            onToggle={on.toggleQuick}
            onBrightness={setBrightness}
            onOpenNotification={on.openNotification}
            onDismissNotification={notes.remove}
            onClearNotifications={on.clearNotifications}
            onSettings={on.shadeSettings}
            onClose={on.closeOverlay}
          />
          {notes.headsUp && <HeadsUp n={notes.headsUp} top={sbH + 6} onOpen={on.openHeadsUp} />}
          {callShown && (
            <CallScreen
              call={c}
              sbH={sbH}
              sound={sound}
              onToggle={call.toggle}
              onDtmf={call.dtmf}
              onEnd={call.end}
            />
          )}
          {toast.toast && <Toast toast={toast.toast} bottom={NAV_H + (kbOpen ? kbH : 0) + 70} />}
          {showStatusBar && (
            <StatusBar
              tone={tone}
              scale={frame.scale}
              quick={quick}
              muted={!soundOn}
              callT0={c?.min ? c.t0 : null}
              onRestoreCall={on.restoreCall}
              onPullDown={on.openShade}
            />
          )}
          <NavBar
            bg={navBg}
            fg={navFg}
            keyboardOpen={kbOpen}
            onRecents={on.recents}
            onHome={on.home}
            onBack={on.back}
          />
          <ScreenFilters flash={quick.flash} eye={quick.eye} brightness={quick.brightness} />
        </div>
      </div>
    </PhoneContext.Provider>
  );
}
