import type { AppId } from '@/shell/phone/types';
import { AppIcon } from '@/shell/AppIcon';
import { APPS } from './registry';
import styles from './ComingSoon.module.css';

/** Placeholder screen for an app that hasn't been ported yet. */
export function ComingSoon({ id }: { id: AppId }) {
  return (
    <div className={styles.root}>
      <AppIcon app={id} size={96} />
      <div className={styles.title}>{APPS[id].name}</div>
      <div className={styles.sub}>Coming soon</div>
    </div>
  );
}
