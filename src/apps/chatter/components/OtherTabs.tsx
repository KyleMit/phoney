import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId } from '../data/people';
import { ALERTS, MENU_ROWS, NEW_ALERTS, PROFILE_TOAST, type MenuToggles } from '../data/list';
import { chatStatus } from '../model';
import { PEOPLE_LIST } from '../search';
import type { Waved } from '../actions';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './OtherTabs.module.css';

const online = PEOPLE_LIST.filter((id) => PEOPLE[id].online);
const offline = PEOPLE_LIST.filter((id) => !PEOPLE[id].online);

/** People can open a conversation anywhere on the row or wave without opening it. */
export function PeopleTab({ waved, active }: { waved: Waved; active: boolean }) {
  const phone = usePhone();
  const act = useChatterActions();
  const open = (id: ChatId) => {
    phone.sound('tap');
    act.openChat(id);
  };
  const rows = (ids: readonly ChatId[]) =>
    ids.map((id) => {
      const w = !!waved[id];
      return (
        <div className={styles.person} key={id} onClick={() => open(id)}>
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
          <button
            type="button"
            className={w ? `${styles.wave} ${styles.waved}` : styles.wave}
            aria-disabled={w}
            onClick={(e) => {
              e.stopPropagation();
              if (!w) act.wave(id);
            }}
          >
            {w ? 'Waved ✓' : '👋 Wave'}
          </button>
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

/** Menu tab: profile, preferences and related screens. */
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
            className={styles.menuRow}
            onClick={() => (isToggle ? act.toggleMenu(m.key) : act.tapToast(m.toast))}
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
