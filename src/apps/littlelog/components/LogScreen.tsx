import { memo, type ReactNode } from 'react';
import { Icon } from '@/shell/Icon';
import styles from './Log.module.css';

/** A full-screen "Add ..." page: ✕, title and FAQ above a scrolling body. */
export function LogScreen(p: {
  title: string;
  sb: number;
  onClose(): void;
  onFaq(): void;
  children: ReactNode;
}) {
  return (
    <>
      <LogHeader title={p.title} sb={p.sb} onClose={p.onClose} onFaq={p.onFaq} />
      <div className={styles.body}>{p.children}</div>
    </>
  );
}

const LogHeader = memo(function LogHeader(p: {
  title: string;
  sb: number;
  onClose(): void;
  onFaq(): void;
}) {
  return (
    <div className={styles.head} style={{ paddingTop: p.sb }}>
      <div className={styles.headBar}>
        <div className={styles.close} onClick={p.onClose} aria-label="Close">
          <Icon name="close" size={34} />
        </div>
        <div className={styles.headTitle}>{p.title}</div>
        <div className={styles.faq} onClick={p.onFaq}>
          FAQ
        </div>
      </div>
    </div>
  );
});
