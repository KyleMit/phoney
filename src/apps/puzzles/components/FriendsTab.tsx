import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { FRIENDS } from '../data/friends';
import styles from './FriendsTab.module.css';

interface Props {
  nudged: Readonly<Record<string, boolean>>;
  onNudge(name: string): void;
}

/** Friends: a pretend invite and a nudge button per friend. */
export function FriendsTab({ nudged, onNudge }: Props) {
  const phone = usePhone();
  const invite = () => {
    phone.sound('pop');
    phone.toast('Invite sent 💌');
  };
  return (
    <>
      <div className={styles.title}>Friends</div>
      <div className={styles.invite} onClick={invite}>
        <span className={styles.inviteEmoji}>💌</span>
        <div className={styles.inviteText}>
          <div className={styles.inviteTitle}>Invite a friend</div>
          <div className={styles.inviteSub}>Play puzzles together every day</div>
        </div>
        <Icon name="chevron_right" size={24} />
      </div>
      {FRIENDS.map((f) => (
        <div key={f.name} className={styles.friend}>
          <div
            className={styles.av}
            // An emoji (two UTF-16 units) is drawn bigger than an initial.
            style={{ background: f.bg, fontSize: f.label.length > 1 ? 26 : 21 }}
          >
            {f.label}
          </div>
          <div className={styles.info}>
            <div className={styles.name}>{f.name}</div>
            <div className={styles.streak}>🔥 {f.streak} day streak</div>
          </div>
          <div
            className={nudged[f.name] ? `${styles.nudge} ${styles.nudged}` : styles.nudge}
            onClick={() => onNudge(f.name)}
            aria-label={`Nudge ${f.name}`}
          >
            {nudged[f.name] ? 'Nudged ✓' : 'Nudge 👋'}
          </div>
        </div>
      ))}
    </>
  );
}
