import { memo, useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Icon } from '@/shell/Icon';
import { usePhone } from '@/shell/phone/context';
import { NEW_ALERTS, TABS, type MenuToggles, type Tab } from '../data/list';
import type { ChatId, PersonId } from '../data/people';
import type { StoryOwner } from '../data/stories';
import type { Threads } from '../model';
import type { Muted } from '../store';
import type { ListState, Seen } from '../actions';
import type { Waved } from '../waves';
import { useChatterActions } from '../context';
import { ChatsTab } from './ChatsTab';
import { AlertsTab, MenuTab, PeopleTab } from './OtherTabs';
import { BottomSheet } from './BottomSheet';
import { MuteSheet } from './MuteSheet';
import { isMutedNow } from '../store';
import styles from './List.module.css';
import ink from './Press.module.css';

export interface ListHandle {
  back(): boolean;
}

interface Props {
  ref?: Ref<ListHandle>;
  sb: number;
  list: ListState;
  threads: Threads;
  seen: Seen;
  storyOrder?: readonly StoryOwner[];
  waved: Waved;
  typing: Partial<Record<ChatId, PersonId>>;
  alertsRead: boolean;
  menu: MenuToggles;
  muted: Muted;
  muteNow: number;
}

export const ListScreen = memo(function ListScreen(p: Props) {
  const act = useChatterActions();
  const phone = usePhone();
  const body = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState<{
    type: 'actions' | 'mute';
    chat: ChatId;
    opener: HTMLButtonElement | null;
  } | null>(null);
  const { tab, searching, archive, q, qFocus } = p.list;

  useImperativeHandle(
    p.ref,
    () => ({
      back() {
        if (overlay) setOverlay(null);
        else if (archive) act.setArchive(false);
        else return false;
        return true;
      },
    }),
    [act, archive, overlay],
  );

  const chooseTab = (next: Tab) => {
    if (next === tab) {
      phone.sound('tap');
      body.current?.scrollTo?.({
        top: 0,
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
      return;
    }
    if (body.current) body.current.scrollTop = 0;
    act.setTab(next);
  };
  const openActions = useCallback(
    (chat: ChatId, target: HTMLButtonElement | null) => {
      phone.closeKeyboard();
      phone.vibrate(10);
      setOverlay({ type: 'actions', chat, opener: target });
    },
    [phone],
  );
  const topLabel = archive
    ? 'Archived chats'
    : tab === 'chats'
      ? 'chatter'
      : TABS.find((t) => t.tab === tab)!.label;
  const selection = overlay && p.threads[overlay.chat];
  const muted = overlay && isMutedNow(p.muted, overlay.chat, p.muteNow);

  return (
    <div className={styles.screen} inert={!!p.storyOrder}>
      <div className={styles.header} style={{ paddingTop: p.sb }} inert={!!overlay}>
        {searching ? (
          <div className={styles.searchHeader}>
            <button
              type="button"
              className={`${styles.back} ${ink.press} ${ink.round}`}
              onClick={act.stopSearch}
              aria-label="Close search"
            >
              <Icon name="arrow_back" size={26} />
            </button>
            <button type="button" className={styles.searchField} onClick={() => act.startSearch(q)}>
              <span className={q ? '' : styles.searchPlaceholder}>{q || 'Search'}</span>
              {qFocus && <span className={styles.caret} />}
            </button>
            {q && (
              <button
                type="button"
                className={`${styles.back} ${ink.press} ${ink.round}`}
                onClick={act.clearSearch}
                aria-label="Clear search"
              >
                <Icon name="cancel" size={24} fill />
              </button>
            )}
          </div>
        ) : (
          <div className={styles.headerBar}>
            {archive && (
              <button
                type="button"
                className={`${styles.back} ${ink.press} ${ink.round}`}
                onClick={() => act.setArchive(false)}
                aria-label="Back from archived chats"
              >
                <Icon name="arrow_back" size={26} />
              </button>
            )}
            <div
              className={`${styles.title} ${tab === 'chats' && !archive ? styles.wordmark : ''}`}
            >
              {topLabel}
            </div>
            {!archive && (
              <button
                type="button"
                className={`${styles.headBtn} ${ink.press} ${ink.round}`}
                onClick={act.openCompose}
                aria-label="New message"
              >
                <Icon name="edit" size={26} fill />
              </button>
            )}
          </div>
        )}
      </div>
      <div className={styles.body} ref={body} inert={!!overlay}>
        {(tab === 'chats' || archive) && (
          <ChatsTab
            list={p.list}
            threads={p.threads}
            seen={p.seen}
            openingOrder={p.storyOrder}
            active={p.menu.active}
            muted={p.muted}
            muteNow={p.muteNow}
            typing={p.typing}
            archive={archive}
            onActions={openActions}
          />
        )}
        {!archive && tab === 'people' && <PeopleTab waved={p.waved} active={p.menu.active} />}
        {!archive && tab === 'alerts' && <AlertsTab read={p.alertsRead} />}
        {!archive && tab === 'menu' && (
          <MenuTab menu={p.menu} onArchive={() => act.setArchive(true)} />
        )}
      </div>
      {!searching && !archive && (
        <nav className={styles.nav} aria-label="Chatter tabs" inert={!!overlay}>
          {TABS.map((t) => {
            const selected = tab === t.tab;
            return (
              <button
                key={t.tab}
                type="button"
                className={selected ? `${styles.tab} ${styles.tabOn}` : styles.tab}
                onClick={() => chooseTab(t.tab)}
                aria-label={t.tab}
                aria-description={
                  t.tab === 'alerts' && !p.alertsRead ? `${NEW_ALERTS} new alerts` : undefined
                }
                aria-current={selected ? 'page' : undefined}
              >
                <span className={`${styles.tabIcon} ${ink.press}`}>
                  <Icon name={t.icon} size={24} className={styles.outlineIcon} />
                  <Icon name={t.icon} size={24} fill className={styles.filledIcon} />
                  {t.tab === 'people' && !p.list.peopleSeen && (
                    <span className={styles.tabDot} aria-hidden="true" />
                  )}
                  {t.tab === 'alerts' && !p.alertsRead && (
                    <span className={styles.badge} aria-label={`${NEW_ALERTS} new alerts`}>
                      {NEW_ALERTS}
                    </span>
                  )}
                </span>
                {t.label}
              </button>
            );
          })}
        </nav>
      )}
      {overlay?.type === 'actions' && selection && (
        <BottomSheet
          title="Chat actions"
          onClose={() => setOverlay(null)}
          returnFocus={overlay.opener}
        >
          {(
            [
              [
                selection.pinned ? 'keep_off' : 'keep',
                selection.pinned ? 'Unpin' : 'Pin',
                () => {
                  act.setChatListState(overlay.chat, { pinned: !selection.pinned });
                  setOverlay(null);
                },
              ],
              [
                muted ? 'notifications_off' : 'notifications',
                muted ? 'Unmute' : 'Mute',
                () => {
                  if (muted) {
                    act.setMute(overlay.chat);
                    setOverlay(null);
                  } else setOverlay({ ...overlay, type: 'mute' });
                },
              ],
              [
                'mark_chat_unread',
                selection.unread ? 'Mark as read' : 'Mark as unread',
                () => {
                  act.setChatListState(overlay.chat, { unread: !selection.unread });
                  setOverlay(null);
                },
              ],
              [
                selection.archived ? 'unarchive' : 'archive',
                selection.archived ? 'Unarchive' : 'Archive',
                () => {
                  act.setChatListState(overlay.chat, { archived: !selection.archived });
                  setOverlay(null);
                },
              ],
            ] as const
          ).map(([icon, label, onClick]) => (
            <button
              key={label}
              type="button"
              className={`${styles.sheetRow} ${ink.press}`}
              onClick={onClick}
            >
              <Icon name={icon} size={23} />
              {label}
            </button>
          ))}
        </BottomSheet>
      )}
      {overlay?.type === 'mute' && (
        <MuteSheet
          chat={overlay.chat}
          onClose={() => setOverlay(null)}
          returnFocus={overlay.opener}
        />
      )}
    </div>
  );
});
