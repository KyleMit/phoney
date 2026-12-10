import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { RichAction } from '@/shell/phone/types';
import { QUICK_SENDS } from '../data/replies';
import styles from './Composer.module.css';

interface Props {
  /** "Message #general" */
  placeholder: string;
  /** Bring the keyboard up just after the channel opens ("New message to…"). */
  autoFocus: boolean;
  onSend(text: string): void;
  onSendRich(action: RichAction): void;
  onAttach(): void;
  /** The keyboard came up (the channel scrolls to the newest message). */
  onFocus(): void;
}

/**
 * The draft lives here, so typing only re-renders the composer, never the
 * channel's messages.
 */
export const Composer = memo(function Composer(p: Props) {
  const { autoFocus, onSend, onSendRich, onFocus } = p;
  const phone = usePhone();
  const [draft, setDraftState] = useState('');
  const [focus, setFocus] = useState(false);
  const draftRef = useRef('');
  const focusRef = useRef(false);
  const fieldRef = useRef<HTMLButtonElement>(null);
  const autofocusUsed = useRef(false);

  const setDraft = useCallback((v: string) => {
    draftRef.current = v;
    setDraftState(v);
  }, []);

  const send = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      onSend(text);
      setDraft('');
      phone.setKbValue('');
    },
    [phone, onSend, setDraft],
  );

  const focusField = useCallback(() => {
    // Open first: replacing another field's keyboard fires that field's onClose.
    phone.openKeyboard({
      value: draftRef.current,
      enter: 'send',
      onChange: setDraft,
      onRich: onSendRich,
      onSubmit: (v) => {
        send(v);
        return '';
      },
      onClose: () => {
        focusRef.current = false;
        setFocus(false);
      },
    });
    focusRef.current = true;
    setFocus(true);
    onFocus();
  }, [phone, setDraft, send, onFocus, onSendRich]);

  // "New message to…" opens the channel, then the keyboard (unless Crew was left meanwhile).
  useEffect(() => {
    if (!autoFocus || autofocusUsed.current) return;
    const t = setTimeout(() => {
      if (phone.isActive('crew')) {
        autofocusUsed.current = true;
        focusField();
      }
    }, 80);
    return () => clearTimeout(t);
  }, [autoFocus, phone, focusField]);

  // Leaving the channel takes its keyboard down with it.
  useEffect(
    () => () => {
      if (focusRef.current) phone.closeKeyboard();
    },
    [phone],
  );

  // A long draft keeps its last line (and the caret) in view.
  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [draft]);

  const ready = draft.trim() !== '';
  return (
    <div className={styles.composer}>
      {!focus && (
        <div className={styles.quick}>
          {QUICK_SENDS.map((emoji) => (
            <button
              type="button"
              key={emoji}
              onClick={() => onSend(emoji)}
              aria-label={`Send ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      <div className={styles.row}>
        <button
          type="button"
          className={styles.attach}
          onClick={p.onAttach}
          aria-label="Add to message"
        >
          <Icon name="add_circle" size={32} />
        </button>
        <button
          type="button"
          ref={fieldRef}
          className={draft ? `${styles.field} ${styles.fieldOn}` : styles.field}
          onClick={focusField}
          aria-label={draft ? `${p.placeholder}: ${draft}` : p.placeholder}
          data-testid="crew-composer"
        >
          {draft || (focus ? '' : p.placeholder)}
          {focus && <span className={styles.caret} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className={ready ? `${styles.send} ${styles.sendOn}` : styles.send}
          onClick={() => send(draft)}
          aria-label="Send"
          disabled={!ready}
        >
          <Icon name="send" size={26} fill />
        </button>
      </div>
    </div>
  );
});
