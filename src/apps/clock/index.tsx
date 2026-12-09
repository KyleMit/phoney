import { memo, useCallback, useState } from 'react';
import type { AppProps, TuneId } from '@/shell/phone/types';
import { useBackHandler, useIntent } from '@/shell/phone/context';
import { Icon } from '@/shell/Icon';
import { randInt } from '@/lib/random';
import { usePersistentState } from '@/lib/usePersistentState';
import { NEW_ALARM_MINUTES } from './data/alarms';
import { SLEEP_TUNE } from './data/bedtime';
import { CITIES } from './data/cities';
import { START_TAB, TAB_INFO } from './data/clock';
import { alarmSetToast, newAlarm, nextAlarmId } from './alarms';
import { minutesUntil } from './time';
import { IDLE_STOPWATCH } from './stopwatch';
import { alarmsStore, bedtimeStore, citiesStore } from './store';
import { useClockTune } from './useClockTune';
import { useTimer } from './useTimer';
import { TABS, type ClockIntent, type Tab } from './types';
import { MoreMenu, TabBar } from './components/common';
import { AlarmsTab } from './components/AlarmsTab';
import { WorldTab } from './components/WorldTab';
import { TimerSetup } from './components/TimerSetup';
import { TimerRun } from './components/TimerRun';
import { StopwatchTab } from './components/StopwatchTab';
import { BedtimeTab } from './components/BedtimeTab';
import styles from './Clock.module.css';

/** Alarms, world clock, timers, stopwatch and bedtime. Ported from Clock.dc.html. */
function Clock({ phone, sb, intent }: AppProps<ClockIntent>) {
  const [tab, setTab] = useState<Tab>(START_TAB);
  const [menu, setMenu] = useState(false);
  const [openAlarm, setOpenAlarm] = useState<number | null>(null);
  /** The alarm or city "+" just added (it pops in). */
  const [fresh, setFresh] = useState<number | string | null>(null);
  const [alarms, setAlarms] = usePersistentState(alarmsStore);
  const [cities, setCities] = usePersistentState(citiesStore);
  const [bedtime, setBedtime] = usePersistentState(bedtimeStore);
  // Timer digits, the timer and the stopwatch live here so they carry on across tabs.
  const [buf, setBuf] = useState('');
  const [timer, timerActions] = useTimer(phone);
  const [sw, setSw] = useState(IDLE_STOPWATCH);
  const { playing, play: playTune, stop: stopTune } = useClockTune(phone);

  const show = useCallback((t: Tab) => {
    setTab(t);
    setMenu(false);
    setFresh(null);
  }, []);
  const goTab = useCallback(
    (t: Tab) => {
      phone.sound('tap');
      show(t);
    },
    [phone, show],
  );

  useIntent(intent, (it) => {
    if (it.tab && (TABS as readonly string[]).includes(it.tab)) show(it.tab);
  });

  useBackHandler('clock', () => {
    if (menu) setMenu(false);
    else if (tab === 'alarms' && openAlarm !== null) setOpenAlarm(null);
    else if (tab !== START_TAB) goTab(START_TAB);
    else return false;
    return true;
  });

  const openMenu = () => {
    phone.sound('tap');
    setMenu(true);
  };
  const closeMenu = useCallback(() => setMenu(false), []);

  const add = () => {
    phone.sound('pop');
    if (tab === 'alarms') {
      const now = Date.now();
      const mins = randInt(NEW_ALARM_MINUTES.min, NEW_ALARM_MINUTES.max);
      const a = newAlarm(nextAlarmId(alarms, now), new Date(now + mins * 60_000));
      setAlarms((list) => [a, ...list]);
      setOpenAlarm(a.id);
      setFresh(a.id);
      phone.toast(alarmSetToast(minutesUntil(a.h, a.m, new Date(now))));
      return;
    }
    const next = CITIES.find((c) => !cities.includes(c.id));
    if (!next) {
      phone.toast('All cities added 🌍');
      return;
    }
    setCities((list) => [...list, next.id]);
    setFresh(next.id);
    phone.toast(`Added ${next.name} 🌍`);
  };

  const ringAlarm = useCallback(
    (id: number, tune: TuneId) => playTune(tune, { kind: 'alarm', id }),
    [playTune],
  );
  const sleepSounds = useCallback(
    (on: boolean) => (on ? playTune(SLEEP_TUNE, { kind: 'sleep' }) : stopTune()),
    [playTune, stopTune],
  );

  return (
    <div className={styles.root} style={{ paddingTop: sb }}>
      <div className={styles.head}>
        <div className={styles.title} data-testid="clock-title">
          {TAB_INFO[tab].title}
        </div>
        <div className={styles.more} onClick={openMenu} aria-label="More options">
          <Icon name="more_vert" size={28} />
        </div>
      </div>

      {/* Keyed by tab so each tab opens scrolled to the top. */}
      <div key={tab} className={styles.scroll}>
        {tab === 'alarms' && (
          <AlarmsTab
            alarms={alarms}
            setAlarms={setAlarms}
            openId={openAlarm}
            setOpenId={setOpenAlarm}
            ringing={playing?.kind === 'alarm' ? playing.id : null}
            fresh={fresh}
            onRing={ringAlarm}
          />
        )}
        {tab === 'world' && <WorldTab cities={cities} fresh={fresh} />}
        {tab === 'timers' &&
          (timer ? (
            <TimerRun timer={timer} actions={timerActions} />
          ) : (
            <TimerSetup buf={buf} setBuf={setBuf} onStart={timerActions.start} />
          ))}
        {tab === 'stopwatch' && <StopwatchTab sw={sw} setSw={setSw} />}
        {tab === 'bedtime' && (
          <BedtimeTab
            bedtime={bedtime}
            setBedtime={setBedtime}
            sounds={playing?.kind === 'sleep'}
            onSounds={sleepSounds}
          />
        )}
      </div>

      {(tab === 'alarms' || tab === 'world') && (
        <div
          className={styles.fab}
          onClick={add}
          aria-label={tab === 'alarms' ? 'Add alarm' : 'Add city'}
        >
          <Icon name="add" size={34} />
        </div>
      )}

      <TabBar tab={tab} onTab={goTab} />
      {menu && <MoreMenu top={sb + 64} onClose={closeMenu} />}
    </div>
  );
}

export default memo(Clock);
