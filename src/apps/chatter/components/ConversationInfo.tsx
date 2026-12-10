import { useId, type ReactNode } from 'react';
import type { IconName } from '@/shell/iconNames';
import { Icon } from '@/shell/Icon';
import { PEOPLE, isChatId, type ChatId } from '../data/people';
import { THEMES, type ThemeId } from '../data/themes';
import { chatStatus, fmtTime } from '../model';
import type { MuteUntil } from '../store';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import { ThemeSwatch } from './InfoPickers';
import styles from './ConversationInfo.module.css';

interface Props {
  chat: ChatId;
  theme: ThemeId;
  quick: string;
  muted: MuteUntil | undefined;
  active: boolean;
  sb: number;
  onMute(): void;
  onCall(video: boolean): void;
  onTheme(): void;
  onQuick(): void;
  onSearch(): void;
  onClose(): void;
  vanish?: boolean;
  onVanish?(): void;
}

interface InfoAction {
  icon: IconName;
  label: string;
  tap(): void;
  on?: boolean;
}

export function ConversationInfo(p: Props) {
  const act = useChatterActions();
  const person = PEOPLE[p.chat];
  const friends = person.group?.filter(isChatId);
  const membersId = useId();
  const openMembers = () => document.getElementById(membersId)?.scrollIntoView?.();
  const status = friends
    ? friends.map((friend) => PEOPLE[friend].name).join(', ')
    : chatStatus(p.chat, p.active);
  const actions: InfoAction[] = [
    { icon: 'call', label: 'Audio', tap: () => p.onCall(false) },
    { icon: 'videocam', label: 'Video', tap: () => p.onCall(true) },
    friends
      ? { icon: 'group', label: 'Members', tap: openMembers }
      : { icon: 'person', label: 'Profile', tap: () => act.tapToast(`${person.name} 💛`) },
    {
      icon: p.muted ? 'notifications_off' : 'notifications',
      label: p.muted ? 'Unmute' : 'Mute',
      on: p.muted !== undefined,
      tap: p.muted ? () => act.setMute(p.chat) : p.onMute,
    },
  ];
  return (
    <div className={styles.info} style={{ paddingTop: p.sb }} data-testid="info-sheet">
      <div className={styles.infoTop}>
        <button type="button" className={styles.back} onClick={p.onClose} aria-label="Close">
          <Icon name="arrow_back" size={26} />
        </button>
      </div>
      <div className={styles.profile}>
        <Avatar id={p.chat} size={96} />
        <div className={styles.profileName}>{person.name}</div>
        {status && <div className={styles.profileStatus}>{status}</div>}
      </div>
      <div className={styles.btns}>
        {actions.map((action) => (
          <button type="button" key={action.label} className={styles.btn} onClick={action.tap}>
            <span className={action.on ? `${styles.btnIcon} ${styles.btnIconOn}` : styles.btnIcon}>
              <Icon name={action.icon} size={24} fill />
            </span>
            <span className={styles.btnLabel}>{action.label}</span>
          </button>
        ))}
      </div>
      {p.muted !== undefined && (
        <div className={styles.muteSubtitle}>
          {p.muted === 'forever'
            ? 'Muted until you turn it back on'
            : `Muted until ${fmtTime(new Date(p.muted))}`}
        </div>
      )}
      {friends && (
        <section id={membersId} className={styles.members} aria-label="Chat members">
          <h2>Chat members · {friends.length + 1}</h2>
          {friends.map((id) => {
            const activity = chatStatus(id, p.active);
            const statusId = activity ? `${membersId}-${id}` : undefined;
            return (
              <button
                type="button"
                key={id}
                className={styles.member}
                aria-label={PEOPLE[id].name}
                aria-describedby={statusId}
                onClick={() => act.openChat(id)}
              >
                <Avatar id={id} size={38} />
                <span>
                  {PEOPLE[id].name}
                  {activity && <small id={statusId}>{activity}</small>}
                </span>
                <Icon name="chevron_right" size={20} />
              </button>
            );
          })}
          <div className={styles.member}>
            <Avatar id="me" size={38} />
            You
          </div>
        </section>
      )}
      <InfoRow icon="palette" label="Theme" onClick={p.onTheme}>
        <ThemeSwatch theme={p.theme} small />
        {THEMES[p.theme].name}
      </InfoRow>
      <InfoRow icon="add_reaction" label="Quick reaction" onClick={p.onQuick}>
        {p.quick}
      </InfoRow>
      {p.onVanish && (
        <InfoRow icon="timer" label="Disappearing messages" onClick={p.onVanish}>
          {p.vanish ? 'On' : 'Off'}
        </InfoRow>
      )}
      <InfoRow icon="search" label="Search in conversation" onClick={p.onSearch} />
    </div>
  );
}

function InfoRow({
  icon,
  label,
  onClick,
  children,
}: {
  icon: IconName;
  label: string;
  onClick(): void;
  children?: ReactNode;
}) {
  return (
    <button type="button" className={styles.row} onClick={onClick}>
      <Icon name={icon} size={24} fill className={styles.rowIcon} />
      <span className={styles.rowLabel}>{label}</span>
      {children && <span className={styles.rowValue}>{children}</span>}
    </button>
  );
}
