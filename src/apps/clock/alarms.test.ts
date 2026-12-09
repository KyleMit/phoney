import { describe, expect, it } from 'vitest';
import { DEFAULT_ALARMS } from './data/alarms';
import {
  alarmSetToast,
  daysLabel,
  isAlarmList,
  newAlarm,
  nextAlarmId,
  nextTune,
  toggleDay,
  tuneName,
} from './alarms';
import type { Alarm } from './types';

const alarm = (over: Partial<Alarm> = {}): Alarm => ({ ...DEFAULT_ALARMS[0]!, ...over });

describe('daysLabel', () => {
  it('names one-off alarms by whether they are on', () => {
    expect(daysLabel({ days: [], on: true })).toBe('Today');
    expect(daysLabel({ days: [], on: false })).toBe('Not scheduled');
  });
  it('summarises every day and weekdays', () => {
    expect(daysLabel({ days: [0, 1, 2, 3, 4, 5, 6], on: true })).toBe('Every day');
    expect(daysLabel({ days: [1, 2, 3, 4, 5], on: false })).toBe('Mon – Fri');
  });
  it('lists other days', () => {
    expect(daysLabel({ days: [0, 6], on: true })).toBe('Sun, Sat');
    expect(daysLabel({ days: [1, 2, 3, 4, 6], on: true })).toBe('Mon, Tue, Wed, Thu, Sat');
  });
});

describe('editing', () => {
  it('toggles a day and keeps the list in order', () => {
    expect(toggleDay([1, 3], 2)).toEqual([1, 2, 3]);
    expect(toggleDay([1, 2, 3], 2)).toEqual([1, 3]);
    expect(toggleDay([], 0)).toEqual([0]);
  });

  it('cycles the ringtone', () => {
    expect(nextTune('twinkle')).toBe('lamb');
    expect(nextTune('bus')).toBe('twinkle');
    expect(nextTune('spider')).toBe('twinkle');
    expect(tuneName('row')).toBe('Row Your Boat');
  });
});

describe('alarmSetToast', () => {
  it('says how long until the alarm, with singulars and no zero parts', () => {
    expect(alarmSetToast(125)).toBe('Alarm set for 2 hours and 5 minutes from now');
    expect(alarmSetToast(61)).toBe('Alarm set for 1 hour and 1 minute from now');
    expect(alarmSetToast(60)).toBe('Alarm set for 1 hour from now');
    expect(alarmSetToast(7)).toBe('Alarm set for 7 minutes from now');
    expect(alarmSetToast(1440)).toBe('Alarm set for 24 hours from now');
  });
});

describe('the "+" alarm', () => {
  it('rounds down to five minutes and starts switched on', () => {
    expect(newAlarm(42, new Date(2026, 0, 15, 14, 37))).toEqual({
      id: 42,
      h: 14,
      m: 35,
      on: true,
      days: [],
      label: 'Alarm',
      tune: 'twinkle',
      vib: true,
    });
  });

  it('gets an id no other alarm has', () => {
    expect(nextAlarmId([], 1000)).toBe(1000);
    expect(nextAlarmId([alarm({ id: 1000 })], 1000)).toBe(1001);
    expect(nextAlarmId([alarm({ id: 3 })], 1000)).toBe(1000);
  });
});

describe('isAlarmList', () => {
  it('accepts the defaults', () => {
    expect(isAlarmList([...DEFAULT_ALARMS])).toBe(true);
    expect(isAlarmList([])).toBe(true);
  });

  it('rejects malformed alarms and repeated ids', () => {
    expect(isAlarmList({})).toBe(false);
    expect(isAlarmList([alarm(), alarm()])).toBe(false);
    expect(isAlarmList([alarm({ h: 24 })])).toBe(false);
    expect(isAlarmList([alarm({ m: 7.5 })])).toBe(false);
    expect(isAlarmList([alarm({ days: [3, 1] })])).toBe(false);
    expect(isAlarmList([alarm({ days: [1, 1] })])).toBe(false);
    expect(isAlarmList([alarm({ days: [7] })])).toBe(false);
    expect(isAlarmList([alarm({ tune: 'spider' })])).toBe(false);
    expect(isAlarmList([{ ...alarm(), label: undefined }])).toBe(false);
  });
});
