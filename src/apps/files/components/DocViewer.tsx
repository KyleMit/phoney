import { memo } from 'react';
import { usePhone } from '@/shell/phone/context';
import type { Doc } from '../data/docs';
import { IconButton, Overlay } from './common';
import styles from './DocViewer.module.css';

/** A document as one printed page. */
export const DocViewer = memo(function DocViewer(p: { sb: number; doc: Doc; onClose(): void }) {
  const phone = usePhone();
  const share = () => {
    phone.sound('pop');
    phone.toast('Shared 📤');
  };
  return (
    <Overlay
      sb={p.sb}
      title={`${p.doc.title}.pdf`}
      className={styles.doc}
      onBack={p.onClose}
      actions={<IconButton icon="share" size={26} label="Share" onClick={share} />}
      testId="files-doc"
    >
      <div className={styles.scroll}>
        <div className={styles.page}>
          <div className={styles.title}>{p.doc.title}</div>
          {p.doc.lines.map((l, i) => (
            <div key={i} className={styles.line}>
              {l}
            </div>
          ))}
        </div>
      </div>
    </Overlay>
  );
});
