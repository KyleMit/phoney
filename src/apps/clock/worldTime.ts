/** World clock logic (no React): each city's time from its IANA time zone, and the analog face. */
import { CITIES } from './data/cities';
import type { City } from './types';

const formatters = new Map<string, Intl.DateTimeFormat | null>();

/** A cached formatter for `tz`, or null if this device doesn't know the zone. */
function formatter(tz: string): Intl.DateTimeFormat | null {
  let f = formatters.get(tz);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      });
    } catch {
      f = null;
    }
    formatters.set(tz, f);
  }
  return f;
}

/** Minutes the city is ahead of UTC at instant `at` (daylight saving included). */
export function zoneOffset(city: City, at: number): number {
  const f = formatter(city.tz);
  if (f) {
    const p: Record<string, number> = {};
    for (const part of f.formatToParts(at)) p[part.type] = Number(part.value);
    const wall = Date.UTC(
      p.year ?? NaN,
      (p.month ?? NaN) - 1,
      p.day ?? NaN,
      (p.hour ?? NaN) % 24,
      p.minute ?? NaN,
      p.second ?? NaN,
    );
    if (Number.isFinite(wall)) return Math.round((wall - Math.floor(at / 1000) * 1000) / 60000);
  }
  return Math.round(city.off * 60);
}

/** The city's wall-clock time at `at`, and how many minutes it is ahead of this phone. */
export function cityClock(city: City, at: number): { h: number; m: number; diff: number } {
  const off = zoneOffset(city, at);
  const t = new Date(at + off * 60_000);
  return { h: t.getUTCHours(), m: t.getUTCMinutes(), diff: off + new Date(at).getTimezoneOffset() };
}

/** "Same time", "+9 hrs", "+1 hr", "+5.5 hrs", "-5 hrs" */
export function offsetLabel(diffMins: number): string {
  const h = Math.round((diffMins / 60) * 10) / 10;
  if (h === 0) return 'Same time';
  return `${h > 0 ? '+' : ''}${h} ${Math.abs(h) === 1 ? 'hr' : 'hrs'}`;
}

/** Hand angles (degrees clockwise from 12) for the analog face. The second hand ticks. */
export function handAngles(d: Date): { hour: number; minute: number; second: number } {
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  return { hour: ((h % 12) + m / 60) * 30, minute: (m + s / 60) * 6, second: s * 6 };
}

export function cityById(id: string): City | undefined {
  return CITIES.find((c) => c.id === id);
}

/** A saved city list: known ids, no repeats. */
export function isCityList(v: unknown): v is string[] {
  return (
    Array.isArray(v) &&
    v.every((id) => typeof id === 'string' && !!cityById(id)) &&
    new Set(v).size === v.length
  );
}
