import { memo } from 'react';
import { Icon } from '@/shell/Icon';
import { TABS, type MenuToggles, type Tab } from '../data/list';
import type { StoryOwner } from '../data/stories';
import type { Threads } from '../model';
import type { Muted } from '../store';
import type { ListState, Seen, Waved } from '../actions';
import { useChatterActions } from '../context';
import { ChatsTab } from './ChatsTab';
import { AlertsTab, MenuTab, PeopleTab } from './OtherTabs';
import styles from './List.module.css';

interface Props {
  sb: number;
  list: ListState;
  threads: Threads;
  seen: Seen;
  storyOrder?: readonly StoryOwner[];
  waved: Waved;
  alertsRead: boolean;
  menu: MenuToggles;
  muted: Muted;
  muteNow: number;
}

/** The home screen: header, one of four tabs, the compose button and the bottom nav. */
export const ListScreen = memo(function ListScreen(p: Props) {
  const act = useChatterActions();
  const { tab } = p.list;
  const dot = (t: Tab) =>
    (t === 'people' && !Object.keys(p.waved).length) || (t === 'alerts' && !p.alertsRead);

  return (
    <div className={styles.screen} inert={!!p.storyOrder}>
      <div className={styles.header} style={{ paddingTop: p.sb }}>
        <div className={styles.headerBar}>
          <div className={styles.title}>chatter</div>
          <div className={styles.headBtn} onClick={act.openCompose} aria-label="New message">
            <Icon name="edit_square" size={28} />
          </div>
          <div className={styles.headBtn} onClick={() => act.setTab('alerts')} aria-label="Alerts">
            <Icon name="notifications" size={28} fill />
            {!p.alertsRead && <div className={styles.badge}>2</div>}
          </div>
        </div>
      </div>
      <div className={styles.body}>
        {tab === 'chats' && (
          <ChatsTab
            list={p.list}
            threads={p.threads}
            seen={p.seen}
            openingOrder={p.storyOrder}
            active={p.menu.active}
            muted={p.muted}
            muteNow={p.muteNow}
          />
        )}
        {tab === 'people' && <PeopleTab waved={p.waved} active={p.menu.active} />}
        {tab === 'alerts' && <AlertsTab read={p.alertsRead} />}
        {tab === 'menu' && <MenuTab menu={p.menu} />}
      </div>
      {tab === 'chats' && (
        <div className={styles.fab} onClick={act.openCompose} aria-label="Compose">
          <Icon name="edit" size={28} fill />
        </div>
      )}
      <div className={styles.nav}>
        {TABS.map((t) => (
          <div
            key={t.tab}
            className={tab === t.tab ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => act.setTab(t.tab)}
            aria-label={t.tab}
          >
            <Icon name={t.icon} size={30} fill />
            {dot(t.tab) && <div className={styles.tabDot} />}
          </div>
        ))}
      </div>
    </div>
  );
});
