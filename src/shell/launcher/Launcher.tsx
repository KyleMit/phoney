import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react';
import type { AppId, LauncherId } from '../phone/types';
import { usePhone } from '../phone/context';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
import type { SheetName, SheetSwipe } from '../gestures/sheetSwipe';
import type { PhoneRect } from '../layers/placement';
import { useNow } from '@/lib/useNow';
import { fmtClock, fmtLongDate } from '@/lib/time';
import { APPS, appName, type AppShortcut } from '@/apps/registry';
import { usePersistentState } from '@/lib/usePersistentState';
import {
  launcherLayoutStore,
  moveLauncherTile,
  type LauncherLayout,
  type LauncherSlot,
} from './layoutStore';
import {
  findLauncherSlot,
  measureLauncherGeometry,
  nearestLauncherSlot,
  type LauncherGeometry,
} from './launcherMotion';
import type { Wallpaper } from './wallpapers';
import styles from './Launcher.module.css';

export const WallpaperView = memo(function WallpaperView({ wp }: { wp: Wallpaper }) {
  return (
    <>
      <span className={styles.wallA} style={{ background: wp.a }} />
      <span className={styles.wallB} style={{ background: wp.b }} />
      <span className={styles.wallLine} style={{ background: wp.line }} />
      <span className={styles.wallC} style={{ background: wp.c }} />
    </>
  );
});

export interface LauncherHandle {
  dismissCustomization(): boolean;
  iconLayout(id: AppId): PhoneRect | undefined;
  searchPill(): HTMLDivElement | null;
}

type OpenApp = (id: LauncherId, intent?: object, icon?: HTMLElement) => void;

interface LauncherProps {
  ref?: Ref<LauncherHandle>;
  shown: boolean;
  interactive: boolean;
  locked: boolean;
  wallpaperOpen: boolean;
  drawerOpen: boolean;
  drawerProgress?: number;
  scale: number;
  children: ReactNode;
  onOpenWallpaper(): void;
  onOpen: OpenApp;
  onSearch(): void;
  onSurprise(): void;
  onVoice(): void;
  onSnow(): void;
  startSwipe(sheet: SheetName): SheetSwipe | undefined;
}

const HOLD_MS = 500;
const DRAG_SLOP = 10;
const SETTLE_MS = 250;
const APP_ICON_SIZE = 58;

interface DraggedTile {
  id: AppId;
  from: LauncherSlot;
  base: LauncherLayout;
  geometry: LauncherGeometry;
  moved: boolean;
}

interface TileMotion {
  drag: DraggedTile;
  preview: LauncherLayout;
  phase: 'held' | 'settling';
  dx: number;
  dy: number;
}

interface ShortcutMenu {
  id: AppId;
  shortcuts: readonly AppShortcut[];
  style: CSSProperties;
}

function pressedApp(target: EventTarget, layout: LauncherLayout): AppId | undefined {
  if (!(target instanceof Element)) return;
  const id = target.closest('[data-app]')?.getAttribute('data-app');
  const match = layout.grid.find((app) => app === id) ?? layout.dock.find((app) => app === id);
  return match === 'drawer' ? undefined : match;
}

function isWallpaperHit(target: EventTarget): boolean {
  return (
    target instanceof Element &&
    !target.closest(`[data-app], .${styles.searchPillSlot}, .${styles.widget}`)
  );
}

function previewAt(drag: DraggedTile, dx: number, dy: number): LauncherLayout {
  const { from, geometry, base } = drag;
  const tile = geometry[from.zone].tiles[from.index];
  if (!tile) return base;
  const target = nearestLauncherSlot(
    geometry,
    tile.x + tile.width / 2 + dx,
    tile.y + APP_ICON_SIZE / 2 + dy,
  );
  return target ? moveLauncherTile(base, from, target) : base;
}

function tileOffset(id: LauncherId, motion: TileMotion | null): CSSProperties | undefined {
  if (!motion) return;
  const { drag, preview, dx, dy, phase } = motion;
  if (id === drag.id && phase === 'held') return { transform: `translate(${dx}px, ${dy}px)` };
  const from = findLauncherSlot(drag.base, id);
  const to = findLauncherSlot(preview, id);
  if (!from || !to || (from.zone === to.zone && from.index === to.index)) return;
  const start = drag.geometry[from.zone].tiles[from.index];
  const end = drag.geometry[to.zone].tiles[to.index];
  if (!start || !end) return;
  const x = end.x + end.width / 2 - start.x - start.width / 2;
  return { transform: `translate(${x}px, ${end.y - start.y}px)` };
}

