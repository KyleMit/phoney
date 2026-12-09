import { describe, expect, it } from 'vitest';
import { cityById, cityClock, handAngles, isCityList, offsetLabel, zoneOffset } from './worldTime';
import type { City } from './types';

const city = (id: string) => cityById(id)!;
const JAN = Date.UTC(2026, 0, 15, 12, 5);
const JUL = Date.UTC(2026, 6, 15, 12, 5);

describe('zoneOffset', () => {
  it('follows daylight saving in both hemispheres', () => {
    expect(zoneOffset(city('london'), JAN)).toBe(0);
    expect(zoneOffset(city('london'), JUL)).toBe(60);
    expect(zoneOffset(city('sydney'), JAN)).toBe(11 * 60);
    expect(zoneOffset(city('sydney'), JUL)).toBe(10 * 60);
    expect(zoneOffset(city('toronto'), JUL)).toBe(-4 * 60);
  });

  it('handles half-hour zones and zones without daylight saving', () => {
    expect(zoneOffset(city('delhi'), JUL)).toBe(330);
    expect(zoneOffset(city('honolulu'), JUL)).toBe(-600);
  });

  it('falls back to the city’s fixed offset when the device lacks the zone', () => {
    const mars: City = { id: 'mars', name: 'Mars', tz: 'Mars/Olympus_Mons', off: 3 };
    expect(zoneOffset(mars, JAN)).toBe(180);
  });
});

describe('cityClock', () => {
  it('gives the city’s wall-clock time and how far ahead of this phone it is', () => {
    const t = cityClock(city('tokyo'), JAN);
    expect(t).toMatchObject({ h: 21, m: 5 });
    expect(t.diff).toBe(540 + new Date(JAN).getTimezoneOffset());
  });
});

describe('offsetLabel', () => {
  it('reads like the prototype, with "hr" for one hour', () => {
    expect(offsetLabel(0)).toBe('Same time');
    expect(offsetLabel(540)).toBe('+9 hrs');
    expect(offsetLabel(60)).toBe('+1 hr');
    expect(offsetLabel(-60)).toBe('-1 hr');
    expect(offsetLabel(330)).toBe('+5.5 hrs');
    expect(offsetLabel(-300)).toBe('-5 hrs');
  });
});

describe('handAngles', () => {
  it('sweeps the hour and minute hands; the second hand ticks', () => {
    expect(handAngles(new Date(2026, 0, 1, 15, 30, 15, 900))).toEqual({
      hour: 105,
      minute: 181.5,
      second: 90,
    });
    expect(handAngles(new Date(2026, 0, 1, 0, 0, 0))).toEqual({ hour: 0, minute: 0, second: 0 });
  });
});

describe('isCityList', () => {
  it('accepts known, unrepeated city ids', () => {
    expect(isCityList(['london', 'tokyo'])).toBe(true);
    expect(isCityList([])).toBe(true);
    expect(isCityList(['london', 'london'])).toBe(false);
    expect(isCityList(['atlantis'])).toBe(false);
    expect(isCityList([0, 1, 2])).toBe(false);
    expect(isCityList('london')).toBe(false);
  });
});
