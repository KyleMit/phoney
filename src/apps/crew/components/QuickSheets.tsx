import { useState } from 'react';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { MEMBERS } from '../data/members';
import { TODOS } from '../data/quick';
import { channelTitle, homeSections, lastMessage, messagePreview, sentMessages } from '../model';
import type { Directory } from '../model';
import type { Channel, Message, QuickLabel, SectionsOpen, SentMap, UnreadMap } from '../types';
import type { CrewActions } from '../useCrew';
import styles from './QuickSheets.module.css';

type SavedMessage = { channel: Channel; message: Message };

interface Props {
  label: QuickLabel;
  dir: Directory;
  starred: readonly string[];
  open: SectionsOpen;
  unread: UnreadMap;
  sent: SentMap;
  done: readonly string[];
  saved: readonly SavedMessage[];
  actions: Pick<
    CrewActions,
    'openChan' | 'openMessage' | 'completeUnread' | 'toggleTodo' | 'toggleSaved'
  >;
}

export function QuickSheetContent(p: Props) {
  switch (p.label) {
    case 'Catch up':
      return (
        <CatchUp
          dir={p.dir}
          starred={p.starred}
          open={p.open}
          unread={p.unread}
          sent={p.sent}
          actions={p.actions}
        />
      );
    case 'To-dos':
      return (
        <div className={styles.todos}>
          {TODOS.map((todo) => (
            <TodoRow
              key={todo.id}
              todo={todo}
              checked={p.done.includes(todo.id)}
              onOpen={p.actions.openChan}
              onToggle={p.actions.toggleTodo}
            />
          ))}
        </div>
      );
    case 'Saved':
      return (
        <SavedRows
          saved={p.saved}
          onOpen={p.actions.openMessage}
          onRemove={p.actions.toggleSaved}
        />
      );
  }
}

type CatchupCard = { channel: Channel; count: number; message?: Message };

function reducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function CatchUp({
  dir,
  starred,
  open,
  unread,
  sent,
  actions,
}: Pick<Props, 'dir' | 'starred' | 'open' | 'unread' | 'sent' | 'actions'>) {
  const timers = useTimeouts();
  const counts = new Map(
    homeSections(dir, starred, open, unread)
      .flatMap((section) => section.items)
      .filter((item) => item.unread > 0)
      .map((item) => [item.id, item.unread]),
  );
  const [order, setOrder] = useState(() => [...counts.keys()]);
  const [leaving, setLeaving] = useState<CatchupCard>();
  const kept = order.filter((id) => counts.has(id));
  const included = new Set(kept);
  const visibleOrder = [...kept, ...[...counts.keys()].filter((id) => !included.has(id))];
  if (
    visibleOrder.length !== order.length ||
    visibleOrder.some((id, index) => id !== order[index])
  ) {
    // Keep the opening sidebar order and append newly unread places during this visit.
    setOrder(visibleOrder);
  }

  const count = [...counts.values()].reduce((total, unreadCount) => total + unreadCount, 0);
  const cards = visibleOrder.slice(0, 3).map((id): CatchupCard => ({
    channel: dir.byId[id]!,
    count: counts.get(id)!,
    message: lastMessage(dir.byId[id]!, sentMessages(sent, id)),
  }));
  const first = cards[0];
  const complete = () => {
    if (!first || leaving) return;
    setLeaving(first);
    setOrder((current) => current.filter((id) => id !== first.channel.id));
    actions.completeUnread(first.channel.id);
    timers.set(() => setLeaving(undefined), reducedMotion() ? 150 : 530);
  };

  return (
    <div className={styles.catchup}>
      <header className={styles.catchHeader}>
        <h2 className={styles.catchHeading}>Catch up</h2>
        {count > 0 && (
          <span className={styles.count} aria-label={`${count} unread`}>
            {count}
          </span>
        )}
      </header>
      <div className={styles.stack}>
        {cards.map((card, index) => (
          <CatchupPreview
            key={card.channel.id}
            card={card}
            depth={index}
            arriving={index === 0 && leaving !== undefined}
          />
        ))}
        {leaving && (
          <CatchupPreview key={`depart:${leaving.channel.id}`} card={leaving} depth={0} departing />
        )}
        {!first && (
          <div className={styles.empty}>
            <span aria-hidden="true">🎉</span>
            <strong>All caught up</strong>
          </div>
        )}
      </div>
      {first && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.open}
            onClick={() => actions.openChan(first.channel.id)}
          >
            <Icon name="arrow_forward" size={28} />
            Open
          </button>
          <button
            type="button"
            className={styles.done}
            onClick={complete}
            disabled={leaving !== undefined}
          >
            <Icon name="check" size={30} />
            Done
          </button>
        </div>
      )}
    </div>
  );
}

