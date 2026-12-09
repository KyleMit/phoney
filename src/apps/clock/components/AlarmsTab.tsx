import { memo, useMemo, type Dispatch, type MouseEvent, type SetStateAction } from 'react';
import { usePhone } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import type { TuneId } from '@/shell/phone/types';
import { DAY_LETTERS, DAY_NAMES } from '../data/alarms';
import { alarmSetToast, daysLabel, nextTune, toggleDay, tuneName } from '../alarms';
import { fmt12, minutesUntil } from '../time';
import type { Alarm } from '../types';
import { Switch } from './common';
import clock from '../Clock.module.css';
import styles from './AlarmsTab.module.css';

interface Props {
  alarms: readonly Alarm[];
  setAlarms: Dispatch<SetStateAction<Alarm[]>>;
  /** The expanded alarm. */
  openId: number | null;
  setOpenId: Dispatch<SetStateAction<number | null>>;
  /** The alarm whose ringtone preview is playing. */
  ringing: number | null;
  /** Just added with "+": pops in. */
  fresh: number | string | null;
  onRing(id: number, tune: TuneId): void;
}

interface Handlers {
  expand(id: number): void;
  toggle(a: Alarm): void;
  day(a: Alarm, day: number): void;
  ring(a: Alarm): void;
  vib(a: Alarm): void;
  del(a: Alarm): void;
}

/** Alarm cards: switch, and when opened, repeat days, ringtone preview, vibrate and delete. */
export const AlarmsTab = memo(function AlarmsTab(p: Props) {
  const { setAlarms, setOpenId, onRing } = p;
  const phone = usePhone();

  const on = useMemo<Handlers>(() => {
    const update = (id: number, patch: Partial<Alarm>) =>
      setAlarms((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    return {
      expand(id) {
        phone.sound('tap');
        setOpenId((o) => (o === id ? null : id));
      },
      toggle(a) {
        phone.sound('toggle');
        update(a.id, { on: !a.on });
        if (!a.on) phone.toast(alarmSetToast(minutesUntil(a.h, a.m, new Date())));
      },
      day(a, day) {
        phone.sound('tap');
        update(a.id, { days: toggleDay(a.days, day) });
      },
      ring(a) {
        const tune = nextTune(a.tune);
        update(a.id, { tune });
        onRing(a.id, tune);
      },
      vib(a) {
        phone.sound('toggle');
        if (!a.vib) phone.vibrate(200);
        update(a.id, { vib: !a.vib });
      },
      del(a) {
        phone.sound('swipe');
        phone.toast('Alarm deleted');
        setAlarms((list) => list.filter((x) => x.id !== a.id));
        setOpenId(null);
      },
    };
  }, [phone, setAlarms, setOpenId, onRing]);

  return (
    <div className={styles.list}>
      {p.alarms.map((a) => (
        <AlarmCard
          key={a.id}
          alarm={a}
          open={p.openId === a.id}
          ringing={p.ringing === a.id}
          fresh={p.fresh === a.id}
          on={on}
        />
      ))}
    </div>
  );
});

/** Runs `fn` without the tap also reaching the card (which would fold it). */
const own = (fn: () => void) => (e: MouseEvent) => {
  e.stopPropagation();
  fn();
};

const AlarmCard = memo(function AlarmCard({
  alarm: a,
  open,
  ringing,
  fresh,
  on,
}: {
  alarm: Alarm;
  open: boolean;
  ringing: boolean;
  fresh: boolean;
  on: Handlers;
}) {
  const { time, ampm } = fmt12(a.h, a.m);
  return (
    <div
      className={fresh ? `${styles.card} ${clock.pop}` : styles.card}
      onClick={() => on.expand(a.id)}
      data-testid={`alarm-${a.id}`}
    >
      <div className={styles.top}>
        <div className={styles.info}>
          <div className={styles.label}>{a.label}</div>
          <div className={a.on ? `${styles.time} ${styles.timeOn}` : styles.time}>
            <span className={styles.clock}>{time}</span>
            <span className={styles.ampm}>{ampm}</span>
          </div>
          <div className={styles.days}>{daysLabel(a)}</div>
        </div>
        <Switch on={a.on} label={`${a.label} ${time} ${ampm}`} onToggle={() => on.toggle(a)} />
      </div>
      {open && (
        <>
          <div className={styles.chips}>
            {DAY_LETTERS.map((l, i) => (
              <div
                key={i}
                className={a.days.includes(i) ? `${styles.chip} ${styles.chipOn}` : styles.chip}
                onClick={own(() => on.day(a, i))}
                aria-label={DAY_NAMES[i]}
              >
                {l}
              </div>
            ))}
          </div>
          <div className={`${styles.row} ${styles.tuneRow}`} onClick={own(() => on.ring(a))}>
            <Icon
              name="notifications_active"
              size={24}
              className={ringing ? styles.bellRinging : undefined}
            />
            <span className={styles.grow}>🎵 {tuneName(a.tune)}</span>
          </div>
          <div className={`${styles.row} ${styles.vibRow}`} onClick={own(() => on.vib(a))}>
            <Icon name={a.vib ? 'mobile_vibrate' : 'mobile_off'} size={24} fill={a.vib} />
            <span className={styles.grow}>Vibrate</span>
          </div>
          <div className={`${styles.row} ${styles.delRow}`} onClick={own(() => on.del(a))}>
            <Icon name="delete" size={24} />
            <span>Delete</span>
          </div>
        </>
      )}
    </div>
  );
});
