import { memo, useEffect, useRef, useState } from 'react';
import type { AppId } from '../phone/types';
import { usePhone } from '../phone/context';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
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
  open: boolean;
  scale: number;
  /** Bottom inset in px (nav bar + keyboard when the drawer is searching). */
  bottom: number;
  keyboardOpen: boolean;
  onOpen(id: AppId): void;
  /** Swipe down from the top of the list closes the drawer. */
  onClose(): void;
}

export const AppDrawer = memo(function AppDrawer({
  open,
  scale,
  bottom,
  keyboardOpen,
  onOpen,
  onClose,
}: Props) {
  const phone = usePhone();
  const { closeKeyboard } = phone;
  const [filter, setFilter] = useState('');
  if (!open && filter) setFilter('');

  const gridRef = useRef<HTMLDivElement>(null);
  const ownsKeyboard = useRef(false);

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
        if (first) onOpen(first);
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

  const { bind } = useDrag({
    scale,
    axis: 'both',
    shouldStart: () => open,
    onEnd({ dy }) {
      if (open && dy > 90 && (gridRef.current?.scrollTop ?? 0) <= 0) onClose();
    },
  });

  const apps = matchingApps(filter);
  return (
    <div
      className={open ? `${styles.drawer} ${styles.open}` : styles.drawer}
      {...bind}
      style={{ bottom }}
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
        className={apps.length ? styles.grid : `${styles.grid} ${styles.emptyGrid}`}
      >
        {apps.length === 0 && <div className={styles.empty}>No apps</div>}
        {apps.map((id) => (
          <div key={id} className={styles.app} onClick={() => onOpen(id)} data-app={id}>
            <AppIcon app={id} size={58} />
            <div className={styles.label}>{APPS[id].name}</div>
          </div>
        ))}
      </div>
    </div>
  );
});