function CatchupPreview({
  card,
  depth,
  arriving,
  departing,
}: {
  card: CatchupCard;
  depth: number;
  arriving?: boolean;
  departing?: boolean;
}) {
  const { channel, count, message } = card;
  const author = message && MEMBERS[message.who];
  const art = message?.card;
  return (
    <article
      className={`${styles.preview}${departing ? ` ${styles.departing}` : ''}${arriving ? ` ${styles.arriving}` : ''}`}
      data-depth={depth}
      aria-hidden={depth > 0 || departing || undefined}
    >
      <div className={styles.previewHead}>
        <span
          className={styles.channelTile}
          style={{ backgroundColor: channel.bg }}
          aria-hidden="true"
        >
          {channel.e}
        </span>
        <h3 className={styles.channelName}>{channelTitle(channel)}</h3>
        <span className={styles.count} aria-label={`${count} unread`}>
          {count}
        </span>
      </div>
      {message && author && (
        <div className={styles.message}>
          <span
            className={styles.personTile}
            style={{ backgroundColor: author.bg }}
            aria-hidden="true"
          >
            {author.e}
          </span>
          <div className={styles.messageBody}>
            <div className={styles.messageHead}>
              <strong>{author.name}</strong>
              <span>{message.time}</span>
            </div>
            <p className={styles.messageText}>{messagePreview(message)}</p>
          </div>
        </div>
      )}
      {art && (
        <div className={styles.art} style={{ background: art.bg }} aria-hidden="true">
          {art.e}
        </div>
      )}
    </article>
  );
}

function TodoRow({
  todo,
  checked,
  onOpen,
  onToggle,
}: {
  todo: (typeof TODOS)[number];
  checked: boolean;
  onOpen: Props['actions']['openChan'];
  onToggle: Props['actions']['toggleTodo'];
}) {
  const [checking, setChecking] = useState(false);

  return (
    <div className={styles.todoRow} data-checked={checked} data-checking={checking && checked}>
      <button type="button" className={styles.todoOpen} onClick={() => onOpen(todo.chan)}>
        <span className={styles.todoTile} aria-hidden="true">
          {todo.e}
        </span>
        <span className={styles.todoText}>
          <span className={styles.todoTitle}>{todo.label}</span>
          <span className={styles.todoSub}>{todo.sub}</span>
        </span>
      </button>
      <button
        type="button"
        className={styles.todoToggle}
        aria-pressed={checked}
        aria-label={`Complete ${todo.label.toLowerCase()}`}
        onClick={() => {
          setChecking(!checked);
          onToggle(todo.id);
        }}
      >
        <span className={styles.circle} aria-hidden="true">
          {checked && <Icon className={styles.check} name="check" size={32} />}
        </span>
      </button>
    </div>
  );
}

function SavedRows({
  saved,
  onOpen,
  onRemove,
}: {
  saved: readonly SavedMessage[];
  onOpen: Props['actions']['openMessage'];
  onRemove: Props['actions']['toggleSaved'];
}) {
  const timers = useTimeouts();
  const [departures, setDepartures] = useState<readonly { item: SavedMessage; index: number }[]>(
    [],
  );
  const outgoing = new Set(departures.map(({ item }) => item.message.id));
  const rows = [...saved];
  const liveIds = new Set(saved.map(({ message }) => message.id));
  for (const { item, index } of [...departures].sort((a, b) => a.index - b.index)) {
    if (!liveIds.has(item.message.id)) rows.splice(index, 0, item);
  }
  const remove = (item: SavedMessage, index: number) => {
    const id = item.message.id;
    setDepartures((current) => [...current, { item, index }]);
    onRemove(id, 'tap');
    timers.set(
      () => setDepartures((current) => current.filter((row) => row.item.message.id !== id)),
      reducedMotion() ? 150 : 220,
    );
  };

  return rows.length > 0 ? (
    <div>
      {rows.map((item, index) => {
        const { channel, message } = item;
        const person = MEMBERS[message.who];
        const title = channel.dm
          ? channelTitle(channel)
          : `${person.name} in ${channelTitle(channel)}`;
        const departing = outgoing.has(message.id);
        return (
          <div
            key={message.id}
            className={styles.savedEntry}
            data-leaving={departing}
            inert={departing}
            aria-hidden={departing || undefined}
          >
            <div className={styles.savedClip}>
              <div className={styles.savedRow}>
                <button
                  type="button"
                  className={styles.savedOpen}
                  onClick={() => onOpen(channel.id, message.id)}
                >
                  <span
                    className={styles.savedTile}
                    style={{ backgroundColor: person.bg }}
                    aria-hidden="true"
                  >
                    {person.e}
                  </span>
                  <span className={styles.savedText}>
                    <strong>{title}</strong>
                    <span>{messagePreview(message)}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={styles.unsave}
                  onClick={() => remove(item, index)}
                  aria-label={`Unsave ${title}`}
                >
                  <Icon name="bookmark" size={30} fill />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  ) : (
    <p className={styles.none}>None yet</p>
  );
}
