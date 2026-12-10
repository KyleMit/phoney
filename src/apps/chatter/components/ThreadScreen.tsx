import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import { useNow } from '@/lib/useNow';
import { useInterval } from '@/lib/timers';
import { phoneRect } from '@/shell/layers/placement';
import { useAppVisible, useCallLog, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId, type PersonId } from '../data/people';
import { THEMES, VANISH_THEME, type ChatTheme, type ThemeId } from '../data/themes';
import type { TrayKind } from '../data/effects';
import { NO_CALLS, completedChatterCalls, type ChatterCall } from '../calls';
import { chatStatus, lastChatMsg, type ChatMsg, type PhotoMsg, type Thread } from '../model';
import type { CamState } from '../actions';
import type { MuteUntil } from '../store';
import { MuteSheet } from './MuteSheet';
import { useChatterActions } from '../context';
import { useChatterVoicePlayer } from '../voicePlayback';
import { useVoiceRecorder } from '../voiceRecorder';
import { useThreadScroll } from '../useThreadScroll';
import { useTimelineLayout } from '../useTimelineLayout';
import { firstEmoji, localScale } from '../timeline';
import { useConversationSearch } from '../useConversationSearch';
import { useVanishPull } from '../useVanishPull';
import { ChatAvatar } from './Avatar';
import { MessageList, type ReactionSurface } from './MessageList';
import {
  ReactionFlight,
  ReactionOverlay,
  type Flight,
  type ReactionAnchor,
} from './ReactionOverlay';
import { Composer, EffectsTray, type Sheet } from './Composer';
import { CameraSheet, type CameraHandle } from './CameraSheet';
import { GallerySheet } from './GallerySheet';
import { PhotoViewer, type PhotoAction, type PhotoViewerHandle } from './PhotoViewer';
import { ConversationInfo } from './ConversationInfo';
import { QuickPicker, ThemePicker } from './InfoPickers';
import { ScreenStack } from './ScreenStack';
import { ThreadSearch } from './ThreadSearch';
import styles from './Thread.module.css';

/** The root asks the open thread to handle Back first (sheet, picker, tray, recording). */
export interface ThreadHandle {
  back(): boolean;
}

interface Props {
  ref?: Ref<ThreadHandle>;
  chat: ChatId;
  routeActive?: boolean;
  focusNewest: boolean;
  alertFocusId?: number;
  editTheme?: boolean;
  thread: Thread;
  sb: number;
  /** Whose avatar shows the typing dots, if they're typing. */
  typing: PersonId | undefined;
  freshAfter: number;
  muted: MuteUntil | undefined;
  vanish: boolean;
  active: boolean;
  cam: CamState;
}

/** The chat theme as CSS custom properties (one stable object per theme). */
const themeVars = (t: ChatTheme) =>
  ({
    '--ch-bg': t.bg,
    '--ch-head': t.head,
    '--ch-avatar-ring': t.head,
    '--ch-bar': t.bar,
    '--ch-out': t.out,
    '--ch-out-top': t.outTop,
    '--ch-out-bottom': t.outBottom,
    '--ch-in': t.in,
    '--ch-accent': t.accent,
    '--ch-sub': t.sub,
    '--ch-field': t.field,
  }) as CSSProperties;
const THEME_VARS = Object.fromEntries(
  Object.entries(THEMES).map(([id, t]) => [id, themeVars(t)]),
) as Record<ThemeId, CSSProperties>;
const VANISH_VARS: CSSProperties = {
  ...themeVars(VANISH_THEME),
  '--ch-ink': '#ffffff',
  '--ch-in-text': '#ffffff',
  '--ch-placeholder': '#b0b3b8',
  '--ch-info-bg': '#17181c',
  '--ch-info-sub': '#b0b3b8',
  '--ch-info-chip': '#24262b',
} as CSSProperties;

