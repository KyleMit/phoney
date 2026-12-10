import {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { APP_IDS, type AppId, type Intent, type PhoneServices } from '../phone/types';
import { AppVisibleContext } from '../phone/context';
import { AppIcon } from '../AppIcon';
import type { AppMotion, NavState } from '../nav/navReducer';
import { APPS, APP_COMPONENTS } from '@/apps/registry';
import { AppErrorBoundary } from './AppErrorBoundary';
import { clipToRect, layerPlacement, type LayerPlacement, type RecentDrag } from './placement';
import styles from './AppLayers.module.css';

const SPLASH_MIN_MS = 250;

interface LayerProps extends LayerPlacement {
  id: AppId;
  mounted: boolean;
  followKeyboard: boolean;
  /** The app is on screen (in front, possibly under the shade). */
  onScreen: boolean;
  openSeq?: number;
  motion: AppMotion | null;
  onMotionEnd(seq: number): void;
  intent: Intent | undefined;
  phone: PhoneServices;
  sb: number;
}

function AppReady({ onReady }: { onReady(): void }) {
  useLayoutEffect(onReady, [onReady]);
  return null;
}

function motionStyle(motion: AppMotion): CSSProperties {
  const { rect } = motion;
  return {
    '--app-icon-clip': clipToRect(rect, 29),
    '--app-icon-x': `${rect.left + rect.width / 2}px`,
    '--app-icon-y': `${rect.top + rect.height / 2}px`,
    ...(motion.kind === 'closing' && {
      '--app-close-from': motion.from,
      '--app-splash-close-from': motion.splashFrom,
    }),
  } as CSSProperties;
}

/**
 * One app's layer. Memoized on primitive props so shell re-renders (toasts,
 * clock ticks, keyboard caps) never reach the app.
 */
const AppLayer = memo(function AppLayer(p: LayerProps) {
  const App = APP_COMPONENTS[p.id];
  const { motion, onMotionEnd } = p;
  const opening = motion?.kind === 'opening';
  const closing = motion?.kind === 'closing';
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!motion) return;
    const animation = layer.current?.getAnimations().find((item) => item instanceof CSSAnimation);
    let obsolete = false;
    const complete = () => {
      if (!obsolete) onMotionEnd(motion.seq);
    };
    if (animation) void animation.finished.then(complete, complete);
    else queueMicrotask(complete);
    return () => {
      obsolete = true;
    };
  }, [motion, onMotionEnd]);
  const [ready, setReady] = useState(false);
  const reportReady = useCallback(() => setReady(true), []);
  if (!p.mounted && ready) setReady(false);

  const [splashRequest, setSplashRequest] = useState({ seq: 0, wait: false });
  const [elapsedSeq, setElapsedSeq] = useState(0);
  if (p.openSeq !== undefined && p.openSeq !== splashRequest.seq) {
    setSplashRequest({ seq: p.openSeq, wait: opening || !ready });
  }
  const waitingSeq = splashRequest.wait && p.openSeq === splashRequest.seq ? p.openSeq : undefined;
  useEffect(() => {
    if (waitingSeq === undefined) return;
    const timer = window.setTimeout(() => setElapsedSeq(waitingSeq), SPLASH_MIN_MS);
    return () => window.clearTimeout(timer);
  }, [waitingSeq]);

  const splashShown =
    closing ||
    (p.interactive && (!ready || (waitingSeq !== undefined && waitingSeq !== elapsedSeq)));
  const className = [
    styles.layer,
    p.shadow && styles.shadow,
    p.followKeyboard && styles.followKeyboard,
    p.tracking && styles.tracking,
    opening && styles.opening,
    closing && styles.closing,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      ref={layer}
      className={className}
      style={{
        bottom: p.followKeyboard ? undefined : p.bottom,
        zIndex: p.zIndex,
        opacity: p.opacity,
        visibility: p.visible ? 'visible' : 'hidden',
        transform: p.transform,
        borderRadius: p.radius,
        pointerEvents: p.interactive ? 'auto' : 'none',
        background: APPS[p.id].bg,
        ...(motion && motionStyle(motion)),
      }}
      data-app-layer={p.id}
      data-app-hidden={p.onScreen ? undefined : ''}
      aria-hidden={!p.interactive}
      inert={closing}
    >
      {p.mounted && (
        <AppVisibleContext.Provider value={p.onScreen}>
          <AppErrorBoundary appName={APPS[p.id].name} onError={reportReady}>
            {/* The persistent splash below stays in place across Suspense's commit. */}
            <Suspense fallback={null}>
              <App phone={p.phone} sb={p.sb} intent={p.intent} />
              <AppReady onReady={reportReady} />
            </Suspense>
          </AppErrorBoundary>
        </AppVisibleContext.Provider>
      )}
      {p.mounted && (
        <div
          className={splashShown ? `${styles.splash} ${styles.splashShown}` : styles.splash}
          style={{ background: APPS[p.id].bg }}
          aria-hidden="true"
          data-app-splash
        >
          <div className={styles.splashIcon} data-app-splash-icon>
            <AppIcon app={p.id} size={96} />
          </div>
        </div>
      )}
    </div>
  );
});

interface Props {
  nav: NavState;
  keyboardOpen: boolean;
  keyboardH: number;
  followChatterKeyboard: boolean;
  phoneWidth: number;
  recentDrag: RecentDrag | null;
  onMotionEnd(seq: number): void;
  phone: PhoneServices;
  sb: number;
}

/** All app layers, in a fixed DOM order so switching apps never remounts them. */
export const AppLayers = memo(function AppLayers({
  nav,
  keyboardOpen,
  keyboardH,
  followChatterKeyboard,
  phoneWidth,
  recentDrag,
  onMotionEnd,
  phone,
  sb,
}: Props) {
  return (
    <>
      {APP_IDS.map((id) => (
        <AppLayer
          key={id}
          id={id}
          {...layerPlacement(id, nav, { keyboardOpen, keyboardH, phoneWidth, recentDrag })}
          mounted={nav.running.includes(id)}
          followKeyboard={followChatterKeyboard && id === 'chatter'}
          onScreen={nav.view === 'app' && nav.active === id}
          openSeq={nav.view === 'app' && nav.active === id ? nav.openSeq : undefined}
          motion={nav.appMotion?.id === id ? nav.appMotion : null}
          onMotionEnd={onMotionEnd}
          intent={nav.intents[id]}
          phone={phone}
          sb={sb}
        />
      ))}
    </>
  );
});