function makeShortcutMenu(
  drag: DraggedTile,
  launcher: HTMLDivElement,
  statusHeight: number,
): ShortcutMenu | null {
  const shortcuts = APPS[drag.id].shortcuts;
  const tile = drag.geometry[drag.from.zone].tiles[drag.from.index];
  if (!shortcuts?.length || !tile) return null;

  const menuWidth = 226;
  const menuHeight = 16 + 52 * shortcuts.length + 2 * (shortcuts.length - 1);
  const centerX = tile.x + tile.width / 2;
  const centerY = tile.y + APP_ICON_SIZE / 2;
  const left = Math.max(
    12,
    Math.min(centerX - menuWidth / 2, launcher.offsetWidth - menuWidth - 12),
  );
  const above = tile.y - menuHeight - 8;
  const top = above >= statusHeight ? above : tile.y + APP_ICON_SIZE + 8;
  return {
    id: drag.id,
    shortcuts,
    style: { left, top, transformOrigin: `${centerX - left}px ${centerY - top}px` },
  };
}

function AppTile({
  id,
  onOpen,
  motion,
  grid,
}: {
  id: LauncherId;
  onOpen: OpenApp;
  motion: TileMotion | null;
  grid?: boolean;
}) {
  const held = motion?.drag.id === id && motion.phase === 'held';
  const className = [styles.app, motion && styles.appMoving, held && styles.appHeld]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      className={className}
      style={tileOffset(id, motion)}
      onClick={(event) =>
        onOpen(
          id,
          undefined,
          event.currentTarget.querySelector<HTMLElement>('[data-app-icon]') ?? undefined,
        )
      }
      data-app={id}
    >
      <div className={styles.appFace}>
        <div className={styles.appIcon} data-app-icon>
          <AppIcon app={id} size={APP_ICON_SIZE} />
        </div>
        <div className={styles.label} style={grid ? undefined : { maxWidth: 'none' }}>
          {appName(id)}
        </div>
      </div>
    </div>
  );
}

function WidgetClock({ onOpen }: { onOpen(): void }) {
  const now = useNow();
  return (
    <div className={styles.clock} onClick={onOpen}>
      <div className={styles.time}>{fmtClock(now)}</div>
      <div className={styles.date}>{fmtLongDate(now)}</div>
    </div>
  );
}

