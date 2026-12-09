import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId } from '../data/people';
import { ALERTS, MENU_ROWS, NEW_ALERTS, PROFILE_TOAST, type MenuToggles } from '../data/list';
import { PEOPLE_LIST } from '../search';
import type { Waved } from '../actions';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './OtherTabs.module.css';

/** People tab: everyone (online first), tap to chat, 👋 Wave once each. */
export function PeopleTab({ waved }: { waved: Waved }) {
  const phone = usePhone();
  const act = useChatterActions();
  const open = (id: ChatId) => {
    phone.sound('tap');
    act.openChat(id);
  };
  return (
    <>
      <div className={styles.section}>Active now</div>
      {PEOPLE_LIST.map((id) => {
        const w = !!waved[id];
        return (
          <div key={id} className={styles.person}>
            <div onClick={() => open(id)}>
              <Avatar id={id} size={52}>
                {PEOPLE[id].online && <div className={styles.personOnline} />}
              </Avatar>
            </div>
            <div className={styles.personName} onClick={() => open(id)}>
              {PEOPLE[id].name}
            </div>
            <div
              className={w ? `${styles.wave} ${styles.waved}` : styles.wave}
              onClick={() => !w && act.wave(id)}
            >
              {w ? 'Waved ✓' : '👋 Wave'}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Alerts tab: a few canned notifications that open a chat or a story. */
export function AlertsTab({ read }: { read: boolean }) {
  const phone = usePhone();
  const act = useChatterActions();
  return (
    <>
      <div className={styles.alertsTitle}>Notifications</div>
      {ALERTS.map((a, i) => (
        <div
          key={a.text}
          className={!read && i < NEW_ALERTS ? `${styles.alert} ${styles.alertNew}` : styles.alert}
          onClick={() => {
            phone.sound('tap');
            if (a.story) act.openStory(a.id);
            else act.openChat(a.id);
          }}
        >
          <Avatar id={a.id} size={52} />
          <div className={styles.alertMain}>
            <div className={styles.alertText}>{a.text}</div>
            <div className={styles.alertTime}>{a.time}</div>
          </div>
        </div>
      ))}
    </>
  );
}

/** Menu tab: profile card, two (pretend) toggles and some links that just toast. */
export function MenuTab({ menu }: { menu: MenuToggles }) {
  const act = useChatterActions();
  return (
    <>
      <div className={styles.profile} onClick={() => act.tapToast(PROFILE_TOAST)}>
        <div className={styles.profileAv}>😊</div>
        <div className={styles.grow}>
          <div className={styles.profileName}>Me</div>
          <div className={styles.profileSub}>Switch profile</div>
        </div>
        <Icon name="expand_more" size={24} className={styles.muted} />
      </div>
      {MENU_ROWS.map((m) => (
        <div
          key={m.label}
          className={styles.menuRow}
          onClick={() => (m.kind === 'toggle' ? act.toggleMenu(m.key) : act.tapToast(m.toast))}
          role={m.kind === 'toggle' ? 'switch' : undefined}
          aria-checked={m.kind === 'toggle' ? menu[m.key] : undefined}
        >
          <div className={styles.menuIcon}>
            <Icon name={m.icon} size={22} fill />
          </div>
          <div className={styles.menuLabel}>{m.label}</div>
          {m.kind === 'toggle' ? (
            <div className={menu[m.key] ? `${styles.switch} ${styles.switchOn}` : styles.switch}>
              <div className={styles.knob} />
            </div>
          ) : (
            <Icon name="chevron_right" size={22} className={styles.chevron} />
          )}
        </div>
      ))}
    </>
  );
}
