import { memo, Suspense } from 'react';
import { APP_IDS, type AppId, type Intent, type PhoneServices } from '../phone/types';
import { AppVisibleContext } from '../phone/context';
import type { NavState } from '../nav/navReducer';
import { APPS, APP_COMPONENTS } from '@/apps/registry';
import { AppErrorBoundary } from './AppErrorBoundary';
import { layerPlacement, type LayerPlacement, type RecentDrag } from './placement';
import styles from './AppLayers.module.css';

interface LayerProps extends LayerPlacement {
  id: AppId;
  mounted: boolean;
  /** The app is on screen (in front, possibly under the shade). */
  onScreen: boolean;
  intent: Intent | undefined;
  phone: PhoneServices;
  sb: number;
}

/**
 * One app's layer. Memoized on primitive props so shell re-renders (toasts,
 * clock ticks, keyboard caps) never reach the app.
 */
const AppLayer = memo(function AppLayer(p: LayerProps) {
  const App = APP_COMPONENTS[p.id];
  const className = [styles.layer, p.shadow && styles.shadow, p.tracking && styles.tracking]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      className={className}
      style={{
        bottom: p.bottom,
        zIndex: p.zIndex,
        opacity: p.opacity,
        visibility: p.visible ? 'visible' : 'hidden',
        transform: p.transform,
        borderRadius: p.radius,
        pointerEvents: p.interactive ? 'auto' : 'none',
        background: APPS[p.id].bg,
      }}
      data-app-layer={p.id}
      data-app-hidden={p.onScreen ? undefined : ''}
      aria-hidden={!p.interactive}
    >
      {p.mounted && (
        <AppVisibleContext.Provider value={p.onScreen}>
          <AppErrorBoundary appName={APPS[p.id].name}>
            <Suspense fallback={null}>
              <App phone={p.phone} sb={p.sb} intent={p.intent} />
            </Suspense>
          </AppErrorBoundary>
        </AppVisibleContext.Provider>
      )}
    </div>
  );
});

interface Props {
  nav: NavState;
  keyboardOpen: boolean;
  keyboardH: number;
  phoneWidth: number;
  recentDrag: RecentDrag | null;
  phone: PhoneServices;
  sb: number;
}

/** All app layers, in a fixed DOM order so switching apps never remounts them. */
export const AppLayers = memo(function AppLayers({
  nav,
  keyboardOpen,
  keyboardH,
  phoneWidth,
  recentDrag,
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
          onScreen={nav.view === 'app' && nav.active === id}
          intent={nav.intents[id]}
          phone={phone}
          sb={sb}
        />
      ))}
    </>
  );
});
