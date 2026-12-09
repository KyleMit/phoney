import { useCallback, useState } from 'react';
import type { PhoneServices, SoundName } from '@/shell/phone/types';
import { usePersistentState } from '@/lib/usePersistentState';
import {
  addEntry,
  bottleDetail,
  manualSleepDetail,
  milestonesDone,
  resumeScreen,
  toggleId,
} from './log';
import {
  dropSessions,
  NO_NURSING,
  nursingDetail,
  startSleep,
  stopSleep,
  stoppedSpan,
  tapSide,
} from './timing';
import { kidStore, logStore, milestoneStore, timerStore } from './store';
import type {
  DiaperOption,
  LogEntry,
  LogKind,
  LogScreen,
  ManualTimes,
  Side,
  TimeEnd,
  TimeOfDay,
} from './types';

const NO_MANUAL: ManualTimes = { start: null, end: null };
const NO_ENTRIES: readonly LogEntry[] = [];
const NO_IDS: readonly string[] = [];

/**
 * The tracker: the selected child, their log, timers and milestones (all
 * saved), the open log screen and what each log screen does.
 */
export function useTracker(phone: PhoneServices, snd: (name: SoundName) => void) {
  const [kidId, setKidId] = usePersistentState(kidStore);
  const [book, setBook] = usePersistentState(logStore);
  const [timers, setTimers] = usePersistentState(timerStore);
  const [milestones, setMilestones] = usePersistentState(milestoneStore);
  // A nursing or bath timer left on screen reopens its page after a reload.
  const [log, setLog] = useState<LogScreen | null>(() => resumeScreen(timers));
  const [manual, setManual] = useState(NO_MANUAL);

  const sleepT0 = timers.sleep[kidId] ?? null;
  const { nursing, bath: bathT0 } = timers;

  const openLog = useCallback(
    (screen: LogScreen) => {
      snd('open');
      setLog(screen);
      setManual(NO_MANUAL);
      setTimers(dropSessions);
    },
    [snd, setTimers],
  );
  // The sleep timer keeps running off-screen; nursing and bath sessions end.
  const leaveLog = useCallback(() => {
    setLog(null);
    setTimers(dropSessions);
  }, [setTimers]);
  const closeLog = useCallback(() => {
    snd('nav');
    leaveLog();
  }, [snd, leaveLog]);

  const save = useCallback(
    (kind: LogKind, detail: string, msg: string) => {
      const at = Date.now();
      setBook((b) => addEntry(b, kidId, { kind, at, detail }));
      snd('success');
      phone.vibrate(40);
      phone.toast(msg);
      leaveLog();
    },
    [kidId, snd, phone, setBook, leaveLog],
  );

  const toggleSleep = useCallback(() => {
    const now = Date.now();
    if (sleepT0 === null) {
      snd('pop');
      phone.vibrate(20);
      setTimers((t) => startSleep(t, kidId, now));
      return;
    }
    setTimers((t) => stopSleep(t, kidId));
    save('sleep', stoppedSpan(sleepT0, now), 'Sleep saved 😴');
  }, [sleepT0, kidId, snd, phone, setTimers, save]);

  const setManualTime = useCallback(
    (which: TimeEnd, t: TimeOfDay) => setManual((m) => ({ ...m, [which]: t })),
    [],
  );
  const saveManual = useCallback(() => {
    const detail = manualSleepDetail(manual);
    if (detail) save('sleep', detail, 'Sleep saved 😴');
  }, [manual, save]);

  const tapNursing = useCallback(
    (side: Side) => {
      snd('pop');
      const now = Date.now();
      setTimers((t) => ({ ...t, nursing: tapSide(t.nursing ?? NO_NURSING, side, now) }));
    },
    [snd, setTimers],
  );
  const saveNursing = useCallback(() => {
    save('nursing', nursingDetail(nursing ?? NO_NURSING, Date.now()), 'Feeding saved 🍼');
  }, [nursing, save]);

  const saveBottle = useCallback(
    (oz: number) => save('bottle', bottleDetail(oz), 'Bottle saved 🍼'),
    [save],
  );

  const saveDiaper = useCallback(
    (d: DiaperOption | null) => {
      if (!d) {
        snd('error');
        phone.toast('Pick one first 👆');
        return;
      }
      save('diaper', d.type, `Diaper saved ${d.e}`);
    },
    [snd, phone, save],
  );

  const toggleBath = useCallback(() => {
    const now = Date.now();
    if (bathT0 === null) {
      snd('pop');
      setTimers((t) => ({ ...t, bath: now }));
      return;
    }
    save('bath', stoppedSpan(bathT0, now), 'Bath saved 🛁');
  }, [bathT0, snd, setTimers, save]);

  const toggleMilestone = useCallback(
    (id: string, wasOn: boolean) => {
      snd(wasOn ? 'tap' : 'success');
      setMilestones((m) => ({ ...m, [kidId]: toggleId(m[kidId] ?? [], id) }));
    },
    [kidId, snd, setMilestones],
  );

  const reached = milestones[kidId] ?? NO_IDS;
  return {
    kidId,
    setKidId,
    entries: book[kidId] ?? NO_ENTRIES,
    reached,
    msDone: milestonesDone(reached),
    log,
    manual,
    sleepT0,
    nursing,
    bathT0,
    openLog,
    closeLog,
    toggleSleep,
    setManualTime,
    saveManual,
    tapNursing,
    saveNursing,
    saveBottle,
    saveDiaper,
    toggleBath,
    toggleMilestone,
  };
}
