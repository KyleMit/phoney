import '@/styles/fonts/lato.css';
import { memo } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { Icon } from '@/shell/Icon';
import type { CrewIntent, Tab } from './types';
import { sentMessages } from './model';
import { useCrew } from './useCrew';
import { HomeHeader, HomeTab } from './components/HomeTab';
import { ActivityTab, DmsTab, MoreTab } from './components/ListTabs';
import { SearchTab } from './components/SearchTab';
import { TabBar } from './components/TabBar';
import { ChannelView } from './components/ChannelView';
import { CrewSheet } from './components/Sheet';
import styles from './Crew.module.css';

const TITLES: Record<Exclude<Tab, 'home'>, string> = {
  dms: 'Direct messages',
  activity: 'Activity',
  search: 'Search',
  more: 'More',
};

/** Team chat: workspace home, channels, DMs, activity, search. Ported from Crew.dc.html. */
function Crew({ phone, sb, intent }: AppProps<CrewIntent>) {
  const crew = useCrew(phone, intent);
  const { tab, dir, actions: a } = crew;
  const channel = crew.chan ? dir.byId[crew.chan] : undefined;

  return (
    <div className={styles.root}>
      {channel ? (
        <ChannelView
          key={channel.id}
          channel={channel}
          sent={sentMessages(crew.sent, channel.id)}
          mine={crew.mine}
          picking={crew.picking}
          autoFocus={crew.autoFocus}
          highlight={crew.highlight}
          sb={sb}
          actions={a}
        />
      ) : (
        <>
          {tab === 'home' ? (
            <HomeHeader sb={sb} status={crew.status} onSheet={a.openSheet} />
          ) : (
            <div className={styles.head} style={{ paddingTop: sb }}>
              <div className={styles.headTitle}>{TITLES[tab]}</div>
            </div>
          )}
          <div className={tab === 'home' ? `${styles.body} ${styles.bodyHome}` : styles.body}>
            {tab === 'home' && (
              <HomeTab
                dir={dir}
                starred={crew.starred}
                open={crew.open}
                unread={crew.unread}
                onOpen={a.openChan}
                onToggle={a.toggleSection}
                onSheet={a.openSheet}
              />
            )}
            {tab === 'dms' && (
              <DmsTab dir={dir} sent={crew.sent} unread={crew.unread} onOpen={a.openChan} />
            )}
            {tab === 'activity' && <ActivityTab onOpen={a.openChan} />}
            {tab === 'search' && (
              <SearchTab
                q={crew.q}
                setQ={crew.setQ}
                dir={dir}
                sent={crew.sent}
                onOpen={a.openChan}
              />
            )}
            {tab === 'more' && (
              <MoreTab notif={crew.notif} onSheet={a.openSheet} onToggleNotif={a.toggleNotif} />
            )}
          </div>
          {tab === 'home' && (
            <div
              className={styles.fab}
              onClick={() => a.openSheet('compose')}
              aria-label="New message"
            >
              <Icon name="add" size={34} />
            </div>
          )}
          <TabBar tab={tab} onTab={a.goTab} />
        </>
      )}
      {crew.sheet && (
        <CrewSheet
          sheet={crew.sheet}
          dir={dir}
          channel={channel}
          starred={crew.starred}
          muted={crew.muted}
          status={crew.status}
          actions={a}
        />
      )}
    </div>
  );
}

export default memo(Crew);
