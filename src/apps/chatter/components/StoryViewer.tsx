import { useRef, useState } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE } from '../data/people';
import { STORIES, type StoryOwner } from '../data/stories';
import {
  HEARTS_PER_LIKE,
  MAX_HEARTS,
  heartBurst,
  nextStory,
  prevStory,
  type Heart,
  type StoryPos,
} from '../stories';
import { useChatterActions } from '../context';
import { useLightStatusBar } from '../hooks';
import { Avatar } from './Avatar';
import styles from './Story.module.css';

interface Props {
  /** Whose stories to start with (the viewer then carries on to the next person). */
  owner: StoryOwner;
  sb: number;
}

/**
 * Full-screen stories. Each card's progress bar is a CSS animation (paused
 * with the app); its animationend moves to the next card.
 */
export function StoryViewer({ owner, sb }: Props) {
  useLightStatusBar();
  const phone = usePhone();
  const act = useChatterActions();
  const [pos, setPos] = useState<StoryPos>({ owner, idx: 0 });
  /** Bumped on every move, to restart the progress animation. */
  const [run, setRun] = useState(0);
  /** Replying stops the clock (as in the prototype, it stays stopped). */
  const [paused, setPaused] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [draft, setDraft] = useState('');
  // Read by the reply keyboard's callbacks, which outlive a render.
  const latest = useRef({ pos, draft: '', heartId: 0 });

  const go = (next: StoryPos) => {
    latest.current.pos = next;
    setPos(next);
    setRun((r) => r + 1);
  };
  const next = () => {
    const n = nextStory(latest.current.pos);
    if (!n) return act.closeStory();
    if (n.owner !== latest.current.pos.owner) act.markSeen(n.owner);
    go(n);
  };
  const prev = () => go(prevStory(latest.current.pos));

  const like = () => {
    phone.sound('pop');
    phone.vibrate(15);
    const burst = heartBurst(latest.current.heartId);
    latest.current.heartId += HEARTS_PER_LIKE;
    setHearts((h) => [...h, ...burst].slice(-MAX_HEARTS));
  };
  const send = () => act.sendStoryReply(latest.current.pos.owner, latest.current.draft);
  const reply = () => {
    setPaused(true);
    phone.openKeyboard({
      value: latest.current.draft,
      enter: 'send',
      onChange: (v) => {
        latest.current.draft = v;
        setDraft(v);
      },
      onSubmit: () => {
        send();
        return '';
      },
    });
  };

  const cards = STORIES[pos.owner];
  const card = cards[pos.idx] ?? cards[0]!;
  const fillCls = (i: number) => (i < pos.idx ? `${styles.fill} ${styles.fillDone}` : styles.fill);

  return (
    <div
      className={styles.story}
      style={{ background: card.bg, paddingTop: sb }}
      data-testid="story"
    >
      <div className={styles.bars}>
        {cards.map((_, i) => (
          <div key={i} className={styles.track}>
            {i === pos.idx ? (
              <div
                key={run}
                className={`${styles.fill} ${styles.fillRun}${paused ? ` ${styles.paused}` : ''}`}
                onAnimationEnd={next}
                data-testid="story-progress"
              />
            ) : (
              <div className={fillCls(i)} />
            )}
          </div>
        ))}
      </div>
      <div className={styles.top}>
        <Avatar id={pos.owner} size={38} className={styles.av} />
        <div className={styles.name}>
          {pos.owner === 'me' ? 'Your story' : PEOPLE[pos.owner].name}
        </div>
        <div className={styles.time}>{card.time}</div>
        <div className={styles.grow} />
        <div className={styles.close} onClick={act.closeStory} aria-label="Close story">
          <Icon name="close" size={28} />
        </div>
      </div>
      <div className={styles.stage}>
        <div className={styles.emoji}>{card.e}</div>
        <div className={styles.caption}>{card.t}</div>
        <div className={styles.prev} onClick={prev} aria-label="Previous" />
        <div className={styles.next} onClick={next} aria-label="Next" />
        {hearts.map((h) => (
          <div key={h.id} className={styles.heart} style={{ left: `${h.x}%` }}>
            {h.e}
          </div>
        ))}
      </div>
      <div className={styles.foot}>
        <div className={styles.reply} onClick={reply}>
          {draft || 'Send message…'}
        </div>
        <div className={styles.footBtn} onClick={like} aria-label="Like">
          <Icon name="favorite" size={32} fill />
        </div>
        <div className={styles.footBtn} onClick={send} aria-label="Send">
          <Icon name="send" size={30} fill />
        </div>
      </div>
    </div>
  );
}