/** Keyed by chat and intent so notification taps start with a clean conversation. */
export const ThreadScreen = memo(function ThreadScreen(p: Props) {
  const { chat, thread } = p;
  const phone = usePhone();
  const act = useChatterActions();
  const [tray, setTray] = useState<'closed' | 'open' | 'covering'>('closed');
  const threadRef = useRef<HTMLDivElement>(null);
  const [timeId, setTimeId] = useState<number | null>(null);
  const [overlay, setOverlay] = useState<ReactionAnchor | null>(null);
  const reactionKeyboard = useRef<symbol | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [bounce, setBounce] = useState<number>();
  const [replyId, setReplyId] = useState<number>();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [mutePicker, setMutePicker] = useState(false);
  const camera = useRef<CameraHandle>(null);
  const [themePreview, setThemePreview] = useState<ThemeId | null>(
    p.editTheme ? thread.theme : null,
  );
  const infoButton = useRef<HTMLButtonElement>(null);
  const themeWasOpen = useRef(false);
  useLayoutEffect(() => {
    if (themeWasOpen.current && themePreview === null) {
      infoButton.current?.focus({ preventScroll: true });
    }
    themeWasOpen.current = themePreview !== null;
  }, [themePreview]);
  const [quickPicker, setQuickPicker] = useState(false);
  const quickKeyboard = useRef<symbol | null>(null);
  const voice = useChatterVoicePlayer();
  const { recording, start, stop, discard, take } = useVoiceRecorder();
  const [photo, setPhoto] = useState<{ message: PhotoMsg; source: HTMLElement } | null>(null);
  const viewer = useRef<PhotoViewerHandle>(null);
  const mediaOpener = useRef<HTMLElement | null>(null);
  const mediaShown = photo !== null || sheet === 'camera' || sheet === 'gallery';
  useLayoutEffect(() => {
    if (mediaShown || !mediaOpener.current) return;
    const opener = mediaOpener.current;
    mediaOpener.current = null;
    if (opener.isConnected) opener.focus({ preventScroll: true });
  }, [mediaShown]);
  const log = useCallLog();
  const calls = useMemo(() => {
    const current = completedChatterCalls(log).filter((call) => call.chat === chat);
    return current.length ? current : NO_CALLS;
  }, [chat, log]);
  const scroll = useThreadScroll(thread.msgs, Boolean(p.typing), calls);
  const search = useConversationSearch(thread.msgs, scroll.ref);
  const vanishActive = p.vanish && thread.vanish;
  const dark = vanishActive && themePreview === null;
  const pull = useVanishPull(
    scroll.ref,
    p.vanish && !vanishActive && !sheet && !photo && search.query === null && themePreview === null,
    () => {
      phone.vibrate(12);
      act.setVanish(chat, true);
    },
  );
  const [focusId] = useState(
    () => p.alertFocusId ?? (p.focusNewest ? lastChatMsg(thread)?.id : undefined),
  );

  useEffect(() => {
    if (p.alertFocusId === undefined) return;
    scroll.ref.current
      ?.querySelector('[data-intent-highlight]')
      ?.scrollIntoView?.({ block: 'center' });
  }, [p.alertFocusId, scroll.ref]);
  const [freshAfter] = useState(() => Math.max(p.freshAfter, lastChatMsg(thread)?.id ?? 0));
  const timelineVersion = useMemo(() => [thread.msgs, calls], [thread.msgs, calls]);
  const onTimelineScroll = useTimelineLayout(
    scroll.ref,
    lastChatMsg(thread)?.id ?? 0,
    Boolean(p.typing),
    timeId,
    thread.seenId,
    timelineVersion,
  );
  const find = (id: number | undefined) =>
    thread.msgs.find((msg): msg is ChatMsg => msg.id === id && msg.type !== 'date');
  const reply = find(replyId);
  const picked = find(overlay?.id);
  const photoRemoved = photo !== null && !find(photo.message.id);
  const now = useNow().getTime();
  const appVisible = useAppVisible();
  const canReadVanish =
    appVisible && p.routeActive !== false && !sheet && !photo && !overlay && themePreview === null;
  const unreadVanish = (thread.vanishReadId ?? 0) + 1;
  const hasUnreadVanish = thread.msgs.some(
    (msg) => msg.type !== 'date' && msg.from === 'them' && msg.vanishing && msg.id >= unreadVanish,
  );
  const readVisibleVanish = useCallback(() => {
    if (!canReadVanish || !hasUnreadVanish || document.hidden || !phone.isActive('chatter')) return;
    const viewport = scroll.ref.current;
    if (!viewport) return;
    const { top, bottom } = viewport.getBoundingClientRect();
    const seen = thread.msgs.findLast((msg) => {
      if (msg.type === 'date' || msg.from === 'me' || !msg.vanishing || msg.id < unreadVanish)
        return false;
      const row = viewport.querySelector(`[data-msg-id="${msg.id}"] [data-msg-anchor]`);
      if (!row) return false;
      const bounds = row.getBoundingClientRect();
      if (bounds.top >= bottom || bounds.bottom <= top) return false;
      // The shell can cover an active app with a full-screen call.
      if (typeof document.elementFromPoint !== 'function') return true;
      const x = (bounds.left + bounds.right) / 2;
      const y = (Math.max(bounds.top, top) + Math.min(bounds.bottom, bottom)) / 2;
      return row.contains(document.elementFromPoint(x, y));
    });
    if (seen) act.readVanish(chat, seen.id);
  }, [act, canReadVanish, chat, hasUnreadVanish, phone, scroll.ref, thread.msgs, unreadVanish]);
  useLayoutEffect(readVisibleVanish, [readVisibleVanish]);
  // Unlocking or returning from the browser's background can leave layout unchanged.
  useInterval(readVisibleVanish, canReadVanish && hasUnreadVanish ? 250 : null);

  const lightStatus = photo !== null || sheet === 'camera' || dark;
  useEffect(() => {
    if (p.routeActive !== false) phone.setTone('chatter', lightStatus ? 'light' : 'dark');
  }, [p.routeActive, phone, lightStatus]);

  // Hold the tray under the keyboard during its 200 ms slide. If Back closes
  // the keyboard partway through, revealing the tray again has no layout jump.
  useEffect(() => {
    if (tray !== 'covering') return;
    const timer = window.setTimeout(() => setTray('closed'), 220);
    return () => window.clearTimeout(timer);
  }, [tray]);

  const cancelRec = useCallback(() => {
    phone.sound('error');
    voice.clearPreview();
    discard();
  }, [phone, voice, discard]);

  const dismissReaction = useCallback(() => {
    setOverlay(null);
    if (reactionKeyboard.current === null) return;
    reactionKeyboard.current = null;
    phone.closeKeyboard();
  }, [phone]);

  useLayoutEffect(() => {
    if (replyId !== undefined && !reply) setReplyId(undefined);
    if (overlay && !picked) dismissReaction();
    if (photoRemoved) setPhoto(null);
  }, [replyId, reply, overlay, picked, dismissReaction, photoRemoved]);

  const dismissQuickPicker = useCallback(() => {
    setQuickPicker(false);
    if (quickKeyboard.current === null) return;
    quickKeyboard.current = null;
    phone.closeKeyboard();
  }, [phone]);

  const back = useCallback(() => {
    if (photo) {
      viewer.current?.close();
      return true;
    }
    if (sheet === 'camera' || sheet === 'gallery') {
      if (sheet !== 'camera' || !camera.current?.retake()) setSheet(null);
      return true;
    }
    if (themePreview !== null) setThemePreview(null);
    else if (quickPicker) dismissQuickPicker();
    else if (mutePicker) setMutePicker(false);
    else if (sheet) setSheet(null);
    else if (overlay) dismissReaction();
    else if (tray !== 'closed') setTray('closed');
    else if (search.query !== null) search.close();
    else if (replyId !== undefined) setReplyId(undefined);
    else if (recording) cancelRec();
    else return false;
    return true;
  }, [
    photo,
    themePreview,
    quickPicker,
    dismissQuickPicker,
    mutePicker,
    sheet,
    overlay,
    dismissReaction,
    tray,
    search,
    replyId,
    recording,
    cancelRec,
  ]);
  useImperativeHandle(p.ref, () => ({ back }), [back]);

  const onTap = useCallback(
    (id: number) => {
      phone.sound('tap');
      setTimeId((current) => (current === id ? null : id));
    },
    [phone],
  );
  const onReactOverlay = useCallback((id: number, element: HTMLElement, mode: ReactionSurface) => {
    setOverlay({ id, element, mode });
  }, []);
  const onReply = useCallback(
    (id: number) => {
      setReplyId(id);
      dismissReaction();
      setTray('closed');
    },
    [dismissReaction],
  );
  const openPhoto = useCallback(
    (message: PhotoMsg, source: HTMLElement) => {
      mediaOpener.current = source;
      phone.closeKeyboard();
      phone.sound('open');
      setOverlay(null);
      setTray('closed');
      setPhoto({ message, source });
    },
    [phone],
  );

  const closePhoto = (action?: PhotoAction) => {
    setPhoto(null);
    if (!photo) return;
    const { message, source } = photo;
    if (action === 'react' && source.isConnected) {
      onReactOverlay(
        message.id,
        source.closest<HTMLElement>('[data-msg-anchor]') ?? source,
        'picker',
      );
    } else if (action === 'reply') {
      onReply(message.id);
    }
  };

  const clearReply = useCallback(() => setReplyId(undefined), []);
  const onQuote = useCallback(
    (id: number) => {
      const viewport = scroll.ref.current;
      const target = viewport?.querySelector<HTMLElement>(`[data-msg-id="${id}"]`);
      if (!viewport || !target) return;
      const view = viewport.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      const targetDelta =
        (box.top + box.height / 2 - view.top - view.height / 2) / localScale(viewport);
      viewport.scrollTo?.({
        top: viewport.scrollTop + targetDelta,
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
      setTimeId(id);
    },
    [scroll.ref],
  );

  const landReaction = useCallback((id: number) => {
    setFlight(null);
    setBounce(id);
  }, []);
  const chooseReaction = (emoji: string, source: HTMLElement) => {
    if (!overlay || !picked) return;
    const root = threadRef.current;
    if (root && picked.reacts.me !== emoji) {
      const scale = localScale(root);
      const from = phoneRect(source, root, scale);
      const to = phoneRect(overlay.element, root, scale);
      setBounce(undefined);
      setFlight({
        id: picked.id,
        emoji,
        x: from.left + from.width / 2,
        y: from.top + from.height / 2,
        toX: to.left + (picked.from === 'me' ? to.width - 19 : 19),
        toY: to.top + to.height + 3,
      });
    }
    act.react(chat, picked.id, emoji);
    dismissReaction();
  };
  const chooseAnyEmoji = (source: HTMLElement) => {
    const session = Symbol();
    reactionKeyboard.current = session;
    phone.openKeyboard({
      value: '',
      enter: 'done',
      mode: 'emoji',
      onChange(value) {
        if (reactionKeyboard.current !== session) return;
        const emoji = firstEmoji(value);
        if (emoji) chooseReaction(emoji, source);
      },
      onClose() {
        if (reactionKeyboard.current !== session) return;
        reactionKeyboard.current = null;
        setOverlay(null);
      },
    });
  };

  const onFocus = useCallback(() => {
    setTray((t) => (t === 'open' ? 'covering' : t));
    setOverlay(null);
  }, []);
  const onKeyboardClose = useCallback(() => {
    setTray((t) => (t === 'covering' ? 'open' : t));
  }, []);
  const toggleTray = useCallback(() => {
    phone.sound('tap');
    // Decide from the tray that was visible when Effects was tapped. Closing
    // the keyboard can synchronously call onKeyboardClose while it is covering.
    setTray((t) => (t === 'open' ? 'closed' : 'open'));
    phone.closeKeyboard();
  }, [phone]);
  const openSheet = useCallback(
    (s: Sheet, opener?: HTMLButtonElement) => {
      if (opener && !mediaOpener.current) {
        mediaOpener.current = opener;
      }
      phone.closeKeyboard();
      phone.sound('tap');
      setOverlay(null);
      setSheet(s);
      if (s !== 'info') setTray('closed');
    },
    [phone],
  );
  const openInfo = useCallback(() => openSheet('info'), [openSheet]);
  const closeSheet = () => {
    phone.sound('nav');
    setMutePicker(false);
    setSheet(null);
  };

  const startRec = useCallback(() => {
    phone.closeKeyboard();
    phone.sound('pop');
    phone.vibrate(30);
    voice.pause();
    voice.clearPreview();
    start();
    setTray('closed');
  }, [phone, voice, start]);
  const sendRec = () => {
    const secs = take();
    voice.clearPreview();
    if (secs !== null) {
      act.sendVoice(chat, secs, replyId);
      clearReply();
    }
  };
  const call = useCallback(
    (video: boolean) => {
      stop();
      voice.pause();
      act.call(chat, video);
    },
    [act, chat, stop, voice],
  );

  const callBack = useCallback((entry: ChatterCall) => call(entry.video), [call]);

  const sendPhotos = (indices: readonly number[]) => {
    setSheet(null);
    indices.forEach((index, position) => {
      act.sendPhoto(chat, index, position === 0 ? replyId : undefined);
    });
    clearReply();
  };
  const onTray = useCallback(
    (kind: TrayKind) => {
      setTray('closed');
      act.trayEffect(chat, kind, replyId);
      clearReply();
    },
    [act, chat, replyId, clearReply],
  );

  const selectQuick = (emoji: string) => {
    act.setQuick(chat, emoji);
    dismissQuickPicker();
  };

  const chooseEmoji = () => {
    const session = Symbol();
    quickKeyboard.current = session;
    phone.openKeyboard({
      value: '',
      enter: 'done',
      mode: 'emoji',
      onChange(value) {
        if (quickKeyboard.current !== session) return;
        const emoji = firstEmoji(value);
        if (emoji) selectQuick(emoji);
        else if (value) phone.setKbValue('');
      },
      onClose() {
        if (quickKeyboard.current === session) quickKeyboard.current = null;
      },
    });
  };

  return (
    <div
      ref={threadRef}
      className={styles.thread}
      data-vanish={dark || undefined}
      data-theme-preview={themePreview !== null || undefined}
      style={dark ? VANISH_VARS : THEME_VARS[themePreview ?? thread.theme]}
    >
      <ScreenStack
        screen={sheet === 'info' ? 'info' : 'chat'}
        retain="chat"
        screenKey={(screen) => screen}
        motion={(_, to) => (to === 'info' ? 'push' : 'pop')}
        blocked={mediaShown || mutePicker || themePreview !== null || quickPicker}
      >
        {(screen) =>
          screen === 'info' ? (
            <ConversationInfo
              chat={chat}
              theme={thread.theme}
              quick={thread.quick}
              muted={p.muted}
              onMute={() => setMutePicker(true)}
              onCall={call}
              vanish={vanishActive}
              onVanish={
                p.vanish
                  ? () => {
                      act.setVanish(chat, !vanishActive);
                      setSheet(null);
                    }
                  : undefined
              }
              active={p.active}
              sb={p.sb}
              onTheme={() => {
                setSheet(null);
                setThemePreview(thread.theme);
              }}
              onQuick={() => setQuickPicker(true)}
              onSearch={() => {
                setSheet(null);
                dismissReaction();
                setTimeId(null);
                setTray('closed');
                search.start();
              }}
              onClose={closeSheet}
            />
          ) : (
            <>
              {search.query === null ? (
                <ThreadHeader
                  chat={chat}
                  sb={p.sb}
                  active={p.active}
                  onInfo={openInfo}
                  infoButton={infoButton}
                  onCall={call}
                  onBack={() => {
                    if (!back()) act.goBack();
                  }}
                />
              ) : (
                <ThreadSearch
                  sb={p.sb}
                  query={search.query}
                  count={search.count}
                  selected={search.selected}
                  onFocus={() => search.focus()}
                  onPrevious={() => search.move(-1)}
                  onNext={() => search.move(1)}
                  onClose={search.close}
                />
              )}
              {dark && (
                <div className={styles.vanishNotice} role="status">
                  <Icon name="timer" size={20} />
                  <span>
                    <strong>Vanish mode</strong>Seen messages disappear when you leave this chat.
                  </span>
                </div>
              )}
              <div className={styles.messages}>
                <div
                  ref={scroll.ref}
                  className={styles.scroll}
                  onScroll={() => {
                    onTimelineScroll();
                    scroll.onScroll();
                    pull.onScroll();
                    readVisibleVanish();
                    // The reversed history can scroll as WebKit fits the emoji keyboard.
                    // Its scrim still dismisses on deliberate touch, wheel, or click.
                    if (overlay && reactionKeyboard.current === null) dismissReaction();
                  }}
                  onTouchStart={scroll.cancelJump}
                  onWheel={scroll.cancelJump}
                  data-testid="thread"
                  data-vanish-pull={pull.available || undefined}
                  {...pull.bind}
                >
                  <div className={styles.history}>
                    <MessageList
                      thread={thread}
                      chat={chat}
                      now={now}
                      calls={calls}
                      onCallBack={callBack}
                      freshAfter={freshAfter}
                      focusId={focusId}
                      timeId={timeId}
                      bouncingId={bounce}
                      flyingId={flight?.id}
                      typing={p.typing}
                      voice={voice}
                      searchQuery={search.query ?? ''}
                      searchId={search.currentId}
                      onTap={onTap}
                      onReactOverlay={onReactOverlay}
                      onReply={onReply}
                      onQuote={onQuote}
                      onPhoto={openPhoto}
                    />
                    {pull.available && <div className={styles.vanishTrack} aria-hidden="true" />}
                  </div>
                </div>
                {pull.progress > 0 && (
                  <div
                    className={styles.vanishRing}
                    style={{ '--vanish-progress': `${pull.progress}turn` } as CSSProperties}
                  >
                    <Icon name="timer" size={24} />
                  </div>
                )}
                {scroll.hasNewMessage && (
                  <button type="button" className={styles.newMessage} onClick={scroll.jump}>
                    <Icon name="arrow_downward" size={18} />
                    New message
                  </button>
                )}
              </div>
              <Composer
                chat={chat}
                quick={thread.quick}
                tray={tray === 'open'}
                recording={recording}
                voice={voice}
                reply={reply}
                onClearReply={clearReply}
                onFocus={onFocus}
                onKeyboardClose={onKeyboardClose}
                onToggleTray={toggleTray}
                onSheet={openSheet}
                onStartRec={startRec}
                onStopRec={stop}
                onCancelRec={cancelRec}
                onSendRec={sendRec}
              />
              {tray !== 'closed' && <EffectsTray onPick={onTray} covering={tray === 'covering'} />}
            </>
          )
        }
      </ScreenStack>
      {overlay && picked && (
        <ReactionOverlay
          anchor={overlay}
          message={picked}
          voice={voice}
          host={threadRef}
          scroller={scroll.ref}
          onDismiss={dismissReaction}
          onChoose={chooseReaction}
          onMore={chooseAnyEmoji}
          onReply={() => onReply(picked.id)}
          onCopy={() => {
            phone.toast('Copy is unavailable on this phone');
            dismissReaction();
          }}
        />
      )}
      {flight && <ReactionFlight flight={flight} onLand={landReaction} />}
      {photo && (
        <PhotoViewer
          ref={viewer}
          photo={photo.message}
          source={photo.source}
          chat={chat}
          sb={p.sb}
          onClose={closePhoto}
        />
      )}
      {themePreview !== null && (
        <ThemePicker
          selected={themePreview}
          onPreview={setThemePreview}
          onSelect={() => {
            act.setTheme(chat, themePreview);
            setThemePreview(null);
          }}
          onClose={() => setThemePreview(null)}
        />
      )}
      {quickPicker && (
        <QuickPicker
          current={thread.quick}
          onPick={selectQuick}
          onMore={chooseEmoji}
          onClose={dismissQuickPicker}
        />
      )}
      {sheet === 'info' && mutePicker && (
        <MuteSheet chat={chat} onClose={() => setMutePicker(false)} />
      )}
      {sheet === 'gallery' && <GallerySheet onSend={sendPhotos} onClose={closeSheet} />}
      {sheet === 'camera' && (
        <CameraSheet
          ref={camera}
          sb={p.sb}
          chat={chat}
          cam={p.cam}
          onSend={(i) => sendPhotos([i])}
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
  active: boolean;
  onInfo(): void;
  infoButton: Ref<HTMLButtonElement>;
  onBack(): void;
  onCall(video: boolean): void;
}

const ThreadHeader = memo(function ThreadHeader({
  chat,
  sb,
  active,
  onInfo,
  infoButton,
  onBack,
  onCall,
}: HeaderProps) {
  const p = PEOPLE[chat];
  const status = chatStatus(chat, active);
  return (
    <div className={styles.head} style={{ paddingTop: sb }}>
      <div className={styles.headBar}>
        <button type="button" className={styles.headBtn} onClick={onBack} aria-label="Back">
          <Icon name="arrow_back" size={26} />
        </button>
        <button type="button" className={styles.who} onClick={onInfo}>
          <ChatAvatar id={chat} size={42}>
            {active && p.online && <span className={styles.headOnline} />}
          </ChatAvatar>
          <span className={styles.whoText}>
            <span className={styles.name}>{p.name}</span>
            {status && <span className={styles.status}>{status}</span>}
          </span>
        </button>
        <button
          type="button"
          className={styles.headBtn}
          onClick={() => onCall(false)}
          aria-label="Call"
        >
          <Icon name="call" size={26} fill />
        </button>
        <button
          type="button"
          className={styles.headBtn}
          onClick={() => onCall(true)}
          aria-label="Video"
        >
          <Icon name="videocam" size={26} fill />
        </button>
        <button
          ref={infoButton}
          type="button"
          className={styles.headBtn}
          onClick={onInfo}
          aria-label="Info"
        >
          <Icon name="info" size={26} fill />
        </button>
      </div>
    </div>
  );
});
