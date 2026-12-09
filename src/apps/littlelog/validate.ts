/** Shape checks for Little Log's saved state (no React); anything else falls back to defaults. */
import { KID_IDS, type KidId } from './data/kids';
import { LOG_KINDS, type LogEntry, type Nursing } from './types';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function isKidId(v: unknown): v is KidId {
  return (KID_IDS as readonly unknown[]).includes(v);
}

export function isEntry(v: unknown): v is LogEntry {
  return (
    isObj(v) &&
    (LOG_KINDS as readonly unknown[]).includes(v.kind) &&
    isTime(v.at) &&
    typeof v.detail === 'string'
  );
}

/** `{ [kid]: LogEntry[] }`; kids missing from the value are filled in by the store. */
export function isLogBook(v: unknown): boolean {
  return isObj(v) && Object.values(v).every((list) => Array.isArray(list) && list.every(isEntry));
}

export function isNursing(v: unknown): v is Nursing {
  if (!isObj(v) || !isTime(v.L) || !isTime(v.R)) return false;
  if (v.run === null) return true;
  return isObj(v.run) && (v.run.side === 'L' || v.run.side === 'R') && isTime(v.run.since);
}

export function isTimers(v: unknown): boolean {
  if (!isObj(v)) return false;
  const sleepOk = v.sleep === undefined || (isObj(v.sleep) && Object.values(v.sleep).every(isTime));
  const nursingOk = v.nursing == null || isNursing(v.nursing);
  const bathOk = v.bath == null || isTime(v.bath);
  return sleepOk && nursingOk && bathOk;
}

/** `{ [key]: boolean }` (alarms, settings). */
export function isFlags(v: unknown): boolean {
  return isObj(v) && Object.values(v).every((b) => typeof b === 'boolean');
}

export function isIdList(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((id) => typeof id === 'string');
}

/** `{ [kid]: string[] }` (milestones). */
export function isIdLists(v: unknown): boolean {
  return isObj(v) && Object.values(v).every(isIdList);
}
