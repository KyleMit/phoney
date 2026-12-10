import '@/styles/fonts/lato.css';
import { memo } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { Icon } from '@/shell/Icon';
import type { CrewIntent, Tab } from './types';
import { findMessage, sentMessages, unreadCount } from './model';
import { TODOS } from './data/quick';
import { useCrew } from './useCrew';
import { HomeHeader, HomeTab } from './components/HomeTab';
import { ActivityTab, DmsTab } from './components/ListTabs';
import { SearchTab } from './components/SearchTab';
import { TabBar } from './components/TabBar';
import { ChannelView } from './components/ChannelView';
import { CrewSheet } from './components/Sheet';
import { FilesScreen } from './components/FilesScreen';
import { PictureViewer } from './components/PictureViewer';
import { YouTab } from './components/YouTab';
import styles from './Crew.module.css';

const TITLES: Record<Exclude<Tab, 'home' | 'search' | 'you'>, string> = {
  dms: 'Direct messages',
  activity: 'Activity',
};

/** Team chat: workspace home, channels, DMs, activity, search. Ported from Crew.dc.html. */
function Crew({ phone, sb, intent }: AppProps<CrewIntent>) {
  const crew = useCrew(phone, intent);
  const { tab, dir, actions: a } = crew;
  const channel = crew.chan ? dir.byId[crew.chan] : undefined;
  const sheet = crew.sheet;
  const sheetChannel = sheet?.channel;
  const picture = crew.picture;
  const pictureEntry =
    picture &&
    (crew.files.find(({ message }) => message.id === picture.entry.message.id) ?? picture.entry);
  const modal = Boolean(picture || crew.filesOpen || (sheet && !sheet.closing));
  const dmUnread = dir.dms.reduce((total, id) => total + unreadCount(crew.unread, id), 0);
  const activityUnread = tab === 'activity' ? 0 : crew.activity.filter((item) => !item.seen).length;
  const todoCount = TODOS.filter((todo) => !crew.done.includes(todo.id)).length;
  const reactionMessage =
    sheetChannel && sheet?.message
      ? findMessage(sheetChannel, crew.sent, sheet.message)
      : undefined;

  return (
    <div className={styles.root}>
      <div className={styles.content} inert={modal}>
        {channel ? (
          <ChannelView
            key={channel.id}
            channel={channel}
            sent={sentMessages(crew.sent, channel.id)}
            mine={crew.mine}
            reactionEffects={crew.reactionEffects}
            typing={Object.hasOwn(crew.typing, channel.id) ? crew.typing[channel.id] : undefined}
            autoFocus={crew.autoFocus && !sheet}
            muted={crew.muted.includes(channel.id)}
            status={crew.status}
            highlight={crew.highlight}
            sb={sb}
            actions={a}
          />
        ) : (
          <>
            {tab === 'search' ? (
              <SearchTab
                sb={sb}
                q={crew.q}
                setQ={crew.setQ}
                dir={dir}
                sent={crew.sent}
                recent={crew.recent}
                onOpen={a.openChan}
                onMessage={a.openMessage}
              />
            ) : tab === 'you' ? (
              <YouTab
                sb={sb}
                status={crew.status}
                notif={crew.notif}
                savedCount={crew.savedItems.length}
                filesCount={crew.files.length}
                onStatus={() => a.openSheet('status')}
                onSaved={() => a.openSheet('q-Saved')}
                onFiles={a.openFiles}
                onToggleNotif={a.toggleNotif}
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
                      todoCount={todoCount}
                      savedCount={crew.savedItems.length}
                      onOpen={a.openChan}
                      onToggle={a.toggleSection}
                      onSheet={a.openSheet}
                    />
                  )}
                  {tab === 'dms' && (
                    <DmsTab dir={dir} sent={crew.sent} unread={crew.unread} onOpen={a.openChan} />
                  )}
                  {tab === 'activity' && (
                    <ActivityTab dir={dir} items={crew.activity} onMessage={a.openMessage} />
                  )}
                </div>
              </>
            )}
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
            <TabBar tab={tab} dmUnread={dmUnread} activityUnread={activityUnread} onTab={a.goTab} />
          </>
        )}
      </div>
      {crew.filesOpen && (
        <FilesScreen
          sb={sb}
          files={crew.files}
          onBack={a.closeFiles}
          onOpen={a.openCard}
          covered={Boolean(picture || sheet)}
        />
      )}
      {picture && pictureEntry && (
        <PictureViewer
          key={`picture:${picture.seq}`}
          entry={pictureEntry}
          sb={sb}
          source={picture.source}
          closing={picture.closing}
          covered={Boolean(sheet)}
          mine={crew.mine[pictureEntry.message.id]}
          effect={crew.reactionEffects[pictureEntry.message.id]}
          onClose={a.closePicture}
          onExited={() => a.finishPicture(picture.seq)}
          onReact={a.react}
          onPick={(mid) => a.openReaction(pictureEntry.channel.id, mid)}
        />
      )}
      {sheet && (
        <CrewSheet
          key={`sheet:${sheet.seq}`}
          sheet={sheet.id}
          dir={dir}
          channel={sheetChannel}
          message={reactionMessage}
          sent={crew.sent}
          mine={crew.mine}
          unread={crew.unread}
          open={crew.open}
          done={crew.done}
          saved={crew.savedItems}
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
