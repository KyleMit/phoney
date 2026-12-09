import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { TuneId } from '@/shell/phone/types';
import type { FileEntry } from '../types';
import styles from './FileRows.module.css';

interface Props {
  rows: readonly FileEntry[];
  /** The song playing, when this list should show it (Audio). */
  playing: TuneId | null;
  nothingFound: boolean;
  onOpen(f: FileEntry): void;
}

export const FileRows = memo(function FileRows({ rows, playing, nothingFound, onOpen }: Props) {
  return (
    <div className={styles.rows}>
      {rows.map((f) => (
        <Row key={f.key} file={f} playing={f.kind === 'song' && f.id === playing} onOpen={onOpen} />
      ))}
      {nothingFound && <div className={styles.empty}>Nothing found</div>}
    </div>
  );
});

const Row = memo(function Row(p: {
  file: FileEntry;
  playing: boolean;
  onOpen(f: FileEntry): void;
}) {
  const f = p.file;
  return (
    <div className={styles.row} onClick={() => p.onOpen(f)} data-testid={`file-${f.key}`}>
      <div className={styles.tile} style={{ background: f.bg }}>
        {f.icon && <Icon name={f.icon} size={26} fill />}
        {f.e && <span>{f.e}</span>}
      </div>
      <div className={styles.text}>
        <div className={styles.title}>{f.title}</div>
        <div className={styles.sub}>{f.sub}</div>
      </div>
      {p.playing && (
        <div className={styles.eq} data-testid="files-eq">
          <div className={styles.eqBar} />
          <div className={styles.eqBar} />
          <div className={styles.eqBar} />
        </div>
      )}
      {f.trail && !p.playing && <Icon name={f.trail} size={24} className={styles.trail} />}
    </div>
  );
});
