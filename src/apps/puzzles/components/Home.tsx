import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { LOGO } from '../data/games';
import type { Game, Tab } from '../types';
import { FriendsTab } from './FriendsTab';
import { GamesTab } from './GamesTab';
import { MeTab } from './MeTab';
import styles from './Home.module.css';

interface Props {
  sb: number;
  tab: Tab;
  onTab(t: Tab): void;
  onOpen(g: Game): void;
  /** Friends nudged this session. */
  nudged: Readonly<Record<string, boolean>>;
  onNudge(name: string): void;
  /** Games finished this session (Me tab stats). */
  solved: number;
}

const TABS: readonly { id: Tab; icon: IconName; label: string }[] = [
  { id: 'games', icon: 'home', label: 'Games' },
  { id: 'friends', icon: 'group', label: 'Friends' },
  { id: 'me', icon: 'account_circle', label: 'Me' },
];

/** The Puzzles home: header, then Games / Friends / Me. */
export const Home = memo(function Home(p: Props) {
  return (
    <>
      <div className={styles.top} style={{ paddingTop: p.sb }}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            {LOGO.map((ink, i) => (
              <div key={i} className={ink ? styles.logoInk : styles.logoSq} />
            ))}
          </div>
          <div className={styles.divider} />
          <div className={styles.name}>Puzzles</div>
        </div>
      </div>
      <div className={styles.scroll}>
        {p.tab === 'games' && <GamesTab onOpen={p.onOpen} />}
        {p.tab === 'friends' && <FriendsTab nudged={p.nudged} onNudge={p.onNudge} />}
        {p.tab === 'me' && <MeTab solved={p.solved} />}
      </div>
      <div className={styles.tabs}>
        {TABS.map((t) => (
          <div
            key={t.id}
            className={t.id === p.tab ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => p.onTab(t.id)}
          >
            <Icon name={t.icon} size={30} fill />
            <span className={styles.tabLabel}>{t.label}</span>
            {t.id === 'friends' && p.tab !== 'friends' && <div className={styles.badge}>NEW</div>}
          </div>
        ))}
      </div>
    </>
  );
});
