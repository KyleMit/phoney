import { memo, useEffect, useRef, useState, type Ref } from 'react';
import type { AppId } from '../phone/types';
import { usePhone } from '../phone/context';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useSheetSwipe, type SheetPosition, type SheetSwipe } from '../gestures/sheetSwipe';
import { APPS } from '@/apps/registry';
import styles from './AppDrawer.module.css';

const ALPHABETICAL = (Object.keys(APPS) as AppId[]).sort((a, b) =>
  APPS[a].name.localeCompare(APPS[b].name),
);

function matchingApps(filter: string): readonly AppId[] {
  const query = filter.trim().toLowerCase();
  if (!query) return ALPHABETICAL;
  // Match a prefix at any word boundary, including a query like "little l".
  return ALPHABETICAL.filter((id) => ` ${APPS[id].name.toLowerCase()}`.includes(` ${query}`));
}

interface Props {
  ref?: Ref<HTMLDivElement>;
  open: boolean;
  scale: number;
  position?: SheetPosition;
  /** Bottom inset in px (nav bar + keyboard when the drawer is searching). */
  bottom: number;
  keyboardOpen: boolean;
  onOpen(id: AppId, icon?: HTMLElement): void;
  /** Swipe down from the top of the list closes the drawer. */
  startSwipe(): SheetSwipe | undefined;
}

export const AppDrawer = memo(function AppDrawer({
  ref,
  open,
  scale,
  position,
  bottom,
  keyboardOpen,
  onOpen,
  startSwipe,
}: Props) {
  const phone = usePhone();
  const { closeKeyboard } = phone;
  const [filter, setFilter] = useState('');
  const [gridPan, setGridPan] = useState<'none' | 'scroll' | 'top'>('none');
  if (!open && filter) setFilter('');

  const gridRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const ownsKeyboard = useRef(false);
  const openApp = (id: AppId) => {
    const icon = itemsRef.current?.querySelector<HTMLElement>(`[data-app="${id}"] [data-app-icon]`);
    onOpen(id, icon ?? undefined);
  };
  const updateGridPan = (grid: HTMLDivElement) => {
    setGridPan(
      grid.scrollHeight <= grid.clientHeight ? 'none' : grid.scrollTop <= 0 ? 'top' : 'scroll',
    );
  };

  useEffect(() => {
    const grid = gridRef.current;
    const items = itemsRef.current;
    if (!grid || !items || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => updateGridPan(grid));
    observer.observe(grid);
    observer.observe(items);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) {
      if (gridRef.current) gridRef.current.scrollTop = 0;
      return;
    }
    return () => {
      if (ownsKeyboard.current) closeKeyboard();
    };
  }, [open, closeKeyboard]);

  const focusSearch = () => {
    if (ownsKeyboard.current) return;
    phone.sound('tap');
    ownsKeyboard.current = true;
    phone.openKeyboard({
      value: filter,
      enter: 'search',
      max: 20,
      onChange: setFilter,
      onSubmit(value) {
        const first = matchingApps(value)[0];
        if (first) openApp(first);
      },
      onClose() {
        ownsKeyboard.current = false;
      },
    });
  };

  const clearSearch = () => {
    setFilter('');
    if (ownsKeyboard.current) phone.setKbValue('');
  };

  const { bind } = useSheetSwipe({
    scale,
    shouldStart: () => open && (gridRef.current?.scrollTop ?? 0) <= 0,
    startSwipe,
  });

  const apps = matchingApps(filter);
  const trackStyle = position
    ? {
        transform: `translateY(${position.height * (1 - position.progress)}px)`,
        opacity: Math.min(1, position.progress * 2),
        transition: 'none',
      }
    : undefined;
  return (
    <div
      ref={ref}
      className={open ? `${styles.drawer} ${styles.open}` : styles.drawer}
      {...bind}
      style={{ bottom, ...trackStyle }}
      inert={!open}
      aria-hidden={!open}
      data-testid="drawer"
    >
      <div className={styles.search}>
        <button
          className={styles.searchField}
          type="button"
          aria-label="Search apps"
          onClick={focusSearch}
        >
          <Icon name="search" size={24} />
          <span className={styles.searchText}>
            {filter && <span className={styles.filter}>{filter}</span>}
            {keyboardOpen && <span className={styles.caret} aria-hidden="true" />}
            {!filter && <span>Search apps</span>}
          </span>
        </button>
        {filter && (
          <button
            className={styles.clearSearch}
            type="button"
            aria-label="Clear app search"
            onClick={clearSearch}
          >
            <Icon name="close" size={24} />
          </button>
        )}
      </div>
      <div
        ref={gridRef}
        data-testid="drawer-grid"
        className={[
          styles.grid,
          gridPan !== 'none' && styles.gridScrollable,
          gridPan === 'top' && styles.gridAtTop,
        ]
          .filter(Boolean)
          .join(' ')}
        onScroll={(e) => updateGridPan(e.currentTarget)}
      >
        <div
          ref={itemsRef}
          className={apps.length ? styles.items : `${styles.items} ${styles.emptyGrid}`}
        >
          {apps.length === 0 && <div className={styles.empty}>No apps</div>}
          {apps.map((id) => (
            <div key={id} className={styles.app} onClick={() => openApp(id)} data-app={id}>
              <div data-app-icon>
                <AppIcon app={id} size={58} />
              </div>
              <div className={styles.label}>{APPS[id].name}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
