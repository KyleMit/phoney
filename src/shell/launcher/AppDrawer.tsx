import { memo, useEffect, useRef } from 'react';
import type { AppId } from '../phone/types';
import { AppIcon } from '../AppIcon';
import { Icon } from '../Icon';
import { useDrag } from '../gestures/useDrag';
import { APPS } from '@/apps/registry';
import styles from './AppDrawer.module.css';

const ALPHABETICAL = (Object.keys(APPS) as AppId[]).sort((a, b) =>
  APPS[a].name.localeCompare(APPS[b].name),
);

interface Props {
  open: boolean;
  scale: number;
  onOpen(id: AppId): void;
  onSearch(): void;
  /** Swipe down from the top of the list closes the drawer. */
  onClose(): void;
}

export const AppDrawer = memo(function AppDrawer({
  open,
  scale,
  onOpen,
  onSearch,
  onClose,
}: Props) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open && gridRef.current) gridRef.current.scrollTop = 0;
  }, [open]);

  const { bind } = useDrag({
    scale,
    axis: 'both',
    shouldStart: () => open,
    onEnd({ dy }) {
      if (open && dy > 90 && (gridRef.current?.scrollTop ?? 0) <= 0) onClose();
    },
  });

  return (
    <div
      className={open ? `${styles.drawer} ${styles.open}` : styles.drawer}
      {...bind}
      aria-hidden={!open}
      data-testid="drawer"
    >
      <div className={styles.search} onClick={onSearch}>
        <Icon name="search" size={24} />
        <span>Search apps</span>
      </div>
      <div ref={gridRef} className={styles.grid}>
        {ALPHABETICAL.map((id) => (
          <div key={id} className={styles.app} onClick={() => onOpen(id)} data-app={id}>
            <AppIcon app={id} size={58} />
            <div className={styles.label}>{APPS[id].name}</div>
          </div>
        ))}
      </div>
    </div>
  );
});
