import { memo, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardMode } from '@/shell/phone/types';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { useInterval } from '@/lib/timers';
import { fmtDuration } from '@/lib/time';
import type { ChatId } from '../data/people';
import type { ChatMsg } from '../model';
import { messageAuthor, quotedText } from '../timeline';
import { MAX_RECORDING_SECS } from '../data/media';
import { TRAY, type TrayKind } from '../data/effects';
import { useChatterActions } from '../context';
import styles from './Composer.module.css';

export type Sheet = 'info' | 'gallery' | 'camera';

interface Props {
  chat: ChatId;
  quick: string;
  tray: boolean;
  /** Recording start time (ms), or null. */
  rec: number | null;
  reply?: ChatMsg;
  onClearReply(): void;
  /** The field took focus: close the tray / picker and scroll down. */
  onFocus(): void;
  onKeyboardClose(): void;
  onToggleTray(): void;
  onSheet(s: Sheet): void;
  onStartRec(): void;
  onCancelRec(): void;
  onSendRec(): void;
}

/**
 * The message bar. Owns the draft, so typing only re-renders this component
 * (never the conversation above it).
 */
export const Composer = memo(function Composer(p: Props) {
  const phone = usePhone();
  const act = useChatterActions();
  const [draft, setDraftState] = useState(() => act.getDraft(p.chat));
  const [focus, setFocus] = useState(false);
  const [iconsOpen, setIconsOpen] = useState(false);
  // The keyboard is opened with the current draft from event handlers.
  const draftRef = useRef(draft);
  // The shell keyboard can stay open while a swipe selects another reply.
  const replyRef = useRef(p.reply?.id);
  const clearReplyRef = useRef(p.onClearReply);
  useLayoutEffect(() => {
    replyRef.current = p.reply?.id;
    clearReplyRef.current = p.onClearReply;
  }, [p.reply?.id, p.onClearReply]);
  const setDraft = (v: string) => {
    draftRef.current = v;
    setDraftState(v);
    act.setDraft(p.chat, v);
  };

  const sendDraft = (value: string) => {
    act.sendText(p.chat, value, replyRef.current);
    clearReplyRef.current();
    setDraft('');
    setIconsOpen(false);
  };

  const openKb = (mode: KeyboardMode) => {
    phone.openKeyboard({
      value: draftRef.current,
      enter: 'send',
      mode,
      onChange: setDraft,
      onSubmit: (v) => {
        if (!v.trim()) return v;
        sendDraft(v);
        return '';
      },
      onRich: (a) => {
        act.sendRich(p.chat, a, replyRef.current);
        clearReplyRef.current();
      },
      onClose: () => {
        setFocus(false);
        p.onKeyboardClose();
      },
    });
    // After openKeyboard: re-opening fires the previous onClose first.
    setFocus(true);
    p.onFocus();
  };

  const send = () => {
    if (draft.trim()) {
      sendDraft(draft);
      phone.setKbValue('');
    } else {
      act.sendQuick(p.chat, p.quick, replyRef.current);
      clearReplyRef.current();
    }
  };

  const expandIcons = () => {
    phone.sound('tap');
    setIconsOpen(true);
  };

  const collapsed = !!draft && !iconsOpen;
  const hasDraft = !!draft.trim();

  return (
    <>
      {p.reply && (
        <div className={styles.replyBar}>
          <Icon name="reply" size={22} />
          <div className={styles.replyBody}>
            <strong>Replying to {messageAuthor(p.reply, p.chat)}</strong>
            <div>{quotedText(p.reply)}</div>
          </div>
          <button type="button" aria-label="Cancel reply" onClick={p.onClearReply}>
            <Icon name="close" size={22} />
          </button>
        </div>
      )}
      <div className={styles.composer} data-testid="composer">
        {p.rec !== null ? (
          <RecordingBar start={p.rec} onCancel={p.onCancelRec} onSend={p.onSendRec} />
        ) : (
          <>
            {collapsed ? (
              <div className={styles.tool} onClick={expandIcons} aria-label="More">
                <Icon name="chevron_right" size={30} />
              </div>
            ) : (
              <>
                <div className={styles.tool} onClick={p.onToggleTray} aria-label="Effects">
                  <Icon
                    name="add_circle"
                    size={30}
                    fill
                    className={
                      p.tray ? `${styles.trayIcon} ${styles.trayIconOpen}` : styles.trayIcon
                    }
                  />
                </div>
                <div
                  className={styles.tool}
                  onClick={() => p.onSheet('camera')}
                  aria-label="Camera"
                >
                  <Icon name="photo_camera" size={28} fill />
                </div>
                <div
                  className={styles.tool}
                  onClick={() => p.onSheet('gallery')}
                  aria-label="Gallery"
                >
                  <Icon name="image" size={28} fill />
                </div>
                <div className={styles.tool} onClick={p.onStartRec} aria-label="Record">
                  <Icon name="mic" size={28} fill />
                </div>
              </>
            )}
            <div className={styles.field}>
              <div
                className={styles.fieldText}
                onClick={() => openKb('abc')}
                data-testid="composer-field"
              >
                <span className={draft ? styles.draft : styles.placeholder}>
                  {draft || (focus ? '' : 'Message')}
                </span>
                {focus && <span className={styles.caret} />}
              </div>
              <div className={styles.emojiBtn} onClick={() => openKb('emoji')} aria-label="Emoji">
                <Icon name="mood" size={28} fill />
              </div>
            </div>
            <div
              className={styles.send}
              onClick={send}
              aria-label={hasDraft ? 'Send' : 'Quick reaction'}
            >
              {hasDraft ? (
                <Icon name="send" size={30} fill />
              ) : (
                <span className={styles.quick}>{p.quick}</span>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
});

interface RecProps {
  start: number;
  onCancel(): void;
  onSend(): void;
}

/** "● Recording 0:07" — sends itself at 30 s. Ticks only while the app is visible. */
function RecordingBar({ start, onCancel, onSend }: RecProps) {
  const visible = useAppVisible();
  const [secs, setSecs] = useState(0);
  useInterval(
    () => {
      const s = Math.floor((Date.now() - start) / 1000);
      if (s >= MAX_RECORDING_SECS) onSend();
      else setSecs(s);
    },
    visible ? 400 : null,
  );
  return (
    <>
      <div className={styles.recDelete} onClick={onCancel} aria-label="Delete recording">
        <Icon name="delete" size={27} fill />
      </div>
      <div className={styles.recPill}>
        <span className={styles.recDot} />
        <span>Recording</span>
        <div className={styles.grow} />
        <span>{fmtDuration(secs)}</span>
      </div>
      <div className={styles.recSend} onClick={onSend} aria-label="Send recording">
        <Icon name="send" size={30} fill />
      </div>
    </>
  );
}

/** The ⊕ tray: balloons, confetti, dice, hug. */
export const EffectsTray = memo(function EffectsTray({
  covering,
  onPick,
}: {
  covering: boolean;
  onPick(k: TrayKind): void;
}) {
  return (
    <div className={styles.tray} inert={covering} data-testid="effects-tray">
      {TRAY.map((t) => (
        <button
          key={t.kind}
          type="button"
          className={styles.trayItem}
          onClick={() => onPick(t.kind)}
        >
          <span className={styles.trayEmoji} aria-hidden="true">
            {t.e}
          </span>
          <span className={styles.trayLabel}>{t.label}</span>
        </button>
      ))}
    </div>
  );
});
