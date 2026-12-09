import { memo } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { REPORTS } from '../data/reports';
import { ROUTINE } from '../data/plans';
import { TIPS } from '../data/insights';
import { reportBars, reportFor } from '../reports';
import { useSnd } from '../context';
import type { Kid, ReportId } from '../types';
import { ExpandLess } from './common';
import styles from './Tabs.module.css';

/** Reports: a week of bars for sleep, feeding or diapers. */
export const ReportsTab = memo(function ReportsTab(p: {
  seg: ReportId;
  onSeg(id: ReportId): void;
}) {
  const rep = reportFor(p.seg);
  return (
    <>
      <div className={styles.title}>Reports</div>
      <div className={styles.segs}>
        {REPORTS.map((r) => (
          <div
            key={r.id}
            className={r.id === p.seg ? `${styles.seg} ${styles.segOn}` : styles.seg}
            onClick={() => p.onSeg(r.id)}
          >
            {r.label}
          </div>
        ))}
      </div>
      <div className={styles.card}>
        <div className={styles.repTitle}>{rep.title}</div>
        <div className={styles.repValue}>{rep.value}</div>
        <div className={styles.chart}>
          {reportBars(rep).map((b, i) => (
            <div key={i} className={styles.col}>
              <div
                className={styles.bar}
                style={{ height: `${b.h}%`, background: b.color, animationDelay: `${b.delay}s` }}
              />
              <div className={styles.barLabel}>{b.label}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
});

/** Sleep Plans: the bedtime routine checklist and the nap schedule card. */
export const PlansTab = memo(function PlansTab(p: {
  done: readonly string[];
  onStep(id: string): void;
  onNap(): void;
}) {
  return (
    <>
      <div className={styles.title}>Sleep Plans</div>
      <div className={styles.routine}>
        <div className={styles.routineTitle}>Bedtime routine 🌙</div>
        {ROUTINE.map((r) => {
          const on = p.done.includes(r.id);
          return (
            <div
              key={r.id}
              className={on ? `${styles.step} ${styles.stepOn}` : styles.step}
              onClick={() => p.onStep(r.id)}
            >
              <div className={styles.box}>{on && <Icon name="check" size={20} />}</div>
              <div className={styles.stepLabel}>{`${r.e}  ${r.label}`}</div>
            </div>
          );
        })}
      </div>
      <div className={styles.napCard} onClick={p.onNap}>
        <span className={styles.napEmoji}>⏰</span>
        <div className={styles.napText}>
          <div className={styles.napTitle}>Nap schedule</div>
          <div className={styles.napSub}>2 naps a day · tap to see the next one</div>
        </div>
      </div>
    </>
  );
});

/** Insights: tips that open and close. */
export const InsightsTab = memo(function InsightsTab(p: {
  open: readonly number[];
  onTip(i: number): void;
}) {
  return (
    <>
      <div className={styles.title}>Insights</div>
      {TIPS.map((t, i) => {
        const on = p.open.includes(i);
        return (
          <div
            key={t.title}
            className={styles.tip}
            style={{ background: t.bg }}
            onClick={() => p.onTip(i)}
          >
            <div className={styles.tipHead}>
              <span className={styles.tipEmoji}>{t.e}</span>
              <div className={styles.tipTitle}>{t.title}</div>
              {on ? <ExpandLess size={24} /> : <Icon name="expand_more" size={24} />}
            </div>
            {on && <div className={styles.tipText}>{t.text}</div>}
          </div>
        );
      })}
    </>
  );
});

/** Child: profile, growth stats and Edit profile. */
export const ChildTab = memo(function ChildTab({ kid, msDone }: { kid: Kid; msDone: number }) {
  const phone = usePhone();
  const snd = useSnd();
  const stats = [
    { l: 'Weight', v: kid.w, bg: '#fff4ec' },
    { l: 'Height', v: kid.h, bg: '#eef9fc' },
    { l: 'Naps today', v: '2', bg: '#f4f1ff' },
    { l: 'Milestones', v: `${msDone} ⭐`, bg: '#effaf3' },
  ];
  const edit = () => {
    snd('tap');
    phone.toast('Profile looks great 💕');
  };
  return (
    <>
      <div className={styles.profile}>
        <div className={styles.profileAv} style={{ background: kid.bg }}>
          {kid.e}
        </div>
        <div className={styles.profileName}>{kid.name}</div>
        <div className={styles.profileAge}>{kid.age}</div>
      </div>
      <div className={styles.growth}>
        {stats.map((g) => (
          <div key={g.l} className={styles.stat} style={{ background: g.bg }}>
            <div className={styles.statLabel}>{g.l}</div>
            <div className={styles.statValue}>{g.v}</div>
          </div>
        ))}
      </div>
      <div className={styles.edit} onClick={edit}>
        Edit profile
      </div>
    </>
  );
});
