import { Icon } from '@/shell/Icon';
import styles from './ThreadSearch.module.css';

interface Props {
  sb: number;
  query: string;
  count: number;
  selected: number;
  onFocus(): void;
  onPrevious(): void;
  onNext(): void;
  onClose(): void;
}

export function ThreadSearch(p: Props) {
  return (
    <div className={styles.header} style={{ paddingTop: p.sb }} data-testid="thread-search">
      <div className={styles.controls}>
        <button type="button" onClick={p.onClose} aria-label="Close search">
          <Icon name="arrow_back" size={24} />
        </button>
        <button
          type="button"
          className={styles.query}
          onClick={p.onFocus}
          aria-label="Search in conversation"
        >
          <Icon name="search" size={20} />
          <span>{p.query || 'Search in conversation'}</span>
        </button>
        <button
          type="button"
          disabled={p.count < 2}
          onClick={p.onPrevious}
          aria-label="Previous match"
        >
          <Icon name="keyboard_arrow_up" size={24} />
        </button>
        <button type="button" disabled={p.count < 2} onClick={p.onNext} aria-label="Next match">
          <Icon name="keyboard_arrow_down" size={24} />
        </button>
      </div>
      {p.query.trim() && (
        <div className={styles.counter} aria-live="polite">
          {p.count ? `${p.selected + 1} of ${p.count}` : 'No matches found'}
        </div>
      )}
    </div>
  );
}
