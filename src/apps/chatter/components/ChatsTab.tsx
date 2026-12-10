import { memo, useCallback, useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react';
import { phoneRect } from '@/shell/layers/placement';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId } from '../data/people';
import type { StoryOwner } from '../data/stories';
import { rowPreview, type Thread, type Threads } from '../model';
import { chatOrder } from '../search';
import { storyOrder } from '../stories';
import { isMutedNow, type Muted } from '../store';
import type { ListState, Seen } from '../actions';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './ChatsTab.module.css';

interface Props {
  list: ListState;
  threads: Threads;
  seen: Seen;
  openingOrder?: readonly StoryOwner[];
  active: boolean;
  muted: Muted;
  muteNow: number;
}

/** Chats tab: live search, stories row and the chat list. */
export function ChatsTab({ list, threads, seen, openingOrder, active, muted, muteNow }: Props) {
  const phone = usePhone();
  const act = useChatterActions();
  const ids = chatOrder(threads, list.q);
  const open = useCallback(
    (id: ChatId) => {
      phone.sound('tap');
      act.openChat(id);
    },
    [phone, act],
  );
  const startSearch = () => {
    if (!(list.searching && list.qFocus)) act.startSearch(list.q);
  };
  const stopSearch = (e: MouseEvent) => {
    e.stopPropagation();
    act.stopSearch();
  };

  return (
    <>
      <div className={styles.search} onClick={startSearch} data-testid="chat-search">
        <Icon name="search" size={24} />
        <span className={list.searching ? `${styles.q} ${styles.qOn}` : styles.q}>
          {list.searching ? list.q : 'Search'}
        </span>
        {list.searching && list.qFocus && <span className={styles.caret} />}
        <div className={styles.grow} />
        {list.searching && (
          <span className={styles.searchClose} onClick={stopSearch} aria-label="Close search">
            <Icon name="close" size={22} />
          </span>
        )}
      </div>
      {!list.searching && <StoriesRow seen={seen} openingOrder={openingOrder} active={active} />}
      {ids.map((id) => (
        <ChatRow
          key={id}
          id={id}
          thread={threads[id]}
          active={active}
          muted={isMutedNow(muted, id, muteNow)}
          onOpen={open}
        />
      ))}
      {!ids.length && <div className={styles.empty}>No chats found</div>}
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
  active: boolean;
  muted: boolean;
  onOpen(id: ChatId): void;
}

/** One chat in the list. Memoized: only re-renders when its own thread changes. */
const ChatRow = memo(function ChatRow({ id, thread, active, muted, onOpen }: RowProps) {
  const p = PEOPLE[id];
  return (
    <div
      className={thread.unread ? `${styles.row} ${styles.unread}` : styles.row}
      onClick={() => onOpen(id)}
      data-testid={`chat-row-${id}`}
    >
      <Avatar id={id} size={58}>
        {active && p.online && <div className={styles.rowOnline} />}
        {active && p.ago && <div className={styles.ago}>{p.ago}</div>}
      </Avatar>
      <div className={styles.rowMain}>
        <div className={styles.rowTop}>
          <div className={styles.rowName}>{p.name}</div>
          {muted && (
            <span aria-label="Muted conversation" className={styles.pin}>
              <Icon name="notifications_off" size={17} fill />
            </span>
          )}
          {thread.pinned && <Icon name="keep" size={16} fill className={styles.pin} />}
          <div className={styles.grow} />
          <div className={styles.rowTime}>{thread.time}</div>
        </div>
        <div className={styles.rowBottom}>
          <div className={styles.rowPreview}>{rowPreview(thread)}</div>
          {thread.unread && <div className={styles.unreadDot} />}
        </div>
      </div>
    </div>
  );
});
