import { useId, useLayoutEffect, useRef } from 'react';
import { Icon } from '@/shell/Icon';
import { MEMBERS } from '../data/members';
import { channelTitle } from '../model';
import type { Channel, Message } from '../types';
import styles from './FilesScreen.module.css';

interface Props {
  sb: number;
  files: readonly { channel: Channel; message: Message }[];
  onBack(): void;
  onOpen(channelId: string, messageId: string, source?: DOMRect): void;
  covered?: boolean;
}

export function FilesScreen({ sb, files, onBack, onOpen, covered }: Props) {
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section className={styles.screen} inert={covered} data-testid="crew-files">
      <header className={styles.header} style={{ paddingTop: sb }}>
        <div className={styles.bar}>
          <button
            ref={back}
            type="button"
            className={styles.back}
            onClick={onBack}
            aria-label="Back"
          >
            <Icon name="arrow_back" size={28} />
          </button>
          <h1 className={styles.heading}>Files</h1>
        </div>
      </header>
      <div className={styles.body}>
        <div className={styles.grid}>
          {files.map(({ channel, message }) => (
            <FileTile key={message.id} channel={channel} message={message} onOpen={onOpen} />
          ))}
        </div>
      </div>
    </section>
  );
}

function FileTile({
  channel,
  message,
  onOpen,
}: {
  channel: Channel;
  message: Message;
  onOpen: Props['onOpen'];
}) {
  const art = useRef<HTMLSpanElement>(null);
  const subtitle = useId();
  const { card } = message;
  if (!card) return null;
  return (
    <button
      type="button"
      className={styles.file}
      aria-label={card.title}
      aria-describedby={subtitle}
      onClick={() => onOpen(channel.id, message.id, art.current?.getBoundingClientRect())}
    >
      <span ref={art} className={styles.art} style={{ background: card.bg }} aria-hidden="true">
        {card.e}
      </span>
      <span className={styles.title}>{card.title}</span>
      <span className={styles.subtitle} id={subtitle}>
        {message.who === 'me' ? 'You' : MEMBERS[message.who].name} · {channelTitle(channel)}
      </span>
    </button>
  );
}
