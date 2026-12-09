import { memo } from 'react';
import { Icon } from '../Icon';
import styles from './NavBar.module.css';

interface Props {
  bg: string;
  fg: string;
  keyboardOpen: boolean;
  onRecents(): void;
  onHome(): void;
  onBack(): void;
}

export const NavBar = memo(function NavBar({
  bg,
  fg,
  keyboardOpen,
  onRecents,
  onHome,
  onBack,
}: Props) {
  return (
    <div className={styles.nav} style={{ background: bg, color: fg }} data-testid="nav">
      <div className={`${styles.btn} ${styles.recents}`} onClick={onRecents} aria-label="Recents">
        <div />
        <div />
        <div />
      </div>
      <div className={styles.btn} onClick={onHome} aria-label="Home">
        <div className={styles.home} />
      </div>
      <div className={styles.btn} onClick={onBack} aria-label="Back">
        {keyboardOpen ? <Icon name="expand_more" size={30} /> : <div className={styles.back} />}
      </div>
    </div>
  );
});
