import { memo, useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type { MouseEvent } from 'react';
import { phoneRect } from '@/shell/layers/placement';
import { useDrag } from '@/shell/gestures/useDrag';
import { useCallLog, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId, type PersonId } from '../data/people';
import type { StoryOwner } from '../data/stories';
import {
  callPreview,
  completedChatterCalls,
  latestActivityIsCall,
  latestChatterCalls,
  type ChatterCall,
} from '../calls';
import { fmtTime, lastChatMsg, rowPreview, type Thread, type Threads } from '../model';
import { chatOrder, PEOPLE_LIST } from '../search';
import { storyOrder } from '../stories';
import { isMutedNow, type Muted } from '../store';
import type { ListState, Seen } from '../actions';
import { useChatterActions } from '../context';
import { Avatar, ChatAvatar } from './Avatar';
import styles from './ChatsTab.module.css';
import ink from './Press.module.css';
import { MatchText } from './MatchText';

interface Props {
  list: ListState;
  threads: Threads;
  seen: Seen;
  openingOrder?: readonly StoryOwner[];
  active: boolean;
  muted: Muted;
  muteNow: number;
  typing: Partial<Record<ChatId, PersonId>>;
  archive: boolean;
  onActions(id: ChatId, target: HTMLButtonElement | null): void;
}

export function ChatsTab({
  list,
  threads,
  seen,
  openingOrder,
  active,
  muted,
  muteNow,
  typing,
  archive,
  onActions,
}: Props) {
  const phone = usePhone();
  const act = useChatterActions();
  const log = useCallLog();
  const latest = useMemo(() => latestChatterCalls(completedChatterCalls(log)), [log]);
  const ids = chatOrder(threads, list.q, archive, latest);
  const open = useCallback(
    (id: ChatId) => {
      phone.sound('tap');
      act.openChat(id);
    },
    [phone, act],
  );
  const people = PEOPLE_LIST.filter((id) =>
    PEOPLE[id].name.toLowerCase().includes(list.q.trim().toLowerCase()),
  );
  return (
    <>
      {!list.searching && !archive && (
        <>
          <button
            type="button"
            className={`${styles.search} ${ink.press}`}
            onClick={() => act.startSearch('')}
            data-testid="chat-search"
          >
            <Icon name="search" size={24} /> Search
          </button>
          <StoriesRow seen={seen} openingOrder={openingOrder} active={active} />
        </>
      )}
      {list.searching && people.length > 0 && (
        <>
          <h2 className={styles.resultHeading}>People</h2>
          <div className={styles.searchPeople}>
            {people.map((id) => (
              <button
                key={id}
                type="button"
                className={`${styles.personResult} ${ink.press}`}
                onClick={() => open(id)}
              >
                <Avatar id={id} size={44} />
                <span>
                  <MatchText text={PEOPLE[id].name} query={list.q} />
                </span>
              </button>
            ))}
          </div>
          <h2 className={styles.resultHeading}>Chats</h2>
        </>
      )}
      {ids.map((id) => {
        const row = (
          <ChatRow
            key={id}
            id={id}
            thread={threads[id]}
            call={latest[id]}
            active={active}
            muted={isMutedNow(muted, id, muteNow)}
            typing={typing[id]}
            query={list.q}
            onOpen={open}
            onActions={onActions}
          />
        );
        return archive ? (
          <div className={styles.archivedRow} key={id}>
            {row}
            <button
              type="button"
              className={`${styles.unarchive} ${ink.press}`}
              aria-label={`Unarchive ${PEOPLE[id].name}`}
              onClick={() => act.setChatListState(id, { archived: false })}
            >
              <Icon name="unarchive" size={22} />
            </button>
          </div>
        ) : (
          row
        );
      })}
      {!ids.length && (
        <div className={styles.empty}>{archive ? 'No archived chats' : 'No chats found'}</div>
      )}
      <div className={styles.endSpace} />
    </>
  );
}

const StoriesRow = memo(function StoriesRow({
  seen,
  openingOrder,
  active,
}: Pick<Props, 'seen' | 'openingOrder' | 'active'>) {
  const act = useChatterActions();
  const order = useMemo(() => openingOrder ?? storyOrder(seen), [seen, openingOrder]);
  const buttons = useRef(new Map<StoryOwner, HTMLButtonElement>());
  const positions = useRef(new Map<StoryOwner, number>());

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const next = new Map<StoryOwner, number>();
    for (const [id, button] of buttons.current) {
      const left = button.offsetLeft;
      const delta = (positions.current.get(id) ?? left) - left;
      if (delta && !reducedMotion) {
        button.getAnimations().forEach((animation) => animation.cancel());
        button.animate([{ transform: `translateX(${delta}px)` }, { transform: 'none' }], {
          duration: 350,
          easing: getComputedStyle(button).getPropertyValue('--ease-phone').trim(),
        });
      }
      next.set(id, left);
    }
    positions.current = next;
  }, [order]);

  const openStory = (event: MouseEvent<HTMLButtonElement>, owner: StoryOwner) => {
    const button = event.currentTarget;
    const ring = button.firstElementChild;
    const layer = button.closest<HTMLElement>('[data-app-layer="chatter"]');
    const scale = layer?.offsetWidth ? layer.getBoundingClientRect().width / layer.offsetWidth : 0;
    act.openStory(owner, ring && layer && scale > 0 ? phoneRect(ring, layer, scale) : undefined);
  };

  return (
    <div className={styles.stories}>
      {order.map((id) => {
        const me = id === 'me';
        const ring = me ? styles.ringMe : seen[id] ? styles.ringSeen : styles.ringNew;
        return (
          <button
            key={id}
            ref={(button) => {
              if (button) buttons.current.set(id, button);
              else buttons.current.delete(id);
            }}
            className={styles.story}
            onClick={(event) => openStory(event, id)}
            aria-label={me ? 'Your story' : `${PEOPLE[id].name}’s story`}
            data-testid={`story-${id}`}
          >
            <span className={`${styles.ring} ${ring}`} aria-hidden="true">
              <Avatar id={id} size={60} fit className={styles.storyAv}>
                {me && (
                  <div className={styles.storyAdd}>
                    <Icon name="add" size={16} />
                  </div>
                )}
                {active && !me && PEOPLE[id].online && <div className={styles.storyOnline} />}
              </Avatar>
            </span>
            <span className={styles.storyName}>{me ? 'Your story' : PEOPLE[id].name}</span>
          </button>
        );
      })}
    </div>
  );
});

