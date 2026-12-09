import { memo } from 'react';
import { AVATARS } from '../data/comments';
import { COMMUNITIES } from '../data/communities';
import { INBOX } from '../data/inbox';
import { ME } from '../data/profile';
import type { FlagMap } from '../activity';
import { useActions } from '../context';
import { fmtK } from '../format';
import { profileStats } from '../feed';
import type { Post } from '../types';
import styles from './Tabs.module.css';

/** The Inbox tab: unread items are tinted and bold until opened. */
export const InboxTab = memo(function InboxTab({ sb, read }: { sb: number; read: FlagMap }) {
  const actions = useActions();
  return (
    <>
      <div className={styles.inboxHead} style={{ paddingTop: sb }}>
        <div className={styles.inboxTitle}>Inbox</div>
      </div>
      <div className={styles.scroll} data-testid="hb-inbox">
        {INBOX.map((n) => (
          <div
            key={n.id}
            className={read[n.id] ? `${styles.item} ${styles.read}` : styles.item}
            onClick={() => actions.openInbox(n)}
          >
            <div className={styles.itemIcon}>{n.icon}</div>
            <div className={styles.itemInfo}>
              <div className={styles.itemTitle}>{n.title}</div>
              <div className={styles.itemText}>{n.text}</div>
            </div>
            <div className={styles.itemTime}>{n.time}</div>
          </div>
        ))}
      </div>
    </>
  );
});

const me = AVATARS[ME.av]!;

/** The You tab: my profile, stats and my posts. */
export const YouTab = memo(function YouTab(p: {
  sb: number;
  myPosts: readonly Post[];
  myComments: number;
}) {
  const actions = useActions();
  const stats = profileStats(p.myPosts.length, p.myComments);
  const rows = [
    { v: fmtK(stats.karma), l: 'Karma' },
    { v: String(stats.contributions), l: 'Contributions' },
    { v: ME.age, l: 'Account age' },
  ];
  return (
    <div className={styles.scroll} data-testid="hb-you">
      <div className={styles.banner} style={{ height: p.sb + 80 }} />
      <div className={styles.profile}>
        <div className={styles.avatar} style={{ background: me.bg }}>
          {me.emoji}
        </div>
        <div className={styles.name}>{ME.user}</div>
        <div className={styles.cake}>{ME.cakeDay}</div>
        <div className={styles.stats}>
          {rows.map((s) => (
            <div key={s.l}>
              <div className={styles.statV}>{s.v}</div>
              <div className={styles.statL}>{s.l}</div>
            </div>
          ))}
        </div>
        <div className={styles.edit} onClick={actions.editProfile}>
          Edit profile
        </div>
      </div>
      <div className={styles.section}>Your posts</div>
      {p.myPosts.map((m) => (
        <div key={m.id} className={styles.mine} onClick={() => actions.openPost(m.id)}>
          <div className={styles.minePic} style={{ background: m.bg }}>
            {m.e}
          </div>
          <div className={styles.mineInfo}>
            <div className={styles.mineTitle}>{m.title}</div>
            <div className={styles.mineMeta}>
              {m.c ? 'h/' + COMMUNITIES[m.c].name : m.user} · {fmtK(m.votes)} upvotes
            </div>
          </div>
        </div>
      ))}
      {p.myPosts.length === 0 && (
        <div className={styles.empty}>No posts yet. Tap Create to share something! ✨</div>
      )}
    </div>
  );
});
