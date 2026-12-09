import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { mention } from '../comments';
import { useActions } from '../context';
import type { Comment } from '../types';
import shared from '../Hubbub.module.css';
import styles from './Composer.module.css';

export interface ComposerHandle {
  /** Starts a reply to `c`: "@name " in the box and the keyboard up. */
  reply(c: Comment): void;
}

interface Props {
  postId: number;
  ref?: Ref<ComposerHandle>;
}

/**
 * The comment box under a post. It owns the draft, so typing re-renders only
 * this box, never the comments above it.
 */
export const Composer = memo(function Composer({ postId, ref }: Props) {
  const phone = usePhone();
  const actions = useActions();
  const [draft, setDraftState] = useState('');
  const [replyTo, setReplyToState] = useState<number | null>(null);
  const [focus, setFocus] = useState(false);
  // Mirrors for the keyboard callbacks, which outlive the render that made them.
  const live = useRef({ draft: '', replyTo: null as number | null, focus: false });

  const setDraft = useCallback((v: string) => {
    live.current.draft = v;
    setDraftState(v);
  }, []);
  const setReplyTo = (id: number | null) => {
    live.current.replyTo = id;
    setReplyToState(id);
  };
  const setFocused = (f: boolean) => {
    live.current.focus = f;
    setFocus(f);
  };

  const send = () => {
    const text = live.current.draft.trim();
    if (!text) return;
    phone.sound('pop');
    phone.setKbValue('');
    phone.closeKeyboard();
    setFocused(false);
    const parent = live.current.replyTo;
    setDraft('');
    setReplyTo(null);
    actions.postComment(postId, text, parent);
  };

  const open = () => {
    // Open first: replacing another field's keyboard fires that field's onClose.
    phone.openKeyboard({
      value: live.current.draft,
      enter: 'send',
      onChange: setDraft,
      onSubmit: () => {
        send();
        return '';
      },
      onClose: () => setFocused(false),
    });
    setFocused(true);
  };

  useImperativeHandle(ref, () => ({
    reply(c) {
      phone.sound('tap');
      setReplyTo(c.id);
      setDraft(mention(c.user));
      open();
    },
  }));

  // Leaving the post takes its keyboard down with it.
  useEffect(
    () => () => {
      if (live.current.focus) phone.closeKeyboard();
    },
    [phone],
  );

  const placeholder = focus ? '' : replyTo !== null ? 'Reply…' : 'Join the conversation';

  return (
    <div className={styles.composer}>
      <div className={styles.field} onClick={open} data-testid="hb-composer">
        {!draft && <Icon name="add" size={26} className={styles.plus} />}
        <div className={draft ? `${styles.draft} ${styles.draftOn}` : styles.draft}>
          {draft || placeholder}
          {focus && <span className={shared.caret} />}
        </div>
        {draft.trim() !== '' && (
          <div
            className={styles.post}
            onClick={(e) => {
              e.stopPropagation();
              send();
            }}
          >
            Post
          </div>
        )}
      </div>
    </div>
  );
});
