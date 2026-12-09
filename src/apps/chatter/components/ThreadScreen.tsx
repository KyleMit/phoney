import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type Ref,
} from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId, type PersonId } from '../data/people';
import { THEMES, type ChatTheme, type ThemeId } from '../data/themes';
import { MAX_RECORDING_SECS } from '../data/media';
import type { TrayKind } from '../data/effects';
import { chatStatus, type Thread } from '../model';
import type { CamState } from '../actions';
import { useChatterActions } from '../context';
import { useStickToBottom, useVoicePlayer } from '../hooks';
import { Avatar } from './Avatar';
import { MessageList, TypingIndicator } from './MessageList';
import { Composer, EffectsTray, type Sheet } from './Composer';
import { CameraSheet, GallerySheet, InfoSheet } from './Sheets';
import styles from './Thread.module.css';

/** The root asks the open thread to handle Back first (sheet, picker, tray, recording). */
export interface ThreadHandle {
  back(): boolean;
}

interface Props {
  ref?: Ref<ThreadHandle>;
  chat: ChatId;
  thread: Thread;
  sb: number;
  /** Whose avatar shows the typing dots, if they're typing. */
  typing: PersonId | undefined;
  freshAfter: number;
  muted: boolean;
  vanish: boolean;
  cam: CamState;
}

/** The chat theme as CSS custom properties (one stable object per theme). */
const themeVars = (t: ChatTheme) =>
  ({
    '--ch-bg': t.bg,
    '--ch-head': t.head,
    '--ch-bar': t.bar,
    '--ch-out': t.out,
    '--ch-in': t.in,
    '--ch-accent': t.accent,
    '--ch-sub': t.sub,
    '--ch-field': t.field,
  }) as CSSProperties;
const THEME_VARS = Object.fromEntries(
  Object.entries(THEMES).map(([id, t]) => [id, themeVars(t)]),
) as Record<ThemeId, CSSProperties>;

