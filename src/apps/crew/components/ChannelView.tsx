import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/shell/Icon';
import { useTimeouts } from '@/lib/timers';
import { channelEntries, channelMeta, channelName, dmMember, isDivider } from '../model';
import type { Channel, Message, MineMap } from '../types';
import type { CrewActions } from '../useCrew';
import { Composer } from './Composer';
import { DayDivider, MessageRow } from './MessageRow';
import styles from './ChannelView.module.css';

interface Props {
  channel: Channel;
  sent: readonly Message[] | undefined;
  mine: MineMap;
  /** Message whose reaction picker is open. */
  picking: string | null;
  autoFocus: boolean;
  sb: number;
  actions: CrewActions;
}

/** A channel or DM: header, messages, and the composer (or the read-only bar). Keyed by channel. */
export const ChannelView = memo(function ChannelView(p: Props) {
  const { channel: ch, sent, mine, picking, actions: a } = p;
  const entries = useMemo(() => channelEntries(ch, sent), [ch, sent]);
  // Messages that arrive while the channel is open pop in.
  const [seen] = useState(() => new Set(entries.map((e) => e.id)));
  const lastId = entries.at(-1)?.id;
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useTimeouts();
  const member = dmMember(ch);

  const pin = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  // Once more after things settle (fonts, the keyboard resizing the layer).
  const pinSoon = useCallback(() => {
    requestAnimationFrame(pin);
    timers.set(pin, 250);
  }, [pin, timers]);

  // Opening the channel and each new message scroll to the newest.
  useLayoutEffect(() => {
    pin();
    timers.set(pin, 250);
  }, [lastId, pin, timers]);

  const send = useCallback((text: string) => a.send(ch.id, text), [a, ch.id]);
  const attach = useCallback(() => a.openSheet('attach'), [a]);

  return (
    <>
      <div className={styles.head} style={{ paddingTop: p.sb }}>
        <div className={styles.bar}>
          <div className={styles.back} onClick={a.goBack} aria-label="Back">
            <Icon name="arrow_back" size={28} />
          </div>
          <div
            className={styles.info}
            onClick={() => a.openSheet('info')}
            data-testid="crew-channel-info"
          >
            {member ? (
              <div className={styles.dmAv} style={{ background: member.bg }}>
                {member.e}
              </div>
            ) : (
              <span className={styles.hash}>#</span>
            )}
            <div className={styles.titles}>
              <div className={styles.name}>{channelName(ch)}</div>
              <div className={styles.meta}>
                {channelMeta(ch)}
                <Icon name="expand_more" size={18} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div ref={scrollRef} className={styles.scroll} data-testid="crew-messages">
        {entries.map((e) =>
          isDivider(e) ? (
            <DayDivider key={e.id} text={e.div} />
          ) : (
            <MessageRow
              key={e.id}
              msg={e}
              mine={mine[e.id]}
              picking={picking === e.id}
              fresh={!seen.has(e.id)}
              onReact={a.react}
              onPick={a.togglePicker}
              onCard={a.openCard}
            />
          ),
        )}
      </div>
      {ch.readOnly ? (
        <div className={styles.readOnly}>
          <div className={styles.readOnlyText}>Only some people can post.</div>
          <div className={styles.help} onClick={a.readOnlyHelp} aria-label="Who can post">
            <Icon name="help" size={28} />
          </div>
        </div>
      ) : (
        <Composer
          placeholder={`Message ${member ? member.name : `#${ch.id}`}`}
          autoFocus={p.autoFocus}
          onSend={send}
          onAttach={attach}
          onFocus={pinSoon}
        />
      )}
    </>
  );
});