interface RowProps {
  id: ChatId;
  thread: Thread;
  call?: ChatterCall;
  active: boolean;
  muted: boolean;
  typing?: PersonId;
  query: string;
  onOpen(id: ChatId): void;
  onActions(id: ChatId, target: HTMLButtonElement | null): void;
}

const ChatRow = memo(function ChatRow({
  id,
  thread,
  call,
  active,
  muted,
  typing,
  query,
  onOpen,
  onActions,
}: RowProps) {
  const p = PEOPLE[id];
  const row = useRef<HTMLButtonElement>(null);
  const { bind } = useDrag<HTMLButtonElement>({
    scale: 1,
    axis: 'y',
    slop: 8,
    longPressMs: 450,
    onLongPress: () => onActions(id, row.current),
  });
  const last = lastChatMsg(thread);
  const shownCall = call && latestActivityIsCall(thread, call) ? call : undefined;
  const sent = !shownCall && last?.from === 'me' ? last.id : 0;
  const seen = sent > 0 && sent <= thread.seenId;
  const delivered = sent > 0 && sent <= thread.deliveredId;
  return (
    <button
      type="button"
      ref={row}
      className={`${styles.row} ${ink.press} ${thread.unread ? styles.unread : ''}`}
      onClick={() => onOpen(id)}
      onContextMenu={(event) => {
        event.preventDefault();
        if (event.button === 2) onActions(id, event.currentTarget);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
        event.preventDefault();
        onActions(id, event.currentTarget);
      }}
      data-testid={`chat-row-${id}`}
      {...bind}
    >
      <ChatAvatar id={id} size={58}>
        {active && p.online && <span className={styles.rowOnline} />}
        {active && p.ago && <span className={styles.ago}>{p.ago}</span>}
      </ChatAvatar>
      <div className={styles.rowMain}>
        <div className={styles.rowTop}>
          <div className={styles.rowName}>
            <MatchText text={p.name} query={query} />
          </div>
          {muted && (
            <span aria-label="Muted conversation" className={styles.pin}>
              <Icon name="notifications_off" size={17} fill />
            </span>
          )}
          {thread.pinned && <Icon name="keep" size={16} fill className={styles.pin} />}
        </div>
        <div className={styles.rowBottom}>
          {typing ? (
            <div className={styles.rowPreview}>
              <span className={styles.typing}>
                typing<span>•••</span>
              </span>
            </div>
          ) : (
            <>
              <div className={styles.rowPreview}>
                {shownCall ? callPreview(shownCall) : rowPreview(thread)}
              </div>
              <div className={styles.rowTime}>
                · {shownCall ? fmtTime(new Date(shownCall.at)) : thread.time}
              </div>
            </>
          )}
        </div>
      </div>
      {thread.unread && <span className={styles.unreadDot} aria-label="Unread" />}
      {!thread.unread &&
        !typing &&
        (seen ? (
          <span aria-label="Seen">
            <Avatar id={p.group?.[0] ?? id} size={16} />
          </span>
        ) : (
          delivered && (
            <span aria-label="Delivered">
              <Icon name="check_circle" size={16} fill />
            </span>
          )
        ))}
    </button>
  );
});
