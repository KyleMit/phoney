import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardOptions } from '@/shell/phone/types';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { COMMUNITIES, COMMUNITY_IDS, type CommunityId } from '../data/communities';
import { SCENES } from '../data/posts';
import { useActions } from '../context';
import shared from '../Hubbub.module.css';
import styles from './CreatePost.module.css';

type Field = 'title' | 'body';

const TITLE_MAX = 90;
const BODY_MAX = 300;
/** The title keyboard comes up just after the screen does. */
const FOCUS_DELAY_MS = 50;

/** Create post: community picker, title, body text and a picture. */
export const CreatePost = memo(function CreatePost(p: { sb: number; initialComm: CommunityId }) {
  const phone = usePhone();
  const actions = useActions();
  const [comm, setComm] = useState(p.initialComm);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scene, setScene] = useState<number | null>(null);
  const [focus, setFocusState] = useState<Field | null>(null);
  // Mirrors for the keyboard callbacks, which outlive the render that made them.
  const live = useRef({ title: '', body: '', focus: null as Field | null });

  const setFocus = useCallback((f: Field | null) => {
    live.current.focus = f;
    setFocusState(f);
  }, []);
  /** A field's onClose only clears the focus if that field still has it. */
  const blur = useCallback(
    (f: Field) => () => {
      if (live.current.focus === f) setFocus(null);
    },
    [setFocus],
  );
  const onTitle = useCallback((v: string) => {
    live.current.title = v;
    setTitle(v);
  }, []);
  const onBody = useCallback((v: string) => {
    live.current.body = v;
    setBody(v);
  }, []);

  const focusBody = useCallback(
    (mode?: KeyboardOptions['mode']) => {
      // Open first: replacing another field's keyboard fires that field's onClose.
      phone.openKeyboard({
        value: live.current.body,
        mode,
        max: BODY_MAX,
        onChange: onBody,
        onSubmit: (v) => v + '\n',
        onClose: blur('body'),
      });
      setFocus('body');
    },
    [phone, onBody, blur, setFocus],
  );

  const focusTitle = useCallback(() => {
    phone.openKeyboard({
      value: live.current.title,
      enter: 'next',
      max: TITLE_MAX,
      onChange: onTitle,
      onSubmit: (v) => {
        focusBody();
        return v;
      },
      onClose: blur('title'),
    });
    setFocus('title');
  }, [phone, onTitle, focusBody, blur, setFocus]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (phone.isActive('hubbub')) focusTitle();
    }, FOCUS_DELAY_MS);
    return () => clearTimeout(t);
  }, [phone, focusTitle]);

  // Leaving the screen takes its keyboard down with it.
  useEffect(
    () => () => {
      if (live.current.focus) phone.closeKeyboard();
    },
    [phone],
  );

  const submit = () => {
    if (!title.trim()) {
      phone.sound('error');
      phone.toast('Add a title first ✏️');
      focusTitle();
      return;
    }
    actions.submitPost({ c: comm, title, body, scene });
  };

  const cycleComm = () => {
    phone.sound('tap');
    setComm((c) => COMMUNITY_IDS[(COMMUNITY_IDS.indexOf(c) + 1) % COMMUNITY_IDS.length]!);
  };
  const nextScene = () => {
    phone.sound('pop');
    setScene((s) => (s === null ? 0 : (s + 1) % SCENES.length));
  };
  const removeScene = () => {
    phone.sound('tap');
    setScene(null);
  };

  const cc = COMMUNITIES[comm];
  const pic = scene === null ? undefined : SCENES[scene];
  const ready = title.trim() !== '';

  return (
    <>
      <div className={styles.head} style={{ paddingTop: p.sb }}>
        <div className={styles.bar}>
          <div className={shared.btn} onClick={actions.goBack} aria-label="Close">
            <Icon name="close" size={28} />
          </div>
          <div className={styles.spacer} />
          <div
            className={ready ? `${styles.postBtn} ${styles.ready}` : styles.postBtn}
            onClick={submit}
          >
            Post
          </div>
        </div>
      </div>
      <div className={styles.scroll} data-testid="hb-create">
        <div className={styles.commPick} onClick={cycleComm} data-testid="hb-create-comm">
          <div className={styles.commIcon} style={{ background: cc.bg }}>
            {cc.icon}
          </div>
          <span>h/{cc.name}</span>
          <Icon name="expand_more" size={20} />
        </div>
        <div
          className={title ? `${styles.title} ${styles.filled}` : styles.title}
          onClick={focusTitle}
          data-testid="hb-create-title"
        >
          {title || (focus === 'title' ? '' : 'Title')}
          {focus === 'title' && <span className={`${shared.caret} ${shared.caretTitle}`} />}
        </div>
        <div
          className={body ? `${styles.body} ${styles.filled}` : styles.body}
          onClick={() => focusBody()}
          data-testid="hb-create-body"
        >
          {body || (focus === 'body' ? '' : 'body text (optional)')}
          {focus === 'body' && <span className={shared.caret} />}
        </div>
        {pic && (
          <div className={styles.scene} style={{ background: pic.bg }}>
            <span className={styles.sceneE}>{pic.e}</span>
            <div className={styles.sceneX} onClick={removeScene} aria-label="Remove picture">
              <Icon name="close" size={20} />
            </div>
          </div>
        )}
        <div className={styles.tools}>
          <div className={styles.tool} onClick={nextScene}>
            <Icon name="image" size={22} />
            {pic ? 'Change picture' : 'Add picture'}
          </div>
          <div className={styles.tool} onClick={() => focusBody('emoji')}>
            <Icon name="add_reaction" size={22} />
            Emoji
          </div>
        </div>
      </div>
    </>
  );
});
