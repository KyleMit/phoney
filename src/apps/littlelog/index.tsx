import '@/styles/fonts/nunito.css';
import { memo, useCallback, useState } from 'react';
import type { AppProps, SoundName } from '@/shell/phone/types';
import { useBackHandler } from '@/shell/phone/context';
import { usePersistentState } from '@/lib/usePersistentState';
import { kidById, type KidId } from './data/kids';
import { LOG_TITLES } from './data/home';
import { INBOX } from './data/sheets';
import { toggleId } from './log';
import { pickerStart } from './timing';
import { alarmStore, routineStore, settingsStore } from './store';
import { SoundsOnContext } from './context';
import { useTracker } from './useTracker';
import type {
  LogScreen as LogScreenId,
  ReportId,
  SettingKey,
  SheetState,
  SimpleSheet,
  Tab,
  TimeEnd,
  TimeOfDay,
} from './types';
import { Header, TabBar } from './components/MainChrome';
import { HomeTab } from './components/HomeTab';
import { ChildTab, InsightsTab, PlansTab, ReportsTab } from './components/OtherTabs';
import { LogScreen } from './components/LogScreen';
import { SleepLog } from './components/SleepLog';
import { BottleLog, NursingLog } from './components/FeedLogs';
import { BathLog, DiaperLog, MilestonesLog } from './components/CareLogs';
import { SheetHost } from './components/Sheets';
import styles from './LittleLog.module.css';

/** A baby tracker for dolls and teddies. Ported from LittleLog.dc.html. */
function LittleLog({ phone, sb }: AppProps) {
  const [settings, setSettings] = usePersistentState(settingsStore);
  const [alarms, setAlarms] = usePersistentState(alarmStore);
  const [routine, setRoutine] = usePersistentState(routineStore);
  const [tab, setTab] = useState<Tab>('home');
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [seg, setSeg] = useState<ReportId>('sleep');
  const [tips, setTips] = useState<readonly number[]>([]);
  const [read, setRead] = useState<readonly number[]>([]);

  const snd = useCallback(
    (name: SoundName) => {
      if (settings.sounds) phone.sound(name);
    },
    [phone, settings.sounds],
  );
  const tr = useTracker(phone, snd);
  const kid = kidById(tr.kidId);

  useBackHandler('littlelog', () => {
    if (sheet) setSheet(null);
    else if (tr.log) tr.closeLog();
    else if (tab !== 'home') setTab('home');
    else return false;
    return true;
  });

  /* ---------- tabs ---------- */

  const goTab = useCallback(
    (t: Tab) => {
      snd('tap');
      setTab(t);
    },
    [snd],
  );
  const toggleAlarm = useCallback(
    (screen: LogScreenId, wasOn: boolean) => {
      snd('toggle');
      phone.toast(wasOn ? 'Reminder off' : '⏰ Reminder set for 3 hours');
      setAlarms((a) => ({ ...a, [screen]: !wasOn }));
    },
    [snd, phone, setAlarms],
  );
  const pickSeg = useCallback(
    (id: ReportId) => {
      snd('tap');
      setSeg(id);
    },
    [snd],
  );
  const toggleStep = useCallback(
    (id: string) => {
      snd(routine.includes(id) ? 'tap' : 'coin');
      setRoutine((r) => toggleId(r, id));
    },
    [routine, snd, setRoutine],
  );
  const toggleTip = useCallback(
    (i: number) => {
      snd('tap');
      setTips((open) => toggleId(open, i));
    },
    [snd],
  );

  /* ---------- sheets ---------- */

  const openSheet = useCallback(
    (kind: SimpleSheet) => {
      snd('tap');
      setSheet({ kind });
    },
    [snd],
  );
  const openNap = useCallback(() => openSheet('nap'), [openSheet]);
  const openFaq = useCallback(() => openSheet('faq'), [openSheet]);
  const closeSheet = useCallback(() => setSheet(null), []);

  const { setKidId, setManualTime } = tr;
  const pickKid = useCallback(
    (id: KidId) => {
      snd('pop');
      setKidId(id);
      setSheet(null);
    },
    [snd, setKidId],
  );
  const readMessage = useCallback(
    (i: number) => {
      snd('tap');
      setRead((r) => (r.includes(i) ? r : [...r, i]));
    },
    [snd],
  );
  // Always clicks, even when this turns Sounds off (as in the prototype).
  const toggleSetting = useCallback(
    (key: SettingKey) => {
      phone.sound('toggle');
      setSettings((s) => ({ ...s, [key]: !s[key] }));
    },
    [phone, setSettings],
  );
  const remindNap = useCallback(() => {
    snd('success');
    phone.toast('We’ll remind you before nap time 🌙');
    setSheet(null);
  }, [snd, phone]);
  const openPicker = useCallback(
    (which: TimeEnd) => {
      snd('tap');
      setSheet({ kind: 'picker', which, init: pickerStart(new Date()) });
    },
    [snd],
  );
  const setTime = useCallback(
    (which: TimeEnd, t: TimeOfDay) => {
      snd('pop');
      setManualTime(which, t);
      setSheet(null);
    },
    [snd, setManualTime],
  );

  return (
    <SoundsOnContext.Provider value={settings.sounds}>
      <div className={styles.root}>
        {tr.log === null ? (
          <>
            <Header kid={kid} sb={sb} unread={read.length < INBOX.length} onSheet={openSheet} />
            <div className={styles.scroll}>
              {tab === 'home' && (
                <HomeTab
                  entries={tr.entries}
                  msDone={tr.msDone}
                  alarms={alarms}
                  onNap={openNap}
                  onOpen={tr.openLog}
                  onAlarm={toggleAlarm}
                />
              )}
              {tab === 'reports' && <ReportsTab seg={seg} onSeg={pickSeg} />}
              {tab === 'plans' && <PlansTab done={routine} onStep={toggleStep} onNap={openNap} />}
              {tab === 'insights' && <InsightsTab open={tips} onTip={toggleTip} />}
              {tab === 'child' && <ChildTab kid={kid} msDone={tr.msDone} />}
            </div>
            <TabBar tab={tab} onTab={goTab} onNap={openNap} />
          </>
        ) : (
          <LogScreen title={LOG_TITLES[tr.log]} sb={sb} onClose={tr.closeLog} onFaq={openFaq}>
            {tr.log === 'sleep' && (
              <SleepLog
                t0={tr.sleepT0}
                manual={tr.manual}
                onPick={openPicker}
                onToggle={tr.toggleSleep}
                onSaveManual={tr.saveManual}
              />
            )}
            {tr.log === 'nursing' && (
              <NursingLog session={tr.nursing} onSide={tr.tapNursing} onSave={tr.saveNursing} />
            )}
            {tr.log === 'bottle' && <BottleLog onSave={tr.saveBottle} />}
            {tr.log === 'diaper' && <DiaperLog onSave={tr.saveDiaper} />}
            {tr.log === 'milestones' && (
              <MilestonesLog done={tr.reached} onToggle={tr.toggleMilestone} />
            )}
            {tr.log === 'bath' && <BathLog t0={tr.bathT0} onToggle={tr.toggleBath} />}
          </LogScreen>
        )}
        {sheet && (
          <SheetHost
            sheet={sheet}
            kidId={tr.kidId}
            read={read}
            settings={settings}
            onClose={closeSheet}
            onKid={pickKid}
            onRead={readMessage}
            onSetting={toggleSetting}
            onRemind={remindNap}
            onTime={setTime}
          />
        )}
      </div>
    </SoundsOnContext.Provider>
  );
}

export default memo(LittleLog);
