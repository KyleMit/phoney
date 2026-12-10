import { useState } from 'react';
import { useNow } from '@/lib/useNow';
import { useTimeouts } from '@/lib/timers';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { IconName } from '@/shell/iconNames';
import { PEOPLE, type ChatId } from '../data/people';
import {
  ALERTS,
  MENU_ROWS,
  NEW_ALERTS,
  PROFILE_TOAST,
  type Alert,
  type MenuToggles,
} from '../data/list';
import { chatStatus } from '../model';
import { PEOPLE_LIST } from '../search';
import { waveDay, type Waved } from '../waves';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './OtherTabs.module.css';
import ink from './Press.module.css';

const online = PEOPLE_LIST.filter((id) => PEOPLE[id].online);
const offline = PEOPLE_LIST.filter((id) => !PEOPLE[id].online);

/** People can open a conversation anywhere on the row or wave without opening it. */
export function PeopleTab({ waved, active }: { waved: Waved; active: boolean }) {
  const phone = usePhone();
  const act = useChatterActions();
  const day = waveDay(useNow());
  const open = (id: ChatId) => {
    phone.sound('tap');
    act.openChat(id);
  };
  const rows = (ids: readonly ChatId[]) =>
    ids.map((id) => {
      const w = waved[id] === day;
      return (
        <div className={`${styles.person} ${ink.press}`} key={id} onClick={() => open(id)}>
          <button
            type="button"
            className={styles.personOpen}
            aria-label={PEOPLE[id].name}
            aria-describedby={active ? `chatter-person-status-${id}` : undefined}
          >
            <Avatar id={id} size={52}>
              {active && PEOPLE[id].online && <div className={styles.personOnline} />}
            </Avatar>
            <span className={styles.personName}>
              {PEOPLE[id].name}
              {active && (
                <span id={`chatter-person-status-${id}`} className={styles.personStatus}>
                  {chatStatus(id)}
                </span>
              )}
            </span>
          </button>
          <WavePill waved={w} onWave={() => act.wave(id)} />
        </div>
      );
    });
  if (!active)
    return rows([...PEOPLE_LIST].sort((a, b) => PEOPLE[a].name.localeCompare(PEOPLE[b].name)));
  return (
    <>
      <div className={styles.section}>Active now · {online.length}</div>
      {rows(online)}
      <div className={styles.section}>Others</div>
      {rows(offline)}
    </>
  );
}

function WavePill({ waved, onWave }: { waved: boolean; onWave(): boolean }) {
  const [waving, setWaving] = useState(false);
  const timers = useTimeouts();
  const done = waved && !waving;
  return (
    <button
      type="button"
      className={done ? `${styles.wave} ${styles.waved}` : styles.wave}
      aria-disabled={waved}
      onClick={(event) => {
        event.stopPropagation();
        if (waved || !onWave() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
          return;
        setWaving(true);
        timers.set(() => setWaving(false), 600);
      }}
    >
      {done ? (
        '✓ Waved'
      ) : (
        <>
          <span className={waving ? styles.waving : styles.hand}>👋</span> Wave
        </>
      )}
    </button>
  );
}

const alertIcons: Record<Alert['kind'], IconName> = {
  story: 'auto_awesome',
  reaction: 'favorite',
  mention: 'alternate_email',
  photo: 'image',
};

export function AlertsTab({ read }: { read: boolean }) {
  const phone = usePhone();
  const act = useChatterActions();
  return (
    <>
      {ALERTS.map((a, i) => {
        const fresh = !read && i < NEW_ALERTS;
        const person = a.kind === 'mention' ? 'bunny' : a.id;
        return (
          <button
            type="button"
            key={a.text}
            className={`${styles.alert} ${ink.press} ${fresh ? styles.alertNew : ''}`}
            onClick={() => {
              phone.sound('tap');
              if (a.kind === 'story') act.openStory(a.id);
              else act.openAlert(a.id, a.msgId);
            }}
          >
            <Avatar id={person} size={52}>
              <span className={styles.alertType}>
                <Icon name={alertIcons[a.kind]} size={14} fill />
              </span>
            </Avatar>
            <span className={styles.alertMain}>
              <span className={styles.alertText}>
                <strong>{PEOPLE[person].name}</strong> {a.text}
              </span>
              <span className={styles.alertTime}>{a.time}</span>
            </span>
            {fresh && <span className={styles.alertDot} aria-label="New" />}
          </button>
        );
      })}
    </>
  );
}

/** Menu tab: profile, preferences and related screens. */
export function MenuTab({ menu, onArchive }: { menu: MenuToggles; onArchive(): void }) {
  const act = useChatterActions();
  return (
    <>
      <div className={`${styles.profile} ${ink.press}`} onClick={() => act.tapToast(PROFILE_TOAST)}>
        <div className={styles.profileAv}>😊</div>
        <div className={styles.grow}>
          <div className={styles.profileName}>Me</div>
          <div className={styles.profileSub}>Switch profile</div>
        </div>
        <Icon name="expand_more" size={24} className={styles.muted} />
      </div>
      {MENU_ROWS.map((m) => {
        const isToggle = m.kind === 'toggle';
        const checked = isToggle && menu[m.key];
        const off = isToggle && !checked;
        const note =
          off && m.key === 'active'
            ? "Off. You won't see when friends are active either."
            : off && m.key === 'notif'
              ? 'Messages arrive quietly.'
              : null;
        const icon = off && m.key === 'notif' ? 'notifications_off' : m.icon;
        const noteId = note && isToggle ? `chatter-menu-${m.key}` : undefined;
        return (
          <button
            type="button"
            key={m.label}
            className={`${styles.menuRow} ${ink.press}`}
            onClick={() => {
              if (m.kind === 'toggle') act.toggleMenu(m.key);
              else if (m.kind === 'archive') onArchive();
              else if (m.kind === 'theme') act.openLastTheme();
              else act.tapToast(m.toast);
            }}
            role={isToggle ? 'switch' : undefined}
            aria-label={m.label}
            aria-checked={isToggle ? checked : undefined}
            aria-describedby={noteId}
          >
            <div className={styles.menuIcon}>
              <Icon name={icon} size={22} fill />
            </div>
            <div className={styles.menuLabel}>
              {m.label}
              {note && (
                <div id={noteId} className={styles.menuNote}>
                  {note}
                </div>
              )}
            </div>
            {isToggle ? (
              <div
                className={checked ? `${styles.switch} ${styles.switchOn}` : styles.switch}
                aria-hidden="true"
              >
                <div className={styles.knob}>
                  <Icon name="check" size={16} />
                </div>
              </div>
            ) : (
              <Icon name="chevron_right" size={22} className={styles.chevron} />
            )}
          </button>
        );
      })}
    </>
  );
}