/** One conversation. Keyed by chat in the root, so switching chats starts fresh. */
export const ThreadScreen = memo(function ThreadScreen(p: Props) {
  const { chat, thread } = p;
  const phone = usePhone();
  const act = useChatterActions();
  const [tray, setTray] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [rec, setRec] = useState<number | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const voice = useVoicePlayer();
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollSoon = useStickToBottom(scrollRef);
  const lastId = thread.msgs[thread.msgs.length - 1]?.id;

  // Stay at the bottom when the chat opens, a message lands, dots show or the tray toggles.
  useEffect(() => {
    scrollSoon();
  }, [lastId, p.typing, tray, scrollSoon]);

  const cancelRec = useCallback(() => {
    phone.sound('error');
    setRec(null);
  }, [phone]);

  useImperativeHandle(
    p.ref,
    () => ({
      back() {
        if (sheet) setSheet(null);
        else if (pick !== null) setPick(null);
        else if (tray) setTray(false);
        else if (rec !== null) cancelRec();
        else return false;
        return true;
      },
    }),
    [sheet, pick, tray, rec, cancelRec],
  );

  const onTap = useCallback(
    (id: number) => {
      phone.sound('tap');
      setPick((cur) => (cur === id ? null : id));
    },
    [phone],
  );
  const onReact = useCallback(
    (id: number, emoji: string) => {
      act.react(chat, id, emoji);
      setPick(null);
    },
    [act, chat],
  );
  const bgTap = (e: MouseEvent) => {
    if (e.target === e.currentTarget) setPick(null);
  };

  const onFocus = useCallback(() => {
    setTray(false);
    setPick(null);
    scrollSoon();
  }, [scrollSoon]);
  const toggleTray = useCallback(() => {
    phone.sound('tap');
    phone.closeKeyboard();
    setTray((t) => !t);
  }, [phone]);
  const openSheet = useCallback(
    (s: Sheet) => {
      phone.closeKeyboard();
      phone.sound('tap');
      setSheet(s);
      if (s !== 'info') setTray(false);
    },
    [phone],
  );
  const openInfo = useCallback(() => openSheet('info'), [openSheet]);
  const closeSheet = () => {
    phone.sound('nav');
    setSheet(null);
  };

  const startRec = useCallback(() => {
    phone.closeKeyboard();
    phone.sound('pop');
    phone.vibrate(30);
    setRec(Date.now());
    setTray(false);
  }, [phone]);
  const sendRec = useCallback(() => {
    if (rec === null) return;
    const secs = Math.floor((Date.now() - rec) / 1000);
    setRec(null);
    act.sendVoice(chat, Math.min(MAX_RECORDING_SECS, Math.max(1, secs)));
  }, [rec, act, chat]);

  const sendPhoto = (i: number) => {
    setSheet(null);
    act.sendPhoto(chat, i);
  };
  const onTray = useCallback(
    (kind: TrayKind) => {
      setTray(false);
      act.trayEffect(chat, kind);
    },
    [act, chat],
  );

  return (
    <div className={styles.thread} style={THEME_VARS[thread.theme]}>
      <ThreadHeader chat={chat} sb={p.sb} onInfo={openInfo} />
      <div ref={scrollRef} className={styles.scroll} onClick={bgTap} data-testid="thread">
        <MessageList
          msgs={thread.msgs}
          chat={chat}
          freshAfter={p.freshAfter}
          pickId={pick}
          playingId={voice.playingId}
          onTap={onTap}
          onReact={onReact}
          onPlay={voice.toggle}
        />
        {p.typing && <TypingIndicator who={p.typing} />}
      </div>
      {tray && <EffectsTray onPick={onTray} />}
      <Composer
        chat={chat}
        quick={thread.quick}
        tray={tray}
        rec={rec}
        onFocus={onFocus}
        onToggleTray={toggleTray}
        onSheet={openSheet}
        onStartRec={startRec}
        onCancelRec={cancelRec}
        onSendRec={sendRec}
      />
      {sheet === 'info' && (
        <InfoSheet
          chat={chat}
          theme={thread.theme}
          quick={thread.quick}
          muted={p.muted}
          vanish={p.vanish}
          sb={p.sb}
          onClose={closeSheet}
        />
      )}
      {sheet === 'gallery' && <GallerySheet onPick={sendPhoto} onClose={closeSheet} />}
      {sheet === 'camera' && (
        <CameraSheet
          sb={p.sb}
          cam={p.cam}
          onShoot={sendPhoto}
          onGallery={() => openSheet('gallery')}
          onClose={closeSheet}
        />
      )}
    </div>
  );
});

interface HeaderProps {
  chat: ChatId;
  sb: number;
  onInfo(): void;
}

const ThreadHeader = memo(function ThreadHeader({ chat, sb, onInfo }: HeaderProps) {
  const act = useChatterActions();
  const p = PEOPLE[chat];
  return (
    <div className={styles.head} style={{ paddingTop: sb }}>
      <div className={styles.headBar}>
        <div className={styles.headBtn} onClick={act.goBack} aria-label="Back">
          <Icon name="arrow_back" size={28} />
        </div>
        <div className={styles.who} onClick={onInfo}>
          <Avatar id={chat} size={42}>
            {p.online && <div className={styles.headOnline} />}
          </Avatar>
          <div className={styles.whoText}>
            <div className={styles.name}>{p.name}</div>
            <div className={styles.status}>{chatStatus(chat)}</div>
          </div>
        </div>
        <div className={styles.headBtn} onClick={() => act.call(chat, false)} aria-label="Call">
          <Icon name="call" size={27} fill />
        </div>
        <div className={styles.headBtn} onClick={() => act.call(chat, true)} aria-label="Video">
          <Icon name="videocam" size={30} fill />
        </div>
        <div className={styles.headBtn} onClick={onInfo} aria-label="Info">
          <Icon name="info" size={28} fill />
        </div>
      </div>
    </div>
  );
});