/** Home screen: search pill, weather/clock widget, app grid and dock. Swipe up = drawer, down = shade. */
export const Launcher = memo(function Launcher({ ref, ...p }: LauncherProps) {
  const phone = usePhone();
  const launcherRef = useRef<HTMLDivElement>(null);
  const searchPillRef = useRef<HTMLDivElement>(null);
  const getIcon = (id: AppId) =>
    launcherRef.current?.querySelector<HTMLElement>(`[data-app="${id}"] [data-app-icon]`);
  const pressed = useRef<AppId | undefined>(undefined);
  const wallpaperHeld = useRef(false);
  const dragging = useRef<DraggedTile | null>(null);
  const sheetSwipe = useRef<SheetSwipe | null | undefined>(undefined);
  const [layout, setLayout] = usePersistentState(launcherLayoutStore);
  const [motion, setMotion] = useState<TileMotion | null>(null);
  const [menu, setMenu] = useState<ShortcutMenu | null>(null);
  const settling = motion?.phase === 'settling';
  const focusFirstShortcut = useCallback((button: HTMLButtonElement | null) => {
    button?.focus({ preventScroll: true });
  }, []);

  if (!p.interactive) {
    if (menu) setMenu(null);
    if (motion) setMotion(null);
  }

  useEffect(() => {
    if (!settling) return;
    const timer = window.setTimeout(() => setMotion(null), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [settling]);

  const settle = (drag: DraggedTile, preview: LauncherLayout) => {
    dragging.current = null;
    setMotion({ drag, preview, phase: 'settling', dx: 0, dy: 0 });
  };

  const swipeFor = (dx: number, dy: number) => {
    if (sheetSwipe.current === undefined) {
      sheetSwipe.current =
        p.interactive && Math.abs(dy) >= Math.abs(dx)
          ? (p.startSwipe(dy < 0 ? 'drawer' : 'shade') ?? null)
          : null;
    }
    return sheetSwipe.current;
  };

  const { bind, cancel } = useDrag<HTMLDivElement>({
    scale: p.scale,
    axis: 'both',
    slop: DRAG_SLOP,
    longPressMs: HOLD_MS,
    shouldStart: () => p.interactive && !settling && !menu,
    shouldLongPress: (e) => pressedApp(e.target, layout) !== undefined || isWallpaperHit(e.target),
    onStart(e) {
      sheetSwipe.current = undefined;
      pressed.current = pressedApp(e.target, layout);
    },
    onLongPress() {
      const launcher = launcherRef.current;
      const id = pressed.current;
      if (!launcher || !p.interactive) return;
      if (!id) {
        wallpaperHeld.current = true;
        phone.vibrate(15);
        p.onOpenWallpaper();
        return;
      }
      const from = findLauncherSlot(layout, id);
      const geometry = measureLauncherGeometry(launcher, p.scale);
      if (!from || !geometry) return;
      const drag = { id, from, base: layout, geometry, moved: false };
      dragging.current = drag;
      setMotion({ drag, preview: layout, phase: 'held', dx: 0, dy: 0 });
      setMenu(makeShortcutMenu(drag, launcher, phone.sbH));
      phone.vibrate(15);
      phone.sound('pop');
    },
    onMove({ dx, dy }) {
      const drag = dragging.current;
      if (!drag) {
        if (!wallpaperHeld.current) swipeFor(dx, dy)?.move(dy);
        return;
      }
      drag.moved = true;
      setMenu(null);
      setMotion({ drag, preview: previewAt(drag, dx, dy), phase: 'held', dx, dy });
    },
    onEnd({ dx, dy, vy, isTap, longPressed }) {
      pressed.current = undefined;
      if (wallpaperHeld.current) {
        wallpaperHeld.current = false;
        return;
      }
      const drag = dragging.current;
      if (drag) {
        const moved = drag.moved || Math.hypot(dx, dy) > DRAG_SLOP;
        const preview = moved ? previewAt(drag, dx, dy) : drag.base;
        if (moved) setMenu(null);
        if (preview !== drag.base) setLayout(preview);
        settle(drag, preview);
        return;
      }
      if (!isTap && !longPressed) swipeFor(dx, dy)?.end(dy, vy);
      sheetSwipe.current = undefined;
    },
    onCancel() {
      pressed.current = undefined;
      sheetSwipe.current?.cancel();
      sheetSwipe.current = undefined;
      // The completed hold already opened the picker, even if its release is cancelled.
      wallpaperHeld.current = false;
      const drag = dragging.current;
      if (drag && p.interactive) settle(drag, drag.base);
      else dragging.current = null;
      setMenu(null);
    },
  });

  useLayoutEffect(() => {
    if (!p.interactive && !p.wallpaperOpen) cancel();
  }, [cancel, p.interactive, p.wallpaperOpen]);

  useImperativeHandle(ref, () => ({
    searchPill: () => searchPillRef.current,
    dismissCustomization() {
      const wasCustomizing = Boolean(menu || dragging.current);
      cancel();
      setMenu(null);
      return wasCustomizing;
    },
    iconLayout(id) {
      const launcher = launcherRef.current;
      const icon = getIcon(id);
      if (!launcher?.offsetWidth || !icon) return;
      const wrapper = launcher.getBoundingClientRect();
      const rect = icon.getBoundingClientRect();
      // Recover the icon's position before both the phone scale and the hidden launcher scale.
      const scale = wrapper.width / launcher.offsetWidth;
      return {
        left: launcher.offsetLeft + (rect.left - wrapper.left) / scale,
        top: launcher.offsetTop + (rect.top - wrapper.top) / scale,
        width: rect.width / scale,
        height: rect.height / scale,
      };
    },
  }));

  // Keep the pressed node in its original parent throughout capture and the settle animation.
  const visibleLayout = motion?.drag.base ?? layout;
  let cls = styles.home;
  if (!p.shown) cls += ` ${styles.homeHidden}`;
  if (!p.interactive) cls += ` ${styles.inert}`;
  if (p.wallpaperOpen) cls += ` ${styles.homeWallpaperPreview}`;
  if (p.drawerOpen) cls += ` ${styles.homeDrawerOpen}`;
  if (p.locked) cls += ` ${styles.homeLocked}`;
  if (settling) cls += ` ${styles.homeSettling}`;
  const drawerStyle =
    p.locked || p.drawerProgress === undefined
      ? undefined
      : {
          opacity: 1 - p.drawerProgress,
          transform: `scale(${1 - 0.04 * p.drawerProgress})`,
          transition: 'none',
        };

  const { onPointerDown, ...releaseGuard } = bind;
  return (
    <div className={styles.surface} {...releaseGuard}>
      <div
        ref={launcherRef}
        className={cls}
        style={drawerStyle}
        onPointerDown={onPointerDown}
        data-testid="launcher"
        aria-hidden={!p.shown || p.locked}
      >
        <div className={styles.gap1} />
        <div
          ref={searchPillRef}
          className={styles.searchPillSlot}
          data-testid="search-pill"
          inert={!p.interactive}
        >
          <div className={styles.searchPill}>
            <button type="button" className={styles.searchHit} onClick={p.onSearch}>
              <Icon name="search" size={28} />
              <span>Search</span>
            </button>
            <button
              type="button"
              className={styles.pillBtn}
              onClick={p.onSurprise}
              aria-label="Surprise search"
            >
              <Icon name="auto_awesome" size={26} />
            </button>
            <button
              type="button"
              className={styles.pillBtn}
              onClick={p.onVoice}
              aria-label="Voice search"
            >
              <Icon name="mic" size={26} fill />
            </button>
          </div>
        </div>
        <div className={styles.gap2} />
        <div className={styles.widget}>
          <div className={styles.weather} onClick={p.onSnow}>
            <Icon name="weather_snowy" size={58} />
            <div className={styles.weatherText}>
              <div className={styles.temp}>36°</div>
              <div className={styles.place}>
                <Icon name="location_on" size={16} />
                <span>Home</span>
              </div>
            </div>
          </div>
          <WidgetClock onOpen={() => p.onOpen('clock')} />
        </div>
        <div className={styles.gap3} />
        <div className={styles.grid} data-launcher-zone="grid">
          {visibleLayout.grid.map((id) => (
            <AppTile key={id} id={id} onOpen={p.onOpen} motion={motion} grid />
          ))}
        </div>
        <div className={styles.gapFill} />
        <div className={styles.dock} data-launcher-zone="dock">
          {visibleLayout.dock.map((id) => (
            <AppTile key={id} id={id} onOpen={p.onOpen} motion={motion} />
          ))}
        </div>
        {menu && (
          <>
            <div
              className={styles.shortcutBackdrop}
              aria-hidden="true"
              onClick={() => setMenu(null)}
              data-testid="shortcut-backdrop"
            />
            <div
              className={styles.shortcutMenu}
              role="dialog"
              aria-label={`${appName(menu.id)} shortcuts`}
              style={menu.style}
            >
              {menu.shortcuts.map(({ label, icon, intent }, index) => (
                <button
                  ref={index === 0 ? focusFirstShortcut : undefined}
                  key={label}
                  className={styles.shortcut}
                  type="button"
                  onClick={() => {
                    setMenu(null);
                    p.onOpen(menu.id, intent, getIcon(menu.id) ?? undefined);
                  }}
                >
                  <Icon name={icon} size={24} fill />
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {p.children}
    </div>
  );
});

interface Flake {
  x: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
}

function makeFlakes(n = 30): Flake[] {
  return Array.from({ length: n }, () => ({
    x: Math.round(Math.random() * 100),
    size: 12 + Math.round(Math.random() * 18),
    opacity: 0.6 + Math.random() * 0.4,
    duration: 3 + Math.random() * 3,
    delay: Math.random() * 2,
  }));
}

/** Snowfall over the home screen (tap the weather). Re-keyed per tap. */
export const Snowfall = memo(function Snowfall() {
  const [flakes] = useState(makeFlakes);
  return (
    <div className={styles.snow}>
      {flakes.map((f, i) => (
        <div
          key={i}
          className={styles.flake}
          style={{
            left: `${f.x}%`,
            fontSize: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          ❄
        </div>
      ))}
    </div>
  );
});
