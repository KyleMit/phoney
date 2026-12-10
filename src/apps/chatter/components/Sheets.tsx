import type { IconName } from '@/shell/iconNames';
import { Icon } from '@/shell/Icon';
import { PEOPLE, type ChatId } from '../data/people';
import { THEMES, type ThemeId } from '../data/themes';
import { chatStatus, fmtTime } from '../model';
import type { MuteUntil } from '../store';
import { useChatterActions } from '../context';
import { Avatar } from './Avatar';
import styles from './Sheets.module.css';

interface InfoProps {
  chat: ChatId;
  theme: ThemeId;
  quick: string;
  muted: MuteUntil | undefined;
  onMute(): void;
  onCall(video: boolean): void;
  vanish: boolean;
  active: boolean;
  sb: number;
  onClose(): void;
}

interface InfoItem {
  icon: IconName;
  label: string;
  tap(): void;
}

/** The ⓘ sheet: call, video, profile, mute, theme, quick reaction... */
export function InfoSheet({
  chat,
  theme,
  quick,
  muted,
  onMute,
  onCall,
  vanish,
  active,
  sb,
  onClose,
}: InfoProps) {
  const act = useChatterActions();
  const p = PEOPLE[chat];
  const status = chatStatus(chat, active);
  const btns: (InfoItem & { on?: boolean })[] = [
    { icon: 'call', label: 'Audio', tap: () => onCall(false) },
    { icon: 'videocam', label: 'Video', tap: () => onCall(true) },
    { icon: 'person', label: 'Profile', tap: () => act.tapToast(`${p.name} 💛`) },
    {
      icon: muted ? 'notifications_off' : 'notifications',
      label: muted ? 'Unmute' : 'Mute',
      on: muted !== undefined,
      tap: muted ? () => act.setMute(chat) : onMute,
    },
  ];
  const rows: (InfoItem & { value: string })[] = [
    {
      icon: 'palette',
      label: 'Theme',
      value: THEMES[theme].name,
      tap: () => act.cycleTheme(chat, theme),
    },
    {
      icon: 'add_reaction',
      label: 'Quick reaction',
      value: quick,
      tap: () => act.cycleQuick(chat, quick),
    },
    {
      icon: 'timer',
      label: 'Disappearing messages',
      value: vanish ? 'On' : 'Off',
      tap: () => act.toggleMenu('vanish'),
    },
    {
      icon: 'search',
      label: 'Search in conversation',
      value: '',
      tap: () => act.tapToast('No matches found 🔍'),
    },
  ];

  return (
    <div className={styles.info} style={{ paddingTop: sb }} data-testid="info-sheet">
      <div className={styles.infoTop}>
        <div className={styles.back} onClick={onClose} aria-label="Close">
          <Icon name="arrow_back" size={26} />
        </div>
      </div>
      <div className={styles.profile}>
        <Avatar id={chat} size={96} />
        <div className={styles.profileName}>{p.name}</div>
        {status && <div className={styles.profileStatus}>{status}</div>}
      </div>
      <div className={styles.btns}>
        {btns.map((b) => (
          <div key={b.label} className={styles.btn} onClick={b.tap}>
            <div className={b.on ? `${styles.btnIcon} ${styles.btnIconOn}` : styles.btnIcon}>
              <Icon name={b.icon} size={24} fill />
            </div>
            <div className={styles.btnLabel}>{b.label}</div>
          </div>
        ))}
      </div>
      {muted !== undefined && (
        <div className={styles.muteSubtitle}>
          {muted === 'forever'
            ? 'Muted until you turn it back on'
            : `Muted until ${fmtTime(new Date(muted))}`}
        </div>
      )}
      {rows.map((r) => (
        <div key={r.label} className={styles.row} onClick={r.tap}>
          <Icon name={r.icon} size={24} fill className={styles.rowIcon} />
          <div className={styles.rowLabel}>{r.label}</div>
          <div className={styles.rowValue}>{r.value}</div>
        </div>
      ))}
    </div>
  );
}
