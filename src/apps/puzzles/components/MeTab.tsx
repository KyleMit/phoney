import { usePhone } from '@/shell/phone/context';
import { EXTRA_MEDAL, MEDALS } from '../data/me';
import { stats, weekBars } from '../home';
import anim from '../animations.module.css';
import styles from './MeTab.module.css';

/** Me: pretend stats, "Your week" chart and medals; solving games adds to them. */
export function MeTab({ solved }: { solved: number }) {
  const phone = usePhone();
  const medalTap = () => {
    phone.sound('success');
    phone.toast('Keep solving to earn more medals! 🏅');
  };
  return (
    <>
      <div className={styles.me}>
        <div className={styles.av}>🧩</div>
        <div className={styles.name}>Puzzler</div>
      </div>
      <div className={styles.stats}>
        {stats(solved).map((s) => (
          <div key={s.l} className={styles.stat}>
            <div className={styles.statV}>{s.v}</div>
            <div className={styles.statL}>{s.l}</div>
          </div>
        ))}
      </div>
      <div className={styles.week}>
        <div className={styles.weekTitle}>Your week</div>
        <div className={styles.bars}>
          {weekBars(solved).map((w, i) => (
            <div key={i} className={styles.col}>
              <div
                className={`${styles.bar} ${w.today ? styles.barToday : ''} ${anim.grow}`}
                style={{ height: `${w.h}%`, animationDelay: `${w.delay}s` }}
              />
              <div className={styles.day}>{w.label}</div>
            </div>
          ))}
        </div>
      </div>
      <div className={styles.medals} onClick={medalTap}>
        <div className={styles.medalsTitle}>Medals</div>
        <div className={styles.medalRow} data-testid="pz-medals">
          {MEDALS.map((m) => (
            <span key={m}>{m}</span>
          ))}
          <span>{solved ? EXTRA_MEDAL : ''}</span>
        </div>
      </div>
    </>
  );
}
