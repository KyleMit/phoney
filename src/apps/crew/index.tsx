import '@/styles/fonts/lato.css';
import { memo } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { Icon } from '@/shell/Icon';
import type { CrewIntent, Tab } from './types';
import { sentMessages, unreadCount } from './model';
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
  const sheet = crew.sheet;
  const sheetChannel = sheet?.channel ? dir.byId[sheet.channel] : undefined;
  const dmUnread = dir.dms.reduce((total, id) => total + unreadCount(crew.unread, id), 0);

  return (
    <div className={styles.root}>
      <div className={styles.content} inert={Boolean(sheet && !sheet.closing)}>
        {channel ? (
          <ChannelView
            key={channel.id}
            channel={channel}
            sent={sentMessages(crew.sent, channel.id)}
            mine={crew.mine}
            picking={crew.picking}
            autoFocus={crew.autoFocus && !sheet}
            muted={crew.muted.includes(channel.id)}
            status={crew.status}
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
                  muted={crew.muted}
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
                  recent={crew.recent}
                  onOpen={a.openChan}
                />
              )}
              {tab === 'more' && (
                <MoreTab notif={crew.notif} onSheet={a.openSheet} onToggleNotif={a.toggleNotif} />
              )}
            </div>
            {(tab === 'home' || tab === 'dms') && (
              <button
                type="button"
                className={styles.fab}
                onClick={() => a.openSheet('compose')}
                aria-label="New message"
              >
                <Icon name="edit_square" size={32} />
              </button>
            )}
            <TabBar tab={tab} dmUnread={dmUnread} onTab={a.goTab} />
          </>
        )}
      </div>
      {sheet && (
        <CrewSheet
          key={sheet.seq}
          sheet={sheet.id}
          dir={dir}
          channel={sheetChannel}
          canLeave={sheetChannel?.custom === true}
          starred={crew.starred}
          muted={crew.muted}
          status={crew.status}
          recent={crew.recent}
          closing={sheet.closing}
          onExited={() => a.finishSheet(sheet.seq)}
          actions={a}
        />
      )}
    </div>
  );
}

export default memo(Crew);
